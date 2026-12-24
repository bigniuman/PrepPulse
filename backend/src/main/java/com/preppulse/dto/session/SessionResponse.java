package com.preppulse.dto.session;

import com.preppulse.entity.Difficulty;
import com.preppulse.entity.PracticeSession;
import com.preppulse.entity.RoleCategory;
import java.time.Instant;

public record SessionResponse(
        Long id,
        Long userId,
        String username,
        Long questionId,
        RoleCategory roleCategory,
        Difficulty difficulty,
        String questionTitle,
        String questionPrompt,
        String audioUrl,
        Integer durationSec,
        String starNotes,
        Integer selfStar,
        Integer selfClarity,
        Integer selfTech,
        Integer selfRelevance,
        Double selfAverage,
        String selfReflection,
        boolean isPublic,
        long feedbackCount,
        Double peerAverage,
        Instant createdAt
) {
    public static SessionResponse from(PracticeSession s, long feedbackCount, Double peerAverage) {
        Double selfAvg = null;
        if (s.hasSelfEvaluation()) {
            double avg = (s.getSelfStar() + s.getSelfClarity() + s.getSelfTech() + s.getSelfRelevance()) / 4.0;
            selfAvg = Math.round(avg * 100.0) / 100.0;
        }
        String audioUrl = (s.getAudioPath() != null && !s.getAudioPath().isBlank())
                ? "/api/audio/" + s.getAudioPath()
                : null;
        return new SessionResponse(
                s.getId(),
                s.getUser().getId(),
                s.getUser().getUsername(),
                s.getQuestion().getId(),
                s.getQuestion().getRoleCategory(),
                s.getQuestion().getDifficulty(),
                s.getQuestion().getTitle(),
                s.getQuestion().getPrompt(),
                audioUrl,
                s.getDurationSec(),
                s.getStarNotes(),
                s.getSelfStar(),
                s.getSelfClarity(),
                s.getSelfTech(),
                s.getSelfRelevance(),
                selfAvg,
                s.getSelfReflection(),
                s.isPublic(),
                feedbackCount,
                peerAverage,
                s.getCreatedAt()
        );
    }
}
