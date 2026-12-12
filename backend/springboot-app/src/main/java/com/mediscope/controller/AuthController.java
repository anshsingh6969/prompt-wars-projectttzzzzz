package com.mediscope.controller;

import com.mediscope.dto.ApiDtos;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiDtos.UserProfileResponse register(
            @Valid @RequestBody ApiDtos.RegisterRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpResp
    ) {
        return authService.register(request, clientIp(httpReq), httpReq.getHeader("User-Agent"), httpResp);
    }

    @PostMapping("/login")
    public ApiDtos.UserProfileResponse login(
            @Valid @RequestBody ApiDtos.LoginRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpResp
    ) {
        return authService.login(request, clientIp(httpReq), httpReq.getHeader("User-Agent"), httpResp);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            HttpServletRequest httpReq,
            HttpServletResponse httpResp
    ) {
        String sessionId = principal != null ? principal.getSessionId() : null;
        String userId = principal != null ? principal.getUserId() : null;
        authService.logout(sessionId, userId, clientIp(httpReq), httpResp);
    }

    @PostMapping("/verify-email")
    public Map<String, String> verifyEmail(
            @Valid @RequestBody ApiDtos.VerifyEmailRequest request,
            HttpServletRequest httpReq
    ) {
        authService.verifyEmail(request.token(), clientIp(httpReq));
        return Map.of("message", "Email verified successfully.");
    }

    @PostMapping("/password-reset/request")
    public Map<String, String> requestPasswordReset(
            @Valid @RequestBody ApiDtos.PasswordResetRequest request,
            HttpServletRequest httpReq
    ) {
        authService.requestPasswordReset(request.email(), clientIp(httpReq));
        return Map.of("message", "If an account exists for that email, a password reset instruction has been recorded.");
    }

    private String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
