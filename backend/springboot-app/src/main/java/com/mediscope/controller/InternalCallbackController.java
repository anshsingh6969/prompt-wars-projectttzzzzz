package com.mediscope.controller;

import com.mediscope.config.AppProperties;
import com.mediscope.dto.ApiDtos;
import com.mediscope.security.TokenHashUtil;
import com.mediscope.service.InvestigationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/internal")
public class InternalCallbackController {
    private final AppProperties appProperties;
    private final InvestigationService investigationService;

    public InternalCallbackController(AppProperties appProperties, InvestigationService investigationService) {
        this.appProperties = appProperties;
        this.investigationService = investigationService;
    }

    @PostMapping("/investigations/{id}/progress")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void receiveProgress(
            @RequestHeader(value = "X-Internal-Secret", required = false) String secret,
            @PathVariable String id,
            @RequestBody ApiDtos.InternalProgressUpdate update
    ) {
        if (!TokenHashUtil.constantTimeEquals(secret, appProperties.getInternalServiceSecret())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid internal service credential.");
        }
        investigationService.applyInternalProgress(id, update);
    }
}
