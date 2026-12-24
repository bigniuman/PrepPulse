package com.preppulse.controller;

import com.preppulse.dto.session.SelfEvaluationRequest;
import com.preppulse.dto.session.SessionResponse;
import com.preppulse.entity.RoleCategory;
import com.preppulse.security.UserPrincipal;
import com.preppulse.service.PracticeSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
@Tag(name = "Practice Sessions", description = "Record mock interview attempts, self-evaluate, and share for peer review")
public class PracticeSessionController {

    private final PracticeSessionService sessionService;

    public PracticeSessionController(PracticeSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Create a new practice session with optional audio file and STAR bullet notes")
    public ResponseEntity<SessionResponse> createSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("questionId") Long questionId,
            @RequestParam(value = "durationSec", required = false, defaultValue = "0") Integer durationSec,
            @RequestParam(value = "starNotes", required = false) String starNotes,
            @RequestPart(value = "audio", required = false) MultipartFile audio
    ) {
        SessionResponse created = sessionService.createSession(
                principal.getId(), questionId, durationSec, starNotes, audio
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @Operation(summary = "List practice sessions (scope=mine or scope=public) with optional roleCategory filter")
    public ResponseEntity<List<SessionResponse>> listSessions(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "mine") String scope,
            @RequestParam(required = false) RoleCategory roleCategory
    ) {
        return ResponseEntity.ok(sessionService.listSessions(principal.getId(), scope, roleCategory));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get practice session detail")
    public ResponseEntity<SessionResponse> getSession(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(sessionService.getSessionById(id, principal.getId()));
    }

    @PatchMapping("/{id}/self-eval")
    @Operation(summary = "Submit 4-dimension rubric self-evaluation and peer-sharing toggle")
    public ResponseEntity<SessionResponse> submitSelfEval(
            @PathVariable Long id,
            @Valid @RequestBody SelfEvaluationRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(sessionService.submitSelfEvaluation(id, principal.getId(), request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a practice session owned by the current user")
    public ResponseEntity<Void> deleteSession(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        sessionService.deleteSession(id, principal.getId());
        return ResponseEntity.noContent().build();
    }
}
