package com.preppulse.dto.question;

import com.preppulse.entity.Difficulty;
import com.preppulse.entity.RoleCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateQuestionRequest(
        @NotNull(message = "Role category is required")
        RoleCategory roleCategory,

        Difficulty difficulty,

        @NotBlank(message = "Question title is required")
        @Size(min = 5, max = 160, message = "Title must be between 5 and 160 characters")
        String title,

        @NotBlank(message = "Question prompt is required")
        @Size(min = 10, max = 2000, message = "Prompt must be between 10 and 2000 characters")
        String prompt,

        @Size(max = 1500, message = "STAR hints must not exceed 1500 characters")
        String starHints
) {}
