package com.mediscope.controller;

import com.mediscope.dto.ApiDtos;
import com.mediscope.model.*;
import com.mediscope.repository.*;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.AiEngineClient;
import com.mediscope.service.InvestigationService;
import com.mediscope.service.SseHubService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/investigations")
public class InvestigationController {
    private final InvestigationService investigationService;
    private final SourceRepository sourceRepository;
    private final EvidenceRepository evidenceRepository;
    private final ResearchReportRepository reportRepository;
    private final ConversationRepository conversationRepository;
    private final SseHubService sseHubService;
    private final AiEngineClient aiEngineClient;

    public InvestigationController(
            InvestigationService investigationService,
            SourceRepository sourceRepository,
            EvidenceRepository evidenceRepository,
            ResearchReportRepository reportRepository,
            ConversationRepository conversationRepository,
            SseHubService sseHubService,
            AiEngineClient aiEngineClient
    ) {
        this.investigationService = investigationService;
        this.sourceRepository = sourceRepository;
        this.evidenceRepository = evidenceRepository;
        this.reportRepository = reportRepository;
        this.conversationRepository = conversationRepository;
        this.sseHubService = sseHubService;
        this.aiEngineClient = aiEngineClient;
    }

    @GetMapping
    public List<InvestigationDocument> list(@AuthenticationPrincipal AuthUserPrincipal principal) {
        return investigationService.listForUser(principal.getUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InvestigationDocument create(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @Valid @RequestBody ApiDtos.CreateInvestigationRequest req
    ) {
        return investigationService.createAndDispatch(principal.getUserId(), req);
    }

    @GetMapping("/{id}")
    public InvestigationDocument get(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        return investigationService.getOwnedInvestigation(id, principal.getUserId());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        investigationService.deleteOwnedInvestigation(id, principal.getUserId());
    }

    @PostMapping("/{id}/cancel")
    public InvestigationDocument cancel(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        return investigationService.cancelInvestigation(id, principal.getUserId());
    }

    @PostMapping("/{id}/retry")
    public InvestigationDocument retry(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        return investigationService.retryInvestigation(id, principal.getUserId());
    }

    @GetMapping(value = "/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter events(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        InvestigationDocument inv = investigationService.getOwnedInvestigation(id, principal.getUserId());
        SseEmitter emitter = sseHubService.subscribe(id);
        try {
            emitter.send(SseEmitter.event().name("status").data(Map.of("investigation", inv, "stage", inv.getCurrentStage())));
        } catch (Exception ignored) {
        }
        return emitter;
    }

    @GetMapping("/{id}/sources")
    public List<SourceDocument> sources(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        investigationService.getOwnedInvestigation(id, principal.getUserId());
        return sourceRepository.findByInvestigationIdAndUserIdOrderByRetrievedAtAsc(id, principal.getUserId());
    }

    @GetMapping("/{id}/evidence")
    public List<EvidenceDocument> evidence(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        investigationService.getOwnedInvestigation(id, principal.getUserId());
        return evidenceRepository.findByInvestigationIdAndUserId(id, principal.getUserId());
    }

    @GetMapping("/{id}/report")
    public ResearchReportDocument report(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        investigationService.getOwnedInvestigation(id, principal.getUserId());
        return reportRepository.findByInvestigationIdAndUserId(id, principal.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not generated yet."));
    }

    @GetMapping("/{id}/conversation")
    public List<ConversationDocument> getConversation(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        investigationService.getOwnedInvestigation(id, principal.getUserId());
        return conversationRepository.findByInvestigationIdAndUserIdOrderByCreatedAtAsc(id, principal.getUserId());
    }

    @PostMapping("/{id}/conversation")
    public ConversationDocument askFollowUp(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody ApiDtos.FollowUpQuestionRequest req
    ) {
        InvestigationDocument inv = investigationService.getOwnedInvestigation(id, principal.getUserId());
        List<SourceDocument> sources = sourceRepository.findByInvestigationIdAndUserIdOrderByRetrievedAtAsc(id, principal.getUserId());
        List<EvidenceDocument> evidence = evidenceRepository.findByInvestigationIdAndUserId(id, principal.getUserId());
        Optional<ResearchReportDocument> report = reportRepository.findByInvestigationIdAndUserId(id, principal.getUserId());
        List<ConversationDocument> history = conversationRepository.findByInvestigationIdAndUserIdOrderByCreatedAtAsc(id, principal.getUserId());

        ConversationDocument userMsg = new ConversationDocument();
        userMsg.setInvestigationId(id);
        userMsg.setUserId(principal.getUserId());
        userMsg.setRole("USER");
        userMsg.setContent(req.question().trim());
        userMsg.setCreatedAt(Instant.now());
        conversationRepository.save(userMsg);

        Map<String, Object> aiPayload = new HashMap<>();
        aiPayload.put("investigation_id", id);
        aiPayload.put("research_question", inv.getQuestion());
        aiPayload.put("follow_up_question", req.question().trim());
        aiPayload.put("sources", sources);
        aiPayload.put("evidence", evidence);
        aiPayload.put("report", report.orElse(null));
        aiPayload.put("history", history.stream().map(h -> Map.of("role", h.getRole(), "content", h.getContent())).toList());

        Map<String, Object> aiResponse = aiEngineClient.askFollowUp(aiPayload);

        ConversationDocument assistantMsg = new ConversationDocument();
        assistantMsg.setInvestigationId(id);
        assistantMsg.setUserId(principal.getUserId());
        assistantMsg.setRole("ASSISTANT");
        assistantMsg.setContent(String.valueOf(aiResponse.getOrDefault("answer", "Insufficient evidence in collected sources.")));
        Object citObj = aiResponse.get("citations");
        if (citObj instanceof List<?> list) {
            List<Map<String, Object>> citations = new ArrayList<>();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    Map<String, Object> converted = new LinkedHashMap<>();
                    m.forEach((k, v) -> converted.put(String.valueOf(k), v));
                    citations.add(converted);
                }
            }
            assistantMsg.setCitations(citations);
        }
        assistantMsg.setUncertaintyNote(aiResponse.get("uncertainty_note") != null ? String.valueOf(aiResponse.get("uncertainty_note")) : null);
        assistantMsg.setCreatedAt(Instant.now());
        return conversationRepository.save(assistantMsg);
    }
}
