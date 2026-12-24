package com.preppulse.service;

import com.preppulse.dto.session.SelfEvaluationRequest;
import com.preppulse.dto.session.SessionResponse;
import com.preppulse.entity.PeerFeedback;
import com.preppulse.entity.PracticeSession;
import com.preppulse.entity.Question;
import com.preppulse.entity.RoleCategory;
import com.preppulse.entity.User;
import com.preppulse.exception.BadRequestException;
import com.preppulse.exception.ForbiddenException;
import com.preppulse.exception.ResourceNotFoundException;
import com.preppulse.repository.PeerFeedbackRepository;
import com.preppulse.repository.PracticeSessionRepository;
import com.preppulse.repository.QuestionRepository;
import com.preppulse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class PracticeSessionService {

    private final PracticeSessionRepository sessionRepository;
    private final QuestionRepository questionRepository;
    private final UserRepository userRepository;
    private final PeerFeedbackRepository feedbackRepository;
    private final AudioStorageService audioStorageService;

    public PracticeSessionService(
            PracticeSessionRepository sessionRepository,
            QuestionRepository questionRepository,
            UserRepository userRepository,
            PeerFeedbackRepository feedbackRepository,
            AudioStorageService audioStorageService
    ) {
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
        this.feedbackRepository = feedbackRepository;
        this.audioStorageService = audioStorageService;
    }

    @Transactional
    public SessionResponse createSession(
            Long userId,
            Long questionId,
            Integer durationSec,
            String starNotes,
            MultipartFile audioFile
    ) {
        if (questionId == null) {
            throw new BadRequestException("questionId is required.");
        }
        boolean hasAudio = audioFile != null && !audioFile.isEmpty();
        boolean hasNotes = starNotes != null && !starNotes.isBlank();
        if (!hasAudio && !hasNotes) {
            throw new BadRequestException("Please record an audio answer or enter STAR key points before submitting.");
        }
        if (durationSec != null && (durationSec < 0 || durationSec > 3600)) {
            throw new BadRequestException("durationSec must be between 0 and 3600 seconds.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + questionId));

        String storedAudio = hasAudio ? audioStorageService.store(audioFile) : null;

        PracticeSession session = new PracticeSession();
        session.setUser(user);
        session.setQuestion(question);
        session.setAudioPath(storedAudio);
        session.setDurationSec(durationSec != null ? durationSec : 0);
        session.setStarNotes(hasNotes ? starNotes.trim() : null);
        session.setPublic(false);

        PracticeSession saved = sessionRepository.save(session);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listSessions(Long currentUserId, String scope, RoleCategory roleCategory) {
        List<PracticeSession> sessions;
        if ("public".equalsIgnoreCase(scope)) {
            sessions = sessionRepository.findPublicWithDetails(roleCategory);
        } else {
            sessions = sessionRepository.findMineWithDetails(currentUserId);
            if (roleCategory != null) {
                sessions = sessions.stream()
                        .filter(s -> s.getQuestion().getRoleCategory() == roleCategory)
                        .toList();
            }
        }
        return sessions.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse getSessionById(Long sessionId, Long currentUserId) {
        PracticeSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Practice session not found."));
        if (!session.getUser().getId().equals(currentUserId) && !session.isPublic()) {
            throw new ForbiddenException("This practice session is private.");
        }
        return toResponse(session);
    }

    @Transactional
    public SessionResponse submitSelfEvaluation(Long sessionId, Long currentUserId, SelfEvaluationRequest req) {
        PracticeSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Practice session not found."));
        if (!session.getUser().getId().equals(currentUserId)) {
            throw new ForbiddenException("Only the owner can submit self-evaluation for this session.");
        }

        session.setSelfStar(req.selfStar());
        session.setSelfClarity(req.selfClarity());
        session.setSelfTech(req.selfTech());
        session.setSelfRelevance(req.selfRelevance());
        session.setSelfReflection(
                req.selfReflection() != null && !req.selfReflection().isBlank()
                        ? req.selfReflection().trim()
                        : null
        );
        session.setPublic(Boolean.TRUE.equals(req.isPublic()));

        PracticeSession updated = sessionRepository.save(session);
        return toResponse(updated);
    }

    @Transactional
    public void deleteSession(Long sessionId, Long currentUserId) {
        PracticeSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Practice session not found."));
        if (!session.getUser().getId().equals(currentUserId)) {
            throw new ForbiddenException("You can only delete your own practice sessions.");
        }
        String audioPath = session.getAudioPath();
        sessionRepository.delete(session);
        audioStorageService.deleteQuietly(audioPath);
    }

    private SessionResponse toResponse(PracticeSession session) {
        List<PeerFeedback> feedbacks = feedbackRepository.findBySessionIdWithReviewer(session.getId());
        Double peerAvg = null;
        if (!feedbacks.isEmpty()) {
            double total = 0.0;
            for (PeerFeedback f : feedbacks) {
                total += (f.getStarScore() + f.getClarityScore() + f.getTechScore() + f.getRelevanceScore()) / 4.0;
            }
            peerAvg = Math.round((total / feedbacks.size()) * 100.0) / 100.0;
        }
        return SessionResponse.from(session, feedbacks.size(), peerAvg);
    }
}
