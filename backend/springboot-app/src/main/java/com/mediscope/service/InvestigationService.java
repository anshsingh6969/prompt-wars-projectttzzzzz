package com.mediscope.service;

import com.mediscope.config.AppProperties;
import com.mediscope.dto.ApiDtos;
import com.mediscope.model.*;
import com.mediscope.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class InvestigationService {
    private final InvestigationRepository investigationRepository;
    private final SourceRepository sourceRepository;
    private final EvidenceRepository evidenceRepository;
    private final ResearchReportRepository reportRepository;
    private final ConversationRepository conversationRepository;
    private final AiEngineClient aiEngineClient;
    private final SseHubService sseHubService;
    private final AuditService auditService;
    private final AppProperties appProperties;

    public InvestigationService(
            InvestigationRepository investigationRepository,
            SourceRepository sourceRepository,
            EvidenceRepository evidenceRepository,
            ResearchReportRepository reportRepository,
            ConversationRepository conversationRepository,
            AiEngineClient aiEngineClient,
            SseHubService sseHubService,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this.investigationRepository = investigationRepository;
        this.sourceRepository = sourceRepository;
        this.evidenceRepository = evidenceRepository;
        this.reportRepository = reportRepository;
        this.conversationRepository = conversationRepository;
        this.aiEngineClient = aiEngineClient;
        this.sseHubService = sseHubService;
        this.auditService = auditService;
        this.appProperties = appProperties;
    }

    public List<InvestigationDocument> listForUser(String userId) {
        return investigationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public InvestigationDocument getOwnedInvestigation(String id, String userId) {
        return investigationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Investigation not found."));
    }

    public InvestigationDocument createAndDispatch(String userId, ApiDtos.CreateInvestigationRequest req) {
        ResearchMode mode = req.mode() != null ? req.mode() : ResearchMode.QUICK_DISCOVERY;
        int targetSources = switch (mode) {
            case QUICK_DISCOVERY -> 4;
            case DEEP_INVESTIGATION -> 8;
            case COMPARATIVE_EXPERIMENT -> 6;
        };

        InvestigationDocument doc = new InvestigationDocument();
        doc.setUserId(userId);
        doc.setQuestion(req.question().trim());
        doc.setTitle(deriveTitle(req.question()));
        doc.setObjectives(req.objectives() != null ? req.objectives() : List.of());
        doc.setComparisonTargets(req.comparisonTargets() != null ? req.comparisonTargets() : List.of());
        doc.setMode(mode);
        doc.setStatus(InvestigationStatus.QUEUED);
        doc.setCurrentStage("Queued for AI research dispatch");
        doc.setSourcesTargetCount(targetSources);
        doc = investigationRepository.save(doc);

        dispatchToPython(doc);
        auditService.record(userId, "INVESTIGATION_CREATED", "Created investigation " + doc.getId(), "internal", "SUCCESS");
        return doc;
    }

    public InvestigationDocument retryInvestigation(String id, String userId) {
        InvestigationDocument doc = getOwnedInvestigation(id, userId);
        if (List.of(InvestigationStatus.QUEUED, InvestigationStatus.PLANNING, InvestigationStatus.RESEARCHING, InvestigationStatus.ANALYZING, InvestigationStatus.GENERATING_REPORT)
                .contains(doc.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Investigation is already in progress.");
        }
        // Prevent duplicate reports on retry
        reportRepository.deleteByInvestigationIdAndUserId(id, userId);
        evidenceRepository.deleteByInvestigationIdAndUserId(id, userId);
        sourceRepository.deleteByInvestigationIdAndUserId(id, userId);

        doc.setStatus(InvestigationStatus.QUEUED);
        doc.setProgressPercent(0);
        doc.setSourcesCollectedCount(0);
        doc.setEvidenceCount(0);
        doc.setContradictionCount(0);
        doc.setErrorMessage(null);
        doc.setPartialCompletionNote(null);
        doc.setCurrentStage("Re-queued for execution");
        doc.setUpdatedAt(Instant.now());
        doc = investigationRepository.save(doc);

        dispatchToPython(doc);
        return doc;
    }

    public InvestigationDocument cancelInvestigation(String id, String userId) {
        InvestigationDocument doc = getOwnedInvestigation(id, userId);
        doc.setStatus(InvestigationStatus.CANCELLED);
        doc.setCurrentStage("Cancelled by researcher");
        doc.setUpdatedAt(Instant.now());
        doc = investigationRepository.save(doc);
        try {
            aiEngineClient.cancelResearch(doc.getId(), doc.getCeleryTaskId());
        } catch (Exception ignored) {
        }
        sseHubService.publish(doc.getId(), "status", Map.of("investigation", doc, "stage", "Investigation cancelled"));
        return doc;
    }

    public void deleteOwnedInvestigation(String id, String userId) {
        InvestigationDocument doc = getOwnedInvestigation(id, userId);
        conversationRepository.deleteByInvestigationIdAndUserId(id, userId);
        reportRepository.deleteByInvestigationIdAndUserId(id, userId);
        evidenceRepository.deleteByInvestigationIdAndUserId(id, userId);
        sourceRepository.deleteByInvestigationIdAndUserId(id, userId);
        investigationRepository.delete(doc);
        auditService.record(userId, "INVESTIGATION_DELETED", "Deleted investigation " + id, "internal", "SUCCESS");
    }

    public void applyInternalProgress(String investigationId, ApiDtos.InternalProgressUpdate update) {
        InvestigationDocument doc = investigationRepository.findById(investigationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Investigation not found."));

        // Do not overwrite user-initiated cancellation
        if (doc.getStatus() == InvestigationStatus.CANCELLED) {
            return;
        }

        if (update.status() != null) {
            doc.setStatus(InvestigationStatus.valueOf(update.status()));
        }
        if (update.currentStage() != null) doc.setCurrentStage(update.currentStage());
        if (update.progressPercent() != null) doc.setProgressPercent(update.progressPercent());
        if (update.sourcesCollectedCount() != null) doc.setSourcesCollectedCount(update.sourcesCollectedCount());
        if (update.sourcesTargetCount() != null) doc.setSourcesTargetCount(update.sourcesTargetCount());
        if (update.evidenceCount() != null) doc.setEvidenceCount(update.evidenceCount());
        if (update.contradictionCount() != null) doc.setContradictionCount(update.contradictionCount());
        if (update.errorMessage() != null) doc.setErrorMessage(update.errorMessage());
        if (update.partialCompletionNote() != null) doc.setPartialCompletionNote(update.partialCompletionNote());
        if (update.activeAgents() != null) doc.setActiveAgents(update.activeAgents());
        if (update.researchPlan() != null) doc.setResearchPlan(update.researchPlan());

        final String ownerId = doc.getUserId();
        if (update.sources() != null && !update.sources().isEmpty()) {
            sourceRepository.deleteByInvestigationIdAndUserId(investigationId, ownerId);
            List<SourceDocument> docs = update.sources().stream().map(m -> mapSource(m, investigationId, ownerId)).toList();
            sourceRepository.saveAll(docs);
            doc.setSourcesCollectedCount((int) docs.stream().filter(s -> !"FAILED".equals(s.getExtractionStatus())).count());
        }

        if (update.evidence() != null && !update.evidence().isEmpty()) {
            evidenceRepository.deleteByInvestigationIdAndUserId(investigationId, ownerId);
            List<EvidenceDocument> docs = update.evidence().stream().map(m -> mapEvidence(m, investigationId, ownerId)).toList();
            evidenceRepository.saveAll(docs);
            doc.setEvidenceCount(docs.size());
        }

        if (update.report() != null && !update.report().isEmpty()) {
            reportRepository.deleteByInvestigationIdAndUserId(investigationId, ownerId);
            ResearchReportDocument report = mapReport(update.report(), investigationId, ownerId, doc.getMode());
            reportRepository.save(report);
        }

        if (doc.getStatus() == InvestigationStatus.COMPLETED || doc.getStatus() == InvestigationStatus.PARTIAL) {
            doc.setCompletedAt(Instant.now());
        }
        doc.setUpdatedAt(Instant.now());
        doc = investigationRepository.save(doc);

        String eventName = switch (doc.getStatus()) {
            case COMPLETED, PARTIAL -> "completed";
            case FAILED -> "failed";
            default -> "progress";
        };
        sseHubService.publish(investigationId, eventName, Map.of("investigation", doc, "stage", doc.getCurrentStage()));
    }

    private void dispatchToPython(InvestigationDocument doc) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("investigation_id", doc.getId());
            payload.put("user_id", doc.getUserId());
            payload.put("question", doc.getQuestion());
            payload.put("objectives", doc.getObjectives());
            payload.put("comparison_targets", doc.getComparisonTargets());
            payload.put("mode", doc.getMode().name());
            payload.put("callback_url", appProperties.getCallbackBaseUrl() + "/api/internal/investigations/" + doc.getId() + "/progress");

            Map<String, Object> result = aiEngineClient.dispatchResearch(payload);
            if (result != null && result.get("task_id") != null) {
                doc.setCeleryTaskId(String.valueOf(result.get("task_id")));
                investigationRepository.save(doc);
            }
        } catch (Exception ex) {
            doc.setStatus(InvestigationStatus.FAILED);
            doc.setCurrentStage("AI Research Engine unavailable");
            doc.setErrorMessage("Could not dispatch job to Python AI Research Engine: " + ex.getMessage());
            doc.setUpdatedAt(Instant.now());
            investigationRepository.save(doc);
            sseHubService.publish(doc.getId(), "failed", Map.of("investigation", doc, "stage", doc.getCurrentStage()));
        }
    }

    private String deriveTitle(String question) {
        String clean = question.trim().replaceAll("\\s+", " ");
        return clean.length() > 72 ? clean.substring(0, 69) + "..." : clean;
    }

    @SuppressWarnings("unchecked")
    private SourceDocument mapSource(Map<String, Object> m, String invId, String userId) {
        SourceDocument s = new SourceDocument();
        s.setId(str(m.get("source_id")));
        s.setInvestigationId(invId);
        s.setUserId(userId);
        s.setTitle(str(m.get("title")));
        s.setUrl(str(m.get("url")));
        s.setDomain(str(m.get("domain")));
        s.setAuthors(m.get("authors") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        s.setPublicationDate(str(m.get("publication_date")));
        s.setPublicationType(str(m.getOrDefault("publication_type", "Web Scientific Source")));
        s.setAbstractText(str(m.get("abstract")));
        s.setExtractedText(str(m.get("extracted_text")));
        s.setExtractionStatus(str(m.getOrDefault("extraction_status", "SUCCESS")));
        s.setSourceReliabilityAssessment(str(m.getOrDefault("source_reliability_assessment", "Unassessed")));
        s.setLimitations(str(m.get("limitations")));
        s.setErrorMessage(str(m.get("error_message")));
        s.setTinyfishRunId(str(m.get("tinyfish_run_id")));
        return s;
    }

    private EvidenceDocument mapEvidence(Map<String, Object> m, String invId, String userId) {
        EvidenceDocument e = new EvidenceDocument();
        e.setId(str(m.get("evidence_id")));
        e.setInvestigationId(invId);
        e.setUserId(userId);
        e.setSourceId(str(m.get("source_id")));
        e.setSourceTitle(str(m.get("source_title")));
        e.setSourceUrl(str(m.get("source_url")));
        e.setClaim(str(m.get("claim")));
        e.setSupportingPassage(str(m.get("supporting_passage")));
        e.setStudyType(str(m.getOrDefault("study_type", "Scientific Publication")));
        e.setPopulation(str(m.get("population")));
        e.setSampleSize(str(m.get("sample_size")));
        e.setInterventions(m.get("interventions") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        e.setComparators(m.get("comparators") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        e.setOutcomes(str(m.get("outcomes")));
        e.setCausal(Boolean.TRUE.equals(m.get("is_causal")));
        try {
            e.setClassification(EvidenceClassification.valueOf(str(m.getOrDefault("classification", "INCONCLUSIVE"))));
        } catch (IllegalArgumentException ex) {
            e.setClassification(EvidenceClassification.INCONCLUSIVE);
        }
        e.setLimitations(m.get("limitations") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        e.setReliabilityNote(str(m.get("reliability_note")));
        e.setRubricExplanation(str(m.get("rubric_explanation")));
        return e;
    }

    @SuppressWarnings("unchecked")
    private ResearchReportDocument mapReport(Map<String, Object> m, String invId, String userId, ResearchMode mode) {
        ResearchReportDocument r = new ResearchReportDocument();
        r.setInvestigationId(invId);
        r.setUserId(userId);
        r.setTitle(str(m.get("title")));
        r.setResearchQuestion(str(m.get("research_question")));
        r.setResearchDate(str(m.get("research_date")));
        r.setMode(mode);
        r.setMethodology(str(m.get("methodology")));
        Object countObj = m.get("sources_searched_count");
        r.setSourcesSearchedCount(countObj instanceof Number n ? n.intValue() : 0);
        r.setKeyFindings(castListOfMaps(m.get("key_findings")));
        r.setSupportingEvidence(castListOfMaps(m.get("supporting_evidence")));
        r.setContradictingEvidence(castListOfMaps(m.get("contradicting_evidence")));
        r.setMixedOrInconclusiveEvidence(castListOfMaps(m.get("mixed_or_inconclusive_evidence")));
        r.setStudyComparison(str(m.get("study_comparison")));
        r.setContradictions(castListOfMaps(m.get("contradictions")));
        r.setLimitations(m.get("limitations") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        r.setUncertainties(m.get("uncertainties") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of());
        r.setFinalSummary(str(m.get("final_summary")));
        r.setReferences(castListOfMaps(m.get("references")));
        r.setDisclaimer(str(m.get("disclaimer")));
        r.setGeneratedAt(Instant.now());
        return r;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> castListOfMaps(Object obj) {
        if (!(obj instanceof List<?> list)) return List.of();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object item : list) {
            if (item instanceof Map<?, ?> map) {
                Map<String, Object> converted = new LinkedHashMap<>();
                map.forEach((k, v) -> converted.put(String.valueOf(k), v));
                out.add(converted);
            }
        }
        return out;
    }

    private String str(Object o) {
        return o == null ? null : String.valueOf(o);
    }
}
