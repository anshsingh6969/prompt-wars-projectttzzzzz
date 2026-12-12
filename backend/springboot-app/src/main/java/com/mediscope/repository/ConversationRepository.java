package com.mediscope.repository;

import com.mediscope.model.ConversationDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ConversationRepository extends MongoRepository<ConversationDocument, String> {
    List<ConversationDocument> findByInvestigationIdAndUserIdOrderByCreatedAtAsc(String investigationId, String userId);
    void deleteByInvestigationIdAndUserId(String investigationId, String userId);
    void deleteByUserId(String userId);
}
