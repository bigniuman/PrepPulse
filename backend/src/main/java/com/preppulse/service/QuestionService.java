package com.preppulse.service;

import com.preppulse.dto.question.CreateQuestionRequest;
import com.preppulse.dto.question.QuestionResponse;
import com.preppulse.entity.Difficulty;
import com.preppulse.entity.Question;
import com.preppulse.entity.RoleCategory;
import com.preppulse.entity.User;
import com.preppulse.exception.ForbiddenException;
import com.preppulse.exception.ResourceNotFoundException;
import com.preppulse.repository.QuestionRepository;
import com.preppulse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class QuestionService {

    private static final String DEFAULT_STAR_HINTS =
            "S: Briefly set the context or technical constraints.\n"
                    + "T: Clarify your specific responsibility or goal.\n"
                    + "A: Walk through concrete engineering decisions and trade-offs you made.\n"
                    + "R: Quantify the impact, metrics, or lessons learned.";

    private final QuestionRepository questionRepository;
    private final UserRepository userRepository;

    public QuestionService(QuestionRepository questionRepository, UserRepository userRepository) {
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<QuestionResponse> listQuestions(RoleCategory roleCategory, String search) {
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        return questionRepository.findFiltered(roleCategory, normalizedSearch)
                .stream()
                .map(QuestionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuestionResponse getRandomQuestion(RoleCategory roleCategory) {
        List<Question> pool = (roleCategory != null)
                ? questionRepository.findByRoleCategory(roleCategory)
                : questionRepository.findAll();

        if (pool.isEmpty()) {
            throw new ResourceNotFoundException("No interview questions found for the selected role.");
        }
        Question picked = pool.get(ThreadLocalRandom.current().nextInt(pool.size()));
        return QuestionResponse.from(picked);
    }

    @Transactional(readOnly = true)
    public QuestionResponse getQuestionById(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
        return QuestionResponse.from(question);
    }

    @Transactional
    public QuestionResponse createQuestion(CreateQuestionRequest request, Long userId) {
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Question question = new Question();
        question.setRoleCategory(request.roleCategory());
        question.setDifficulty(request.difficulty() != null ? request.difficulty() : Difficulty.MEDIUM);
        question.setTitle(request.title().trim());
        question.setPrompt(request.prompt().trim());
        question.setStarHints(
                request.starHints() != null && !request.starHints().isBlank()
                        ? request.starHints().trim()
                        : DEFAULT_STAR_HINTS
        );
        question.setCreatedBy(author);
        question.setCustom(true);

        return QuestionResponse.from(questionRepository.save(question));
    }

    @Transactional
    public void deleteCustomQuestion(Long questionId, Long userId) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + questionId));
        if (!question.isCustom() || question.getCreatedBy() == null || !question.getCreatedBy().getId().equals(userId)) {
            throw new ForbiddenException("You can only delete custom questions you created.");
        }
        questionRepository.delete(question);
    }
}
