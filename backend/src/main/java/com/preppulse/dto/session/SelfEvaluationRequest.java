package com.preppulse.dto.session;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SelfEvaluationRequest(
        @NotNull(message = "STAR structure score is required")
        @Min(value = 1, message = "Score must be between 1 and 5")
        @Max(value = 5, message = "Score must be between 1 and 5")
        Integer selfStar,

        @NotNull(message = "Clarity & pacing score is required")
        @Min(value = 1, message = "Score must be between 1 and 5")
        @Max(value = 5, message = "Score must be between 1 and 5")
        Integer selfClarity,

        @NotNull(message = "Technical depth score is required")
        @Min(value = 1, message = "Score must be between 1 and 5")
        @Max(value = 5, message = "Score must be between 1 and 5")
        Integer selfTech,

        @NotNull(message = "Relevance score is required")
        @Min(value = 1, message = "Score must be between 1 and 5")
        @Max(value = 5, message = "Score must be between 1 and 5")
        Integer selfRelevance,

        @Size(max = 2000, message = "Reflection must not exceed 2000 characters")
        String selfReflection,

        @NotNull(message = "isPublic share preference is required")
        Boolean isPublic
) {}
