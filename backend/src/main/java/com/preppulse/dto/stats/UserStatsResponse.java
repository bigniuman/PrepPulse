package com.preppulse.dto.stats;

public record UserStatsResponse(
        long totalSessions,
        long evaluatedSessions,
        long publicSessions,
        long peerFeedbackGiven,
        long peerFeedbackReceived,
        double avgSelfStar,
        double avgSelfClarity,
        double avgSelfTech,
        double avgSelfRelevance,
        double overallSelfAverage,
        double avgPeerStar,
        double avgPeerClarity,
        double avgPeerTech,
        double avgPeerRelevance,
        double overallPeerAverage
) {}
