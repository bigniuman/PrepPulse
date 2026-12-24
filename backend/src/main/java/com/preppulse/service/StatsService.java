package com.preppulse.service;

import com.preppulse.dto.stats.UserStatsResponse;
import com.preppulse.entity.PeerFeedback;
import com.preppulse.entity.PracticeSession;
import com.preppulse.repository.PeerFeedbackRepository;
import com.preppulse.repository.PracticeSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StatsService {

    private final PracticeSessionRepository sessionRepository;
    private final PeerFeedbackRepository feedbackRepository;

    public StatsService(PracticeSessionRepository sessionRepository, PeerFeedbackRepository feedbackRepository) {
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
    }

    @Transactional(readOnly = true)
    public UserStatsResponse getUserStats(Long userId) {
        List<PracticeSession> mySessions = sessionRepository.findMineWithDetails(userId);
        List<PracticeSession> evaluated = mySessions.stream()
                .filter(PracticeSession::hasSelfEvaluation)
                .toList();

        long totalSessions = mySessions.size();
        long evaluatedCount = evaluated.size();
        long publicSessions = mySessions.stream().filter(PracticeSession::isPublic).count();
        long feedbackGiven = feedbackRepository.countByReviewerId(userId);
        List<PeerFeedback> received = feedbackRepository.findAllReceivedByOwner(userId);

        double avgSelfStar = round(evaluated.stream().mapToInt(PracticeSession::getSelfStar).average().orElse(0));
        double avgSelfClarity = round(evaluated.stream().mapToInt(PracticeSession::getSelfClarity).average().orElse(0));
        double avgSelfTech = round(evaluated.stream().mapToInt(PracticeSession::getSelfTech).average().orElse(0));
        double avgSelfRelevance = round(evaluated.stream().mapToInt(PracticeSession::getSelfRelevance).average().orElse(0));
        double overallSelf = evaluatedCount == 0
                ? 0.0
                : round((avgSelfStar + avgSelfClarity + avgSelfTech + avgSelfRelevance) / 4.0);

        double avgPeerStar = round(received.stream().mapToInt(PeerFeedback::getStarScore).average().orElse(0));
        double avgPeerClarity = round(received.stream().mapToInt(PeerFeedback::getClarityScore).average().orElse(0));
        double avgPeerTech = round(received.stream().mapToInt(PeerFeedback::getTechScore).average().orElse(0));
        double avgPeerRelevance = round(received.stream().mapToInt(PeerFeedback::getRelevanceScore).average().orElse(0));
        double overallPeer = received.isEmpty()
                ? 0.0
                : round((avgPeerStar + avgPeerClarity + avgPeerTech + avgPeerRelevance) / 4.0);

        return new UserStatsResponse(
                totalSessions,
                evaluatedCount,
                publicSessions,
                feedbackGiven,
                received.size(),
                avgSelfStar,
                avgSelfClarity,
                avgSelfTech,
                avgSelfRelevance,
                overallSelf,
                avgPeerStar,
                avgPeerClarity,
                avgPeerTech,
                avgPeerRelevance,
                overallPeer
        );
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
