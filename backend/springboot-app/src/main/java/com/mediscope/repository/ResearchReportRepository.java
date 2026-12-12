package com.mediscope.repository;

import com.mediscope.model.ResearchReportDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ResearchReportRepository extends MongoRepository<ResearchReportDocument, String> {
    Optional<ResearchReportDocument> findByInvestigationIdAndUserId(String investigationId, String userId);
    List<ResearchReportDocument> findByUserIdOrderByGeneratedAtDesc(String userId);
    void deleteByInvestigationIdAndUserId(String investigationId, String userId);
    void deleteByUserId(String userId);
}
