package com.mediscope.service;

import com.mediscope.model.AuditEventDocument;
import com.mediscope.repository.AuditEventRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class AuditService {
    private final AuditEventRepository auditEventRepository;

    public AuditService(AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    public void record(String userId, String eventType, String description, String ipAddress, String status) {
        AuditEventDocument event = new AuditEventDocument();
        event.setUserId(userId);
        event.setEventType(eventType);
        event.setDescription(description);
        event.setIpAddress(ipAddress);
        event.setStatus(status);
        event.setTimestamp(Instant.now());
        auditEventRepository.save(event);
    }
}
