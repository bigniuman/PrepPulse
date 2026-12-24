package com.preppulse.service;

import com.preppulse.dto.feedback.CreateFeedbackRequest;
import com.preppulse.dto.feedback.FeedbackResponse;
import com.preppulse.entity.PeerFeedback;
import com.preppulse.entity.PracticeSession;
import com.preppulse.entity.User;
import com.preppulse.exception.BadRequestException;
import com.preppulse.exception.ForbiddenException;
import com.preppulse.exception.ResourceNotFoundException;
import com.preppulse.repository.PeerFeedbackRepository;
import com.preppulse.repository.PracticeSessionRepository;
import com.preppulse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PeerFeedbackService {

    private final PeerFeedbackRepository feedbackRepository;
    private final PracticeSessionRepository sessionRepository;
    private final UserRepository userRepository;

    public PeerFeedbackService(
            PeerFeedbackRepository feedbackRepository,
            PracticeSessionRepository sessionRepository,
            UserRepository userRepository
    ) {
        this.feedbackRepository = feedbackRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public FeedbackResponse createFeedback(Long sessionId, Long reviewerId, CreateFeedbackRequest req) {
        PracticeSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Practice session not found."));

        if (!session.isPublic()) {
            throw new ForbiddenException("Peer feedback can only be submitted on public practice sessions.");
        }
        if (session.getUser().getId().equals(reviewerId)) {
            throw new BadRequestException("You cannot submit peer feedback on your own recording. Use self-evaluation instead.");
        }

        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer account not found."));

        PeerFeedback feedback = new PeerFeedback();
        feedback.setSession(session);
        feedback.setReviewer(reviewer);
        feedback.setStarScore(req.starScore());
        feedback.setClarityScore(req.clarityScore());
        feedback.setTechScore(req.techScore());
        feedback.setRelevanceScore(req.relevanceScore());
        feedback.setComment(req.comment().trim());

        return FeedbackResponse.from(feedbackRepository.save(feedback));
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> listFeedback(Long sessionId, Long currentUserId) {
        PracticeSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Practice session not found."));
        if (!session.isPublic() && !session.getUser().getId().equals(currentUserId)) {
            throw new ForbiddenException("This practice session is private.");
        }
        return feedbackRepository.findBySessionIdWithReviewer(sessionId)
                .stream()
                .map(FeedbackResponse::from)
                .toList();
    }
}
