package com.mediscope.controller;

import com.mediscope.dto.ApiDtos;
import com.mediscope.model.AuditEventDocument;
import com.mediscope.model.UserSessionDocument;
import com.mediscope.repository.AuditEventRepository;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/security")
public class SecurityController {
    private final AuthService authService;
    private final AuditEventRepository auditEventRepository;

    public SecurityController(AuthService authService, AuditEventRepository auditEventRepository) {
        this.authService = authService;
        this.auditEventRepository = auditEventRepository;
    }

    public record SessionView(
            String id,
            boolean current,
            String userAgent,
            String ipAddress,
            String createdAt,
            String lastActiveAt,
            String expiresAt
    ) {}

    @GetMapping("/sessions")
    public List<SessionView> sessions(@AuthenticationPrincipal AuthUserPrincipal principal) {
        List<UserSessionDocument> list = authService.listActiveSessions(principal.getUserId());
        return list.stream()
                .map(s -> new SessionView(
                        s.getId(),
                        s.getId().equals(principal.getSessionId()),
                        s.getUserAgent(),
                        s.getIpAddress(),
                        s.getCreatedAt().toString(),
                        s.getLastActiveAt().toString(),
                        s.getExpiresAt().toString()
                ))
                .toList();
    }

    @PostMapping("/sessions/revoke-others")
    public Map<String, Integer> revokeOthers(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            HttpServletRequest req
    ) {
        int count = authService.revokeOtherSessions(principal.getUserId(), principal.getSessionId(), req.getRemoteAddr());
        return Map.of("revokedCount", count);
    }

    @GetMapping("/events")
    public List<AuditEventDocument> events(@AuthenticationPrincipal AuthUserPrincipal principal) {
        return auditEventRepository.findTop50ByUserIdOrderByTimestampDesc(principal.getUserId());
    }

    @GetMapping("/export")
    public Map<String, Object> export(@AuthenticationPrincipal AuthUserPrincipal principal) {
        return authService.exportUserData(principal.getUserId());
    }

    @DeleteMapping("/account")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @Valid @RequestBody ApiDtos.DeleteAccountRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpResp
    ) {
        authService.deleteAccount(principal.getUserId(), req.confirmEmail(), httpReq.getRemoteAddr(), httpResp);
    }
}
