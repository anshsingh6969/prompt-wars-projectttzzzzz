package com.mediscope.controller;

import com.mediscope.model.InvestigationDocument;
import com.mediscope.repository.AuditEventRepository;
import com.mediscope.repository.InvestigationRepository;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.AiEngineClient;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminConsoleController {
    private final InvestigationRepository investigationRepository;
    private final AuditEventRepository auditEventRepository;
    private final AiEngineClient aiEngineClient;
    private final MongoTemplate mongoTemplate;
    private final StringRedisTemplate redisTemplate;
    private final MeterRegistry meterRegistry;

    public AdminConsoleController(
            InvestigationRepository investigationRepository,
            AuditEventRepository auditEventRepository,
            AiEngineClient aiEngineClient,
            MongoTemplate mongoTemplate,
            StringRedisTemplate redisTemplate,
            MeterRegistry meterRegistry
    ) {
        this.investigationRepository = investigationRepository;
        this.auditEventRepository = auditEventRepository;
        this.aiEngineClient = aiEngineClient;
        this.mongoTemplate = mongoTemplate;
        this.redisTemplate = redisTemplate;
        this.meterRegistry = meterRegistry;
    }

    @GetMapping("/agents")
    public List<Map<String, Object>> agents(@AuthenticationPrincipal AuthUserPrincipal principal) {
        List<InvestigationDocument> userInvs = investigationRepository.findByUserIdOrderByCreatedAtDesc(principal.getUserId());
        InvestigationDocument latest = userInvs.isEmpty() ? null : userInvs.get(0);
        Map<String, String> activeMap = latest != null && latest.getActiveAgents() != null ? latest.getActiveAgents() : Map.of();

        return List.of(
                agentDef("query_understanding", "Query Understanding Agent", "Dr. Renji Kurosawa", "Chief Scientist // Orchestration",
                        List.of("Identify biomedical topic and clinical scope", "Extract core concepts and ambiguity", "Set depth & comparison criteria"),
                        activeMap, latest),
                agentDef("research_planning", "Research Planning Agent", "Dr. Akira Takahashi", "Strategy Architect",
                        List.of("Generate domain-targeted scientific queries", "Select PubMed/NIH/WHO/CDC sources", "Define source collection quotas"),
                        activeMap, latest),
                agentDef("web_research", "Web Research Agent", "Kaito Vance", "Field Researcher (TinyFish)",
                        List.of("Dispatch TinyFish Web Agent SSE runs", "Capture authentic URLs, titles, and metadata", "Enforce SSRF and untrusted-data boundaries"),
                        activeMap, latest),
                agentDef("evidence_analysis", "Evidence Analysis Agent", "Dr. Mei Lin", "Evidence Analyst",
                        List.of("Extract study type, population, and sample size", "Separate causal trials from observational claims", "Document study limitations"),
                        activeMap, latest),
                agentDef("contradiction_detection", "Contradiction Detection Agent", "Sora Lindqvist", "Critical Thinker",
                        List.of("Compare outcomes across studies", "Distinguish true conflicts from population/scope differences", "Explain drivers of disagreement"),
                        activeMap, latest),
                agentDef("intelligence_report", "Intelligence Report Agent", "Hana Moreau", "Research Archivist",
                        List.of("Compile structured 14-section reports", "Attach verified citations to every claim", "Export ReportLab PDF documents"),
                        activeMap, latest),
                agentDef("conversational_research", "Conversational Research Agent", "Nori-7", "Science Companion",
                        List.of("Answer follow-up questions strictly from evidence", "Cite retrieved URLs and report sections", "Refuse unsupported extrapolations"),
                        activeMap, latest)
        );
    }

    @GetMapping("/console")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> console() {
        String mongoStatus = "UP";
        try {
            mongoTemplate.executeCommand("{ ping: 1 }");
        } catch (Exception e) {
            mongoStatus = "DOWN";
        }

        String redisStatus = "UP";
        try {
            String pong = redisTemplate.getConnectionFactory().getConnection().ping();
            if (!"PONG".equalsIgnoreCase(pong)) redisStatus = "DEGRADED";
        } catch (Exception e) {
            redisStatus = "DOWN";
        }

        Map<String, Object> pyTelemetry = new LinkedHashMap<>();
        String pythonStatus = "UP";
        try {
            pyTelemetry = aiEngineClient.getTelemetry();
        } catch (Exception e) {
            pythonStatus = "UNREACHABLE";
        }

        double avgLatencyMs = 0.0;
        var timer = meterRegistry.find("http.server.requests").timer();
        if (timer != null && timer.count() > 0) {
            avgLatencyMs = Math.round(timer.mean(java.util.concurrent.TimeUnit.MILLISECONDS) * 100.0) / 100.0;
        }

        List<Map<String, Object>> recentFailures = investigationRepository.findAll().stream()
                .filter(i -> i.getErrorMessage() != null && !i.getErrorMessage().isBlank())
                .sorted(Comparator.comparing(InvestigationDocument::getUpdatedAt).reversed())
                .limit(10)
                .map(i -> Map.<String, Object>of(
                        "timestamp", i.getUpdatedAt().toString(),
                        "service", "ResearchPipeline",
                        "message", i.getErrorMessage()
                ))
                .toList();

        String overall = ("UP".equals(mongoStatus) && "UP".equals(redisStatus) && "UP".equals(pythonStatus))
                ? "HEALTHY"
                : "DEGRADED";

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("overallStatus", overall);
        out.put("springBootStatus", "UP");
        out.put("pythonServiceStatus", pythonStatus);
        out.put("mongoStatus", mongoStatus);
        out.put("redisStatus", redisStatus);
        out.put("tinyfishConfigured", Boolean.TRUE.equals(pyTelemetry.get("tinyfish_configured")));
        out.put("tinyfishConnectivity", String.valueOf(pyTelemetry.getOrDefault("tinyfish_connectivity", "UNKNOWN")));
        out.put("llmProvider", String.valueOf(pyTelemetry.getOrDefault("llm_provider", "UNCONFIGURED")));
        out.put("llmModel", String.valueOf(pyTelemetry.getOrDefault("llm_model", "UNCONFIGURED")));
        out.put("llmConfigured", Boolean.TRUE.equals(pyTelemetry.get("llm_configured")));
        out.put("queueDepth", pyTelemetry.getOrDefault("queue_depth", 0));
        out.put("activeWorkers", pyTelemetry.getOrDefault("active_workers", 0));
        out.put("averageLatencyMs", avgLatencyMs);
        out.put("recentFailures", recentFailures);
        out.put("recentSecurityEvents", auditEventRepository.findTop50ByOrderByTimestampDesc());
        return out;
    }

    private Map<String, Object> agentDef(
            String key,
            String name,
            String characterName,
            String characterTitle,
            List<String> responsibilities,
            Map<String, String> activeMap,
            InvestigationDocument latest
    ) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("agentKey", key);
        m.put("agentName", name);
        m.put("characterName", characterName);
        m.put("characterTitle", characterTitle);
        m.put("responsibilities", responsibilities);
        m.put("status", activeMap.getOrDefault(key, "IDLE"));
        m.put("currentInvestigationId", latest != null ? latest.getId() : null);
        m.put("lastActivityAt", latest != null ? latest.getUpdatedAt().toString() : null);
        m.put("lastSummary", latest != null ? latest.getCurrentStage() : "Standby");
        m.put("errorMessage", latest != null ? latest.getErrorMessage() : null);
        return m;
    }
}
