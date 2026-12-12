package com.mediscope.repository;

import com.mediscope.model.InvestigationDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface InvestigationRepository extends MongoRepository<InvestigationDocument, String> {
    List<InvestigationDocument> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<InvestigationDocument> findByIdAndUserId(String id, String userId);
    void deleteByUserId(String userId);
}
