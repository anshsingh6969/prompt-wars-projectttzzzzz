package com.mediscope.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "mediscope")
public class AppProperties {
    private String sessionSecret;
    private boolean cookieSecure = false;
    private String cookieSameSite = "Lax";
    private int sessionTtlHours = 24;
    private String corsAllowedOrigins = "http://localhost:5173";
    private String internalServiceUrl = "http://localhost:8001";
    private String internalServiceSecret;
    private String callbackBaseUrl = "http://localhost:8080";

    public List<String> getAllowedOriginList() {
        return Arrays.stream(corsAllowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public String getSessionSecret() { return sessionSecret; }
    public void setSessionSecret(String sessionSecret) { this.sessionSecret = sessionSecret; }
    public boolean isCookieSecure() { return cookieSecure; }
    public void setCookieSecure(boolean cookieSecure) { this.cookieSecure = cookieSecure; }
    public String getCookieSameSite() { return cookieSameSite; }
    public void setCookieSameSite(String cookieSameSite) { this.cookieSameSite = cookieSameSite; }
    public int getSessionTtlHours() { return sessionTtlHours; }
    public void setSessionTtlHours(int sessionTtlHours) { this.sessionTtlHours = sessionTtlHours; }
    public String getCorsAllowedOrigins() { return corsAllowedOrigins; }
    public void setCorsAllowedOrigins(String corsAllowedOrigins) { this.corsAllowedOrigins = corsAllowedOrigins; }
    public String getInternalServiceUrl() { return internalServiceUrl; }
    public void setInternalServiceUrl(String internalServiceUrl) { this.internalServiceUrl = internalServiceUrl; }
    public String getInternalServiceSecret() { return internalServiceSecret; }
    public void setInternalServiceSecret(String internalServiceSecret) { this.internalServiceSecret = internalServiceSecret; }
    public String getCallbackBaseUrl() { return callbackBaseUrl; }
    public void setCallbackBaseUrl(String callbackBaseUrl) { this.callbackBaseUrl = callbackBaseUrl; }
}
