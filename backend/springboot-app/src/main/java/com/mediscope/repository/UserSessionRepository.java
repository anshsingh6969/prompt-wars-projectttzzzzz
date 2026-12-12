package com.mediscope.repository;

import com.mediscope.model.UserSessionDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserSessionRepository extends MongoRepository<UserSessionDocument, String> {
    Optional<UserSessionDocument> findBySessionTokenHashAndRevokedFalse(String sessionTokenHash);
    List<UserSessionDocument> findByUserIdAndRevokedFalseOrderByLastActiveAtDesc(String userId);
    void deleteByUserId(String userId);
}
