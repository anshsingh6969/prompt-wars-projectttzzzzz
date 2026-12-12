package com.mediscope;

import com.mediscope.config.AppProperties;
import com.mediscope.config.SecurityConfig;
import com.mediscope.controller.AdminConsoleController;
import com.mediscope.controller.InternalCallbackController;
import com.mediscope.controller.InvestigationController;
import com.mediscope.dto.ApiDtos;
import com.mediscope.model.InvestigationDocument;
import com.mediscope.model.InvestigationStatus;
import com.mediscope.model.ResearchMode;
import com.mediscope.repository.*;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.security.SessionAuthFilter;
import com.mediscope.security.TokenHashUtil;
import com.mediscope.service.AiEngineClient;
import com.mediscope.service.AuditService;
import com.mediscope.service.InvestigationService;
import com.mediscope.service.SseHubService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {InvestigationController.class, InternalCallbackController.class, AdminConsoleController.class})
@Import({SecurityConfig.class, AppProperties.class, SessionAuthFilter.class})
class MediscopeBackendTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private InvestigationService investigationService;
    @MockitoBean private SourceRepository sourceRepository;
    @MockitoBean private EvidenceRepository evidenceRepository;
    @MockitoBean private ResearchReportRepository reportRepository;
    @MockitoBean private ConversationRepository conversationRepository;
    @MockitoBean private SseHubService sseHubService;
    @MockitoBean private AiEngineClient aiEngineClient;
    @MockitoBean private UserSessionRepository sessionRepository;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private InvestigationRepository investigationRepository;
    @MockitoBean private AuditEventRepository auditEventRepository;
    @MockitoBean private MongoTemplate mongoTemplate;
    @MockitoBean private StringRedisTemplate redisTemplate;
    @MockitoBean private io.micrometer.core.instrument.MeterRegistry meterRegistry;

    private UsernamePasswordAuthenticationToken authAs(String userId, String role) {
        AuthUserPrincipal principal = new AuthUserPrincipal(userId, userId + "@mediscope.org", role, "sess-1");
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    void rejectsUnauthenticatedAccessToInvestigations() throws Exception {
        mockMvc.perform(get("/api/investigations"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void enforcesOwnershipAndBlocksIdorOnInvestigationGet() throws Exception {
        when(investigationService.getOwnedInvestigation("inv-other", "user-a"))
                .thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Investigation not found."));

        mockMvc.perform(get("/api/investigations/inv-other").with(authentication(authAs("user-a", "RESEARCHER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void validatesInvestigationCreationPayload() throws Exception {
        mockMvc.perform(post("/api/investigations")
                        .with(authentication(authAs("user-a", "RESEARCHER")))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"short\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void blocksResearcherFromAdminScienceConsole() throws Exception {
        mockMvc.perform(get("/api/admin/console").with(authentication(authAs("user-a", "RESEARCHER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void internalCallbackRejectsInvalidSecretAndAcceptsValidSecret() throws Exception {
        mockMvc.perform(post("/api/internal/investigations/inv-1/progress")
                        .header("X-Internal-Secret", "wrong-secret")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PLANNING\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/internal/investigations/inv-1/progress")
                        .header("X-Internal-Secret", "test-internal-secret-987654321")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PLANNING\",\"progressPercent\":15}"))
                .andExpect(status().isNoContent());

        verify(investigationService, times(1)).applyInternalProgress(eq("inv-1"), any());
    }

    @Test
    void tokenHashUtilGeneratesDeterministicSha256AndConstantTimeCheck() {
        String h1 = TokenHashUtil.sha256("sample-token");
        String h2 = TokenHashUtil.sha256("sample-token");
        assertEquals(h1, h2);
        assertTrue(TokenHashUtil.constantTimeEquals(h1, h2));
        assertFalse(TokenHashUtil.constantTimeEquals(h1, "different"));
    }

    @Test
    void retryDeletesExistingReportToPreventDuplicates() {
        InvestigationRepository invRepo = mock(InvestigationRepository.class);
        SourceRepository srcRepo = mock(SourceRepository.class);
        EvidenceRepository evRepo = mock(EvidenceRepository.class);
        ResearchReportRepository repRepo = mock(ResearchReportRepository.class);
        ConversationRepository convRepo = mock(ConversationRepository.class);
        AiEngineClient aiClient = mock(AiEngineClient.class);
        SseHubService sse = new SseHubService();
        AuditService audit = mock(AuditService.class);
        AppProperties props = new AppProperties();
        props.setCallbackBaseUrl("http://localhost:8080");

        InvestigationDocument existing = new InvestigationDocument();
        existing.setId("inv-99");
        existing.setUserId("usr-1");
        existing.setQuestion("Does vitamin D reduce respiratory infections?");
        existing.setMode(ResearchMode.QUICK_DISCOVERY);
        existing.setStatus(InvestigationStatus.FAILED);

        when(invRepo.findByIdAndUserId("inv-99", "usr-1")).thenReturn(Optional.of(existing));
        when(invRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(aiClient.dispatchResearch(any())).thenReturn(Map.of("task_id", "celery-task-1"));

        InvestigationService svc = new InvestigationService(
                invRepo, srcRepo, evRepo, repRepo, convRepo, aiClient, sse, audit, props
        );

        InvestigationDocument retried = svc.retryInvestigation("inv-99", "usr-1");
        verify(repRepo, times(1)).deleteByInvestigationIdAndUserId("inv-99", "usr-1");
        verify(evRepo, times(1)).deleteByInvestigationIdAndUserId("inv-99", "usr-1");
        verify(srcRepo, times(1)).deleteByInvestigationIdAndUserId("inv-99", "usr-1");
        assertEquals(InvestigationStatus.QUEUED, retried.getStatus());
        assertEquals("celery-task-1", retried.getCeleryTaskId());
    }
}
