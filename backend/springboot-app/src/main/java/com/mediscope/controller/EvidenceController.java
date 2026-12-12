package com.mediscope.controller;

import com.mediscope.model.EvidenceClassification;
import com.mediscope.model.EvidenceDocument;
import com.mediscope.repository.EvidenceRepository;
import com.mediscope.security.AuthUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/evidence")
public class EvidenceController {
    private final EvidenceRepository evidenceRepository;

    public EvidenceController(EvidenceRepository evidenceRepository) {
        this.evidenceRepository = evidenceRepository;
    }

    @GetMapping
    public List<EvidenceDocument> list(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @RequestParam(required = false) String classification,
            @RequestParam(required = false) String q
    ) {
        List<EvidenceDocument> base;
        if (classification != null && !classification.isBlank()) {
            base = evidenceRepository.findByUserIdAndClassification(
                    principal.getUserId(),
                    EvidenceClassification.valueOf(classification.trim().toUpperCase())
            );
        } else {
            base = evidenceRepository.findByUserId(principal.getUserId());
        }

        if (q == null || q.isBlank()) {
            return base;
        }
        String needle = q.trim().toLowerCase();
        return base.stream()
                .filter(e -> contains(e.getClaim(), needle)
                        || contains(e.getSupportingPassage(), needle)
                        || contains(e.getSourceTitle(), needle)
                        || contains(e.getPopulation(), needle)
                        || contains(e.getOutcomes(), needle))
                .toList();
    }

    private boolean contains(String haystack, String needle) {
        return haystack != null && haystack.toLowerCase().contains(needle);
    }
}
