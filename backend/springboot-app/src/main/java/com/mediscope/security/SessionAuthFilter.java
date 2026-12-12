package com.mediscope.security;

import com.mediscope.model.UserDocument;
import com.mediscope.model.UserSessionDocument;
import com.mediscope.repository.UserRepository;
import com.mediscope.repository.UserSessionRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Arrays;
import java.util.Optional;

@Component
public class SessionAuthFilter extends OncePerRequestFilter {
    public static final String SESSION_COOKIE_NAME = "MEDISCOPE_SESSION";

    private final UserSessionRepository sessionRepository;
    private final UserRepository userRepository;

    public SessionAuthFilter(UserSessionRepository sessionRepository, UserRepository userRepository) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            extractSessionToken(request).ifPresent(rawToken -> {
                String tokenHash = TokenHashUtil.sha256(rawToken);
                sessionRepository.findBySessionTokenHashAndRevokedFalse(tokenHash).ifPresent(session -> {
                    if (session.getExpiresAt() != null && session.getExpiresAt().isAfter(Instant.now())) {
                        Optional<UserDocument> userOpt = userRepository.findById(session.getUserId());
                        userOpt.ifPresent(user -> {
                            AuthUserPrincipal principal = new AuthUserPrincipal(
                                    user.getId(),
                                    user.getEmail(),
                                    user.getRole(),
                                    session.getId()
                            );
                            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                    principal, null, principal.getAuthorities()
                            );
                            SecurityContextHolder.getContext().setAuthentication(auth);
                            session.setLastActiveAt(Instant.now());
                            sessionRepository.save(session);
                        });
                    }
                });
            });
        }
        filterChain.doFilter(request, response);
    }

    private Optional<String> extractSessionToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return Optional.empty();
        return Arrays.stream(cookies)
                .filter(c -> SESSION_COOKIE_NAME.equals(c.getName()))
                .map(Cookie::getValue)
                .filter(v -> v != null && !v.isBlank())
                .findFirst();
    }
}
