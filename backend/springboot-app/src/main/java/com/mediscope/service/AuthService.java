package com.mediscope.service;

import com.mediscope.config.AppProperties;
import com.mediscope.dto.ApiDtos;
import com.mediscope.model.UserDocument;
import com.mediscope.model.UserSessionDocument;
import com.mediscope.repository.*;
import com.mediscope.security.LoginRateLimiter;
import com.mediscope.security.SessionAuthFilter;
import com.mediscope.security.TokenHashUtil;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final InvestigationRepository investigationRepository;
    private final SourceRepository sourceRepository;
    private final EvidenceRepository evidenceRepository;
    private final ResearchReportRepository reportRepository;
    private final ConversationRepository conversationRepository;
    private final BookmarkRepository bookmarkRepository;
    private final AuditEventRepository auditEventRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginRateLimiter rateLimiter;
    private final AuditService auditService;
    private final AppProperties appProperties;

    public AuthService(
            UserRepository userRepository,
            UserSessionRepository sessionRepository,
            InvestigationRepository investigationRepository,
            SourceRepository sourceRepository,
            EvidenceRepository evidenceRepository,
            ResearchReportRepository reportRepository,
            ConversationRepository conversationRepository,
            BookmarkRepository bookmarkRepository,
            AuditEventRepository auditEventRepository,
            PasswordEncoder passwordEncoder,
            LoginRateLimiter rateLimiter,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.investigationRepository = investigationRepository;
        this.sourceRepository = sourceRepository;
        this.evidenceRepository = evidenceRepository;
        this.reportRepository = reportRepository;
        this.conversationRepository = conversationRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.auditEventRepository = auditEventRepository;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.auditService = auditService;
        this.appProperties = appProperties;
    }

    public ApiDtos.UserProfileResponse register(ApiDtos.RegisterRequest req, String ip, String userAgent, HttpServletResponse response) {
        if (!rateLimiter.isAllowed("reg:" + ip)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many registration attempts. Please try again later.");
        }
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        UserDocument user = new UserDocument();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setDisplayName(req.displayName().trim());
        user.setAffiliation(req.affiliation() != null ? req.affiliation().trim() : null);
        // First registered user is RESEARCHER by default; ADMIN role can be provisioned via DB or dedicated admin bootstrap
        user.setRole(userRepository.count() == 0 ? "ADMIN" : "RESEARCHER");
        user.setEmailVerified(false);
        String verifyToken = TokenHashUtil.generateToken(24);
        user.setEmailVerificationTokenHash(TokenHashUtil.sha256(verifyToken));
        user = userRepository.save(user);

        createSessionAndCookie(user, ip, userAgent, response);
        auditService.record(user.getId(), "USER_REGISTERED", "Researcher account registered", ip, "SUCCESS");
        return ApiDtos.UserProfileResponse.from(user);
    }

    public ApiDtos.UserProfileResponse login(ApiDtos.LoginRequest req, String ip, String userAgent, HttpServletResponse response) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (!rateLimiter.isAllowed("login:" + ip + ":" + normalizedEmail)) {
            auditService.record("unknown", "LOGIN_RATE_LIMITED", "Rate limit triggered for login attempt", ip, "BLOCKED");
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many login attempts. Please wait 5 minutes.");
        }

        UserDocument user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            auditService.record(user.getId(), "LOGIN_FAILED", "Invalid credentials submitted", ip, "FAILED");
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        rateLimiter.reset("login:" + ip + ":" + normalizedEmail);
        createSessionAndCookie(user, ip, userAgent, response);
        auditService.record(user.getId(), "LOGIN_SUCCESS", "Authenticated laboratory session started", ip, "SUCCESS");
        return ApiDtos.UserProfileResponse.from(user);
    }

    public void logout(String sessionId, String userId, String ip, HttpServletResponse response) {
        if (sessionId != null) {
            sessionRepository.findById(sessionId).ifPresent(s -> {
                s.setRevoked(true);
                sessionRepository.save(s);
            });
        }
        ResponseCookie expired = ResponseCookie.from(SessionAuthFilter.SESSION_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(appProperties.isCookieSecure())
                .sameSite(appProperties.getCookieSameSite())
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, expired.toString());
        if (userId != null) {
            auditService.record(userId, "LOGOUT", "Laboratory session terminated", ip, "SUCCESS");
        }
    }

    public void verifyEmail(String rawToken, String ip) {
        String hash = TokenHashUtil.sha256(rawToken);
        UserDocument user = userRepository.findByEmailVerificationTokenHash(hash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired verification token."));
        user.setEmailVerified(true);
        user.setEmailVerificationTokenHash(null);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        auditService.record(user.getId(), "EMAIL_VERIFIED", "Email verification completed", ip, "SUCCESS");
    }

    public void requestPasswordReset(String email, String ip) {
        userRepository.findByEmailIgnoreCase(email.trim().toLowerCase()).ifPresent(user -> {
            String token = TokenHashUtil.generateToken(24);
            user.setPasswordResetTokenHash(TokenHashUtil.sha256(token));
            user.setPasswordResetExpiresAt(Instant.now().plus(Duration.ofMinutes(30)));
            userRepository.save(user);
            auditService.record(user.getId(), "PASSWORD_RESET_REQUESTED", "Password reset token generated", ip, "SUCCESS");
        });
    }

    public List<UserSessionDocument> listActiveSessions(String userId) {
        return sessionRepository.findByUserIdAndRevokedFalseOrderByLastActiveAtDesc(userId);
    }

    public int revokeOtherSessions(String userId, String currentSessionId, String ip) {
        List<UserSessionDocument> active = sessionRepository.findByUserIdAndRevokedFalseOrderByLastActiveAtDesc(userId);
        int count = 0;
        for (UserSessionDocument s : active) {
            if (!s.getId().equals(currentSessionId)) {
                s.setRevoked(true);
                sessionRepository.save(s);
                count++;
            }
        }
        auditService.record(userId, "SESSIONS_REVOKED", "Revoked " + count + " other active sessions", ip, "SUCCESS");
        return count;
    }

    public Map<String, Object> exportUserData(String userId) {
        UserDocument user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        Map<String, Object> bundle = new LinkedHashMap<>();
        bundle.put("exportedAt", Instant.now().toString());
        bundle.put("profile", ApiDtos.UserProfileResponse.from(user));
        bundle.put("investigations", investigationRepository.findByUserIdOrderByCreatedAtDesc(userId));
        bundle.put("sources", sourceRepository.findByUserId(userId));
        bundle.put("evidence", evidenceRepository.findByUserId(userId));
        bundle.put("reports", reportRepository.findByUserIdOrderByGeneratedAtDesc(userId));
        bundle.put("bookmarks", bookmarkRepository.findByUserIdOrderByCreatedAtDesc(userId));
        bundle.put("auditEvents", auditEventRepository.findTop50ByUserIdOrderByTimestampDesc(userId));
        auditService.record(userId, "DATA_EXPORTED", "User exported owned research data", "internal", "SUCCESS");
        return bundle;
    }

    public void deleteAccount(String userId, String confirmEmail, String ip, HttpServletResponse response) {
        UserDocument user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (!user.getEmail().equalsIgnoreCase(confirmEmail.trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Confirmation email does not match account email.");
        }
        bookmarkRepository.deleteByUserId(userId);
        conversationRepository.deleteByUserId(userId);
        reportRepository.deleteByUserId(userId);
        evidenceRepository.deleteByUserId(userId);
        sourceRepository.deleteByUserId(userId);
        investigationRepository.deleteByUserId(userId);
        sessionRepository.deleteByUserId(userId);
        auditEventRepository.deleteByUserId(userId);
        userRepository.deleteById(userId);
        logout(null, null, ip, response);
    }

    private void createSessionAndCookie(UserDocument user, String ip, String userAgent, HttpServletResponse response) {
        String rawToken = TokenHashUtil.generateToken(32);
        UserSessionDocument session = new UserSessionDocument();
        session.setSessionTokenHash(TokenHashUtil.sha256(rawToken));
        session.setUserId(user.getId());
        session.setIpAddress(ip);
        session.setUserAgent(userAgent != null ? userAgent.substring(0, Math.min(userAgent.length(), 200)) : "Unknown");
        session.setCreatedAt(Instant.now());
        session.setLastActiveAt(Instant.now());
        session.setExpiresAt(Instant.now().plus(Duration.ofHours(appProperties.getSessionTtlHours())));
        sessionRepository.save(session);

        ResponseCookie cookie = ResponseCookie.from(SessionAuthFilter.SESSION_COOKIE_NAME, rawToken)
                .httpOnly(true)
                .secure(appProperties.isCookieSecure())
                .sameSite(appProperties.getCookieSameSite())
                .path("/")
                .maxAge(Duration.ofHours(appProperties.getSessionTtlHours()))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
