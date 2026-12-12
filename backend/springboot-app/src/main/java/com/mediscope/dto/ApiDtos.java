package com.mediscope.dto;

import com.mediscope.model.ResearchMode;
import com.mediscope.model.UserDocument;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public final class ApiDtos {
    private ApiDtos() {}

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 10, max = 128) String password,
            @NotBlank @Size(min = 2, max = 80) String displayName,
            @Size(max = 120) String affiliation
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record PasswordResetRequest(@NotBlank @Email String email) {}

    public record VerifyEmailRequest(@NotBlank String token) {}

    public record UpdateProfileRequest(
            @Size(min = 2, max = 80) String displayName,
            @Size(max = 120) String affiliation,
            UserDocument.UserPreferences preferences
    ) {}

    public record UserProfileResponse(
            String id,
            String email,
            String displayName,
            String role,
            boolean emailVerified,
            String affiliation,
            UserDocument.UserPreferences preferences,
            String createdAt
    ) {
        public static UserProfileResponse from(UserDocument u) {
            return new UserProfileResponse(
                    u.getId(),
                    u.getEmail(),
                    u.getDisplayName(),
                    u.getRole(),
                    u.isEmailVerified(),
                    u.getAffiliation(),
                    u.getPreferences(),
                    u.getCreatedAt().toString()
            );
        }
    }

    public record CreateInvestigationRequest(
            @NotBlank @Size(min = 10, max = 1000) String question,
            List<@Size(max = 300) String> objectives,
            ResearchMode mode,
            List<@Size(max = 120) String> comparisonTargets
    ) {}

    public record FollowUpQuestionRequest(
            @NotBlank @Size(min = 3, max = 1000) String question
    ) {}

    public record SaveBookmarkRequest(
            @NotBlank String investigationId,
            @NotBlank @Size(max = 60) String category,
            @NotBlank @Size(max = 80) String collectionName,
            @Size(max = 1000) String notes
    ) {}

    public record DeleteAccountRequest(@NotBlank @Email String confirmEmail) {}

    public record ApiErrorResponse(
            String code,
            String message,
            String timestamp
    ) {}

    public record InternalProgressUpdate(
            String status,
            String currentStage,
            Integer progressPercent,
            Integer sourcesCollectedCount,
            Integer sourcesTargetCount,
            Integer evidenceCount,
            Integer contradictionCount,
            String errorMessage,
            String partialCompletionNote,
            Map<String, String> activeAgents,
            Map<String, Object> researchPlan,
            List<Map<String, Object>> sources,
            List<Map<String, Object>> evidence,
            Map<String, Object> report
    ) {}
}
