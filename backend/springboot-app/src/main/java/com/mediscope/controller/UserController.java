package com.mediscope.controller;

import com.mediscope.dto.ApiDtos;
import com.mediscope.model.UserDocument;
import com.mediscope.repository.UserRepository;
import com.mediscope.security.AuthUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public ApiDtos.UserProfileResponse me(@AuthenticationPrincipal AuthUserPrincipal principal) {
        UserDocument user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return ApiDtos.UserProfileResponse.from(user);
    }

    @PatchMapping("/me")
    public ApiDtos.UserProfileResponse updateMe(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @Valid @RequestBody ApiDtos.UpdateProfileRequest req
    ) {
        UserDocument user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (req.displayName() != null && !req.displayName().isBlank()) {
            user.setDisplayName(req.displayName().trim());
        }
        if (req.affiliation() != null) {
            user.setAffiliation(req.affiliation().trim());
        }
        if (req.preferences() != null) {
            user.setPreferences(req.preferences());
        }
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);
        return ApiDtos.UserProfileResponse.from(user);
    }
}
