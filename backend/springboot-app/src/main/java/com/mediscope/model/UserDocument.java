package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
public class UserDocument {
    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;
    private String displayName;
    private String role = "RESEARCHER";
    private String affiliation;
    private boolean emailVerified = false;
    private String emailVerificationTokenHash;
    private String passwordResetTokenHash;
    private Instant passwordResetExpiresAt;
    private UserPreferences preferences = new UserPreferences();
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    public static class UserPreferences {
        private String theme = "science-kingdom";
        private boolean animationsEnabled = true;
        private boolean reducedMotion = false;
        private boolean notificationsEnabled = true;
        private ResearchMode defaultResearchMode = ResearchMode.QUICK_DISCOVERY;

        public String getTheme() { return theme; }
        public void setTheme(String theme) { this.theme = theme; }
        public boolean isAnimationsEnabled() { return animationsEnabled; }
        public void setAnimationsEnabled(boolean animationsEnabled) { this.animationsEnabled = animationsEnabled; }
        public boolean isReducedMotion() { return reducedMotion; }
        public void setReducedMotion(boolean reducedMotion) { this.reducedMotion = reducedMotion; }
        public boolean isNotificationsEnabled() { return notificationsEnabled; }
        public void setNotificationsEnabled(boolean notificationsEnabled) { this.notificationsEnabled = notificationsEnabled; }
        public ResearchMode getDefaultResearchMode() { return defaultResearchMode; }
        public void setDefaultResearchMode(ResearchMode defaultResearchMode) { this.defaultResearchMode = defaultResearchMode; }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getAffiliation() { return affiliation; }
    public void setAffiliation(String affiliation) { this.affiliation = affiliation; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
    public String getEmailVerificationTokenHash() { return emailVerificationTokenHash; }
    public void setEmailVerificationTokenHash(String emailVerificationTokenHash) { this.emailVerificationTokenHash = emailVerificationTokenHash; }
    public String getPasswordResetTokenHash() { return passwordResetTokenHash; }
    public void setPasswordResetTokenHash(String passwordResetTokenHash) { this.passwordResetTokenHash = passwordResetTokenHash; }
    public Instant getPasswordResetExpiresAt() { return passwordResetExpiresAt; }
    public void setPasswordResetExpiresAt(Instant passwordResetExpiresAt) { this.passwordResetExpiresAt = passwordResetExpiresAt; }
    public UserPreferences getPreferences() { return preferences; }
    public void setPreferences(UserPreferences preferences) { this.preferences = preferences; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
