package com.mediscope.repository;

import com.mediscope.model.SourceDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SourceRepository extends MongoRepository<SourceDocument, String> {
    List<SourceDocument> findByInvestigationIdAndUserIdOrderByRetrievedAtAsc(String investigationId, String userId);
    List<SourceDocument> findByUserId(String userId);
    void deleteByInvestigationIdAndUserId(String investigationId, String userId);
    void deleteByUserId(String userId);
}
