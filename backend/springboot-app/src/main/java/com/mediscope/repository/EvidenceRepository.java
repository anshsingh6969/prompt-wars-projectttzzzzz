package com.mediscope.repository;

import com.mediscope.model.EvidenceClassification;
import com.mediscope.model.EvidenceDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EvidenceRepository extends MongoRepository<EvidenceDocument, String> {
    List<EvidenceDocument> findByInvestigationIdAndUserId(String investigationId, String userId);
    List<EvidenceDocument> findByUserId(String userId);
    List<EvidenceDocument> findByUserIdAndClassification(String userId, EvidenceClassification classification);
    void deleteByInvestigationIdAndUserId(String investigationId, String userId);
    void deleteByUserId(String userId);
}
