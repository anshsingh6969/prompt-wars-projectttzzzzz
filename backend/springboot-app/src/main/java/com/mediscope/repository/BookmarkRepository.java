package com.mediscope.repository;

import com.mediscope.model.BookmarkDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface BookmarkRepository extends MongoRepository<BookmarkDocument, String> {
    List<BookmarkDocument> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<BookmarkDocument> findByUserIdAndInvestigationId(String userId, String investigationId);
    Optional<BookmarkDocument> findByIdAndUserId(String id, String userId);
    void deleteByUserId(String userId);
}
