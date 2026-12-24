package com.preppulse.controller;

import com.preppulse.dto.feedback.CreateFeedbackRequest;
import com.preppulse.dto.feedback.FeedbackResponse;
import com.preppulse.security.UserPrincipal;
import com.preppulse.service.PeerFeedbackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sessions/{sessionId}/feedback")
@Tag(name = "Peer Feedback", description = "Structured 4-dimension peer rubric ratings and comments")
public class PeerFeedbackController {

    private final PeerFeedbackService feedbackService;

    public PeerFeedbackController(PeerFeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping
    @Operation(summary = "Submit structured peer feedback on a public practice session")
    public ResponseEntity<FeedbackResponse> submitFeedback(
            @PathVariable Long sessionId,
            @Valid @RequestBody CreateFeedbackRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feedbackService.createFeedback(sessionId, principal.getId(), request));
    }

    @GetMapping
    @Operation(summary = "List all peer feedback entries for a session")
    public ResponseEntity<List<FeedbackResponse>> listFeedback(
            @PathVariable Long sessionId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(feedbackService.listFeedback(sessionId, principal.getId()));
    }
}
