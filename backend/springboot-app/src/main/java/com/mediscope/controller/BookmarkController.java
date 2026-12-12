package com.mediscope.controller;

import com.mediscope.dto.ApiDtos;
import com.mediscope.model.BookmarkDocument;
import com.mediscope.model.InvestigationDocument;
import com.mediscope.repository.BookmarkRepository;
import com.mediscope.security.AuthUserPrincipal;
import com.mediscope.service.InvestigationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/bookmarks")
public class BookmarkController {
    private final BookmarkRepository bookmarkRepository;
    private final InvestigationService investigationService;

    public BookmarkController(BookmarkRepository bookmarkRepository, InvestigationService investigationService) {
        this.bookmarkRepository = bookmarkRepository;
        this.investigationService = investigationService;
    }

    @GetMapping
    public List<BookmarkDocument> list(@AuthenticationPrincipal AuthUserPrincipal principal) {
        return bookmarkRepository.findByUserIdOrderByCreatedAtDesc(principal.getUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookmarkDocument save(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @Valid @RequestBody ApiDtos.SaveBookmarkRequest req
    ) {
        InvestigationDocument inv = investigationService.getOwnedInvestigation(req.investigationId(), principal.getUserId());

        BookmarkDocument bm = bookmarkRepository
                .findByUserIdAndInvestigationId(principal.getUserId(), req.investigationId())
                .orElseGet(BookmarkDocument::new);

        bm.setUserId(principal.getUserId());
        bm.setInvestigationId(inv.getId());
        bm.setInvestigationTitle(inv.getTitle());
        bm.setCategory(req.category().trim());
        bm.setCollectionName(req.collectionName().trim());
        bm.setNotes(req.notes() != null ? req.notes().trim() : "");
        bm.setCreatedAt(Instant.now());
        return bookmarkRepository.save(bm);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal AuthUserPrincipal principal,
            @PathVariable String id
    ) {
        BookmarkDocument bm = bookmarkRepository.findByIdAndUserId(id, principal.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bookmark not found."));
        bookmarkRepository.delete(bm);
    }
}
