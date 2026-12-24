package com.preppulse.dto.question;

import com.preppulse.entity.Difficulty;
import com.preppulse.entity.Question;
import com.preppulse.entity.RoleCategory;
import java.time.Instant;

public record QuestionResponse(
        Long id,
        RoleCategory roleCategory,
        Difficulty difficulty,
        String title,
        String prompt,
        String starHints,
        boolean custom,
        Long createdById,
        String createdByUsername,
        Instant createdAt
) {
    public static QuestionResponse from(Question q) {
        return new QuestionResponse(
                q.getId(),
                q.getRoleCategory(),
                q.getDifficulty(),
                q.getTitle(),
                q.getPrompt(),
                q.getStarHints(),
                q.isCustom(),
                q.getCreatedBy() != null ? q.getCreatedBy().getId() : null,
                q.getCreatedBy() != null ? q.getCreatedBy().getUsername() : "PrepPulse Curated",
                q.getCreatedAt()
        );
    }
}
