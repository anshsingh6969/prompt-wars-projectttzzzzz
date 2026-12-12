package com.mediscope.repository;

import com.mediscope.model.AuditEventDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AuditEventRepository extends MongoRepository<AuditEventDocument, String> {
    List<AuditEventDocument> findTop50ByUserIdOrderByTimestampDesc(String userId);
    List<AuditEventDocument> findTop50ByOrderByTimestampDesc();
    void deleteByUserId(String userId);
}
