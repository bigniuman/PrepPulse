package com.preppulse.dto.feedback;

import com.preppulse.entity.PeerFeedback;
import java.time.Instant;

public record FeedbackResponse(
        Long id,
        Long sessionId,
        Long reviewerId,
        String reviewerUsername,
        Integer starScore,
        Integer clarityScore,
        Integer techScore,
        Integer relevanceScore,
        Double averageScore,
        String comment,
        Instant createdAt
) {
    public static FeedbackResponse from(PeerFeedback f) {
        double avg = (f.getStarScore() + f.getClarityScore() + f.getTechScore() + f.getRelevanceScore()) / 4.0;
        double rounded = Math.round(avg * 100.0) / 100.0;
        return new FeedbackResponse(
                f.getId(),
                f.getSession().getId(),
                f.getReviewer().getId(),
                f.getReviewer().getUsername(),
                f.getStarScore(),
                f.getClarityScore(),
                f.getTechScore(),
                f.getRelevanceScore(),
                rounded,
                f.getComment(),
                f.getCreatedAt()
        );
    }
}
