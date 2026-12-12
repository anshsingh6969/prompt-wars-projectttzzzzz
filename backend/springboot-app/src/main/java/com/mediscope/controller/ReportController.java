package com.mediscope.controller;

import com.mediscope.model.ResearchReportDocument;
import com.mediscope.repository.ResearchReportRepository;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.AiEngineClient;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ResearchReportRepository reportRepository;
    private final AiEngineClient aiEngineClient;

    public ReportController(ResearchReportRepository reportRepository, AiEngineClient aiEngineClient) {
        this.reportRepository = reportRepository;
        this.aiEngineClient = aiEngineClient;
    }

    @GetMapping
    public List<ResearchReportDocument> list(@AuthenticationPrincipal AuthUserPrincipal principal) {
        return reportRepository.findByUserIdOrderByGeneratedAtDesc(principal.getUserId());
    }

    @GetMapping("/{investigationId}/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String investigationId
    ) {
        ResearchReportDocument report = reportRepository
                .findByInvestigationIdAndUserId(investigationId, principal.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found."));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("title", report.getTitle());
        payload.put("research_question", report.getResearchQuestion());
        payload.put("research_date", report.getResearchDate());
        payload.put("mode", report.getMode() != null ? report.getMode().name() : "QUICK_DISCOVERY");
        payload.put("methodology", report.getMethodology());
        payload.put("sources_searched_count", report.getSourcesSearchedCount());
        payload.put("key_findings", report.getKeyFindings());
        payload.put("supporting_evidence", report.getSupportingEvidence());
        payload.put("contradicting_evidence", report.getContradictingEvidence());
        payload.put("mixed_or_inconclusive_evidence", report.getMixedOrInconclusiveEvidence());
        payload.put("study_comparison", report.getStudyComparison());
        payload.put("contradictions", report.getContradictions());
        payload.put("limitations", report.getLimitations());
        payload.put("uncertainties", report.getUncertainties());
        payload.put("final_summary", report.getFinalSummary());
        payload.put("references", report.getReferences());
        payload.put("disclaimer", report.getDisclaimer());

        byte[] pdfBytes = aiEngineClient.generatePdf(payload);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"mediscope-report-" + investigationId + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
