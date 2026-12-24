package com.preppulse.controller;

import com.preppulse.dto.question.CreateQuestionRequest;
import com.preppulse.dto.question.QuestionResponse;
import com.preppulse.entity.RoleCategory;
import com.preppulse.security.UserPrincipal;
import com.preppulse.service.QuestionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/questions")
@Tag(name = "Question Bank", description = "Role-based interview question bank, random draw, and custom questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @GetMapping
    @Operation(summary = "List questions optionally filtered by roleCategory and search text")
    public ResponseEntity<List<QuestionResponse>> listQuestions(
            @RequestParam(required = false) RoleCategory roleCategory,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(questionService.listQuestions(roleCategory, search));
    }

    @GetMapping("/random")
    @Operation(summary = "Draw a random interview question optionally filtered by roleCategory")
    public ResponseEntity<QuestionResponse> randomQuestion(
            @RequestParam(required = false) RoleCategory roleCategory
    ) {
        return ResponseEntity.ok(questionService.getRandomQuestion(roleCategory));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single interview question by ID")
    public ResponseEntity<QuestionResponse> getQuestion(@PathVariable Long id) {
        return ResponseEntity.ok(questionService.getQuestionById(id));
    }

    @PostMapping
    @Operation(summary = "Create a custom interview question")
    public ResponseEntity<QuestionResponse> createQuestion(
            @Valid @RequestBody CreateQuestionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(questionService.createQuestion(request, principal.getId()));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a custom question owned by the current user")
    public ResponseEntity<Void> deleteQuestion(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        questionService.deleteCustomQuestion(id, principal.getId());
        return ResponseEntity.noContent().build();
    }
}
