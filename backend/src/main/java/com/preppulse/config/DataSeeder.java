package com.preppulse.config;

import com.preppulse.entity.*;
import com.preppulse.repository.PeerFeedbackRepository;
import com.preppulse.repository.PracticeSessionRepository;
import com.preppulse.repository.QuestionRepository;
import com.preppulse.repository.UserRepository;
import com.preppulse.service.AudioStorageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final QuestionRepository questionRepository;
    private final UserRepository userRepository;
    private final PracticeSessionRepository sessionRepository;
    private final PeerFeedbackRepository feedbackRepository;
    private final PasswordEncoder passwordEncoder;
    private final AudioStorageService audioStorageService;
    private final boolean seedEnabled;

    public DataSeeder(
            QuestionRepository questionRepository,
            UserRepository userRepository,
            PracticeSessionRepository sessionRepository,
            PeerFeedbackRepository feedbackRepository,
            PasswordEncoder passwordEncoder,
            AudioStorageService audioStorageService,
            @Value("${app.seed.enabled:true}") boolean seedEnabled
    ) {
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
        this.passwordEncoder = passwordEncoder;
        this.audioStorageService = audioStorageService;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        seedQuestionsIfEmpty();
        seedDemoPeerDataIfEmpty();
    }

    private void seedQuestionsIfEmpty() {
        if (questionRepository.count() > 0) {
            return;
        }

        List<Question> curated = List.of(
                // SOFTWARE_ENGINEERING (4)
                makeQuestion(
                        RoleCategory.SOFTWARE_ENGINEERING,
                        Difficulty.MEDIUM,
                        "Debugging a Hard Production or Lab Bug",
                        "Tell me about the trickiest bug you encountered in a backend or systems project. How did you isolate the root cause and prevent it from recurring?",
                        "S: Describe the system, stack, and symptom.\nT: Explain what needed to be fixed and the deadline.\nA: Detail your hypothesis-driven debugging steps (logs, reproduction, tests).\nR: Share the fix, performance/reliability gain, and regression tests added."
                ),
                makeQuestion(
                        RoleCategory.SOFTWARE_ENGINEERING,
                        Difficulty.MEDIUM,
                        "Designing a Clean REST API with Validation",
                        "Walk me through how you would design and secure a RESTful API for a multi-user application, including authentication, error handling, and database indexing.",
                        "S: Anchor your answer in a concrete project or example domain.\nT: Clarify security, latency, and maintainability goals.\nA: Cover JWT/BCrypt, layered controllers/services, DTO validation, and indexes.\nR: Explain how these choices simplified frontend integration or prevented invalid state."
                ),
                makeQuestion(
                        RoleCategory.SOFTWARE_ENGINEERING,
                        Difficulty.HARD,
                        "Optimizing a Slow Database Query",
                        "Describe a time you improved the performance of an application or database query. What metrics did you measure before and after?",
                        "S: Identify the bottleneck (N+1 queries, missing index, heavy payload).\nT: State your target latency or throughput.\nA: Explain profiling tools (EXPLAIN, logs) and exact code/SQL changes.\nR: Quantify latency reduction or load capacity gained."
                ),
                makeQuestion(
                        RoleCategory.SOFTWARE_ENGINEERING,
                        Difficulty.EASY,
                        "Git Workflow & Handling Merge Conflicts",
                        "How do you structure Git branches and commits when collaborating on a multi-week software project, and how do you handle a tricky merge conflict?",
                        "S: Mention a team repository you worked on.\nT: Describe the goal of keeping main stable while shipping features.\nA: Explain feature branches, code review, rebasing/merging, and testing after resolving conflicts.\nR: Highlight smoother releases and fewer broken builds."
                ),

                // FRONTEND_MOBILE (4)
                makeQuestion(
                        RoleCategory.FRONTEND_MOBILE,
                        Difficulty.MEDIUM,
                        "Cross-Platform Mobile UX & Navigation",
                        "How do you design responsive, intuitive navigation and state management in a React Native / Expo app so it feels smooth across different screen sizes?",
                        "S: Reference a mobile app with multiple screens and forms.\nT: Outline UX goals such as clear hierarchy and minimal taps.\nA: Discuss Expo Router, token persistence, loading/error states, and reusable components.\nR: Explain how usability testing or user feedback validated the layout."
                ),
                makeQuestion(
                        RoleCategory.FRONTEND_MOBILE,
                        Difficulty.MEDIUM,
                        "Handling Network Latency & Offline Edge Cases",
                        "Tell me about a time you built a client feature that uploaded files or fetched live backend data. How did you handle slow networks, validation errors, and retries?",
                        "S: Describe the client-server interaction (e.g., audio/image upload or form submission).\nT: Clarify what a resilient user experience required.\nA: Explain optimistic UI, inline validation errors, Axios interceptors, and clear loading states.\nR: Note reduced failed submissions and clearer user feedback."
                ),
                makeQuestion(
                        RoleCategory.FRONTEND_MOBILE,
                        Difficulty.EASY,
                        "Component Architecture & Reusability",
                        "How do you decide when to break a UI screen into smaller reusable components, and how do you keep props and TypeScript types clean?",
                        "S: Cite a complex screen with repeated cards or forms.\nT: Aim for readability and zero duplicated UI logic.\nA: Explain prop interfaces, separation of data fetching from presentational components.\nR: Share faster feature iteration and fewer UI regressions."
                ),
                makeQuestion(
                        RoleCategory.FRONTEND_MOBILE,
                        Difficulty.HARD,
                        "Debugging a Tricky State or Re-render Issue",
                        "Describe a subtle React or React Native bug caused by stale closures, unnecessary re-renders, or lifecycle hooks. How did you diagnose and resolve it?",
                        "S: Explain the screen behavior (e.g., timer drift, audio player cleanup, stale list).\nT: Specify the intended responsive behavior.\nA: Detail React hooks cleanup, refs/memoization, and step-by-step diagnosis.\nR: Quantify smoother FPS or eliminated memory leaks."
                ),

                // DATA_AI (4)
                makeQuestion(
                        RoleCategory.DATA_AI,
                        Difficulty.MEDIUM,
                        "End-to-End Data Cleaning & Model Evaluation",
                        "Walk me through a data analysis or machine learning project you built. How did you handle messy data, prevent data leakage, and choose your evaluation metric?",
                        "S: State the dataset, domain, and problem statement.\nT: Explain why accuracy alone might be misleading.\nA: Cover train/validation split, preprocessing pipeline, and F1/AUC/RMSE choice.\nR: Share final metrics and what error analysis revealed."
                ),
                makeQuestion(
                        RoleCategory.DATA_AI,
                        Difficulty.MEDIUM,
                        "Explaining a Technical Model to Non-Technical Stakeholders",
                        "How would you explain overfitting, precision vs. recall, or an AI feature's limitations to a product manager or non-technical teammate?",
                        "S: Pick a realistic scenario (e.g., spam filter, medical screening, or recommendation).\nT: Goal is alignment on product trade-offs, not jargon.\nA: Use a clear analogy and connect false positives/negatives to user impact.\nR: Describe how the explanation leads to a better product decision."
                ),
                makeQuestion(
                        RoleCategory.DATA_AI,
                        Difficulty.HARD,
                        "Balancing Accuracy, Latency, and Cost in AI Apps",
                        "Suppose you are adding an ML or LLM feature to a student mobile app with strict latency and budget constraints. How would you architect and evaluate it?",
                        "S: Define the user interaction and latency budget.\nT: Balance quality against reliability and cost.\nA: Discuss deterministic fallbacks, caching, structured evaluation rubrics, and edge vs. server trade-offs.\nR: Explain how you would monitor real-world quality."
                ),
                makeQuestion(
                        RoleCategory.DATA_AI,
                        Difficulty.EASY,
                        "SQL Aggregations & Analytics Schema Design",
                        "How would you structure relational tables and SQL queries to compute user progress dashboards such as averages per category and weekly activity trends?",
                        "S: Reference a concrete product analytics dashboard.\nT: Keep queries fast and accurate as data grows.\nA: Explain normalized foreign keys, GROUP BY aggregations, and date indexing.\nR: Connect schema clarity to reliable user-facing insights."
                ),

                // TEAM_PROJECT_STAR (4)
                makeQuestion(
                        RoleCategory.TEAM_PROJECT_STAR,
                        Difficulty.MEDIUM,
                        "Articulating Your Individual Ownership in a Group Project",
                        "Tell me about a university team project you are most proud of. What was your exact personal contribution, and how did you coordinate with your teammates?",
                        "S: Briefly introduce the course project goal and team size.\nT: Separate the team's goal from your personal module ownership.\nA: Highlight interface contracts, milestones, and technical challenges you personally solved.\nR: Share the finished deliverable, demo outcome, and concrete metrics."
                ),
                makeQuestion(
                        RoleCategory.TEAM_PROJECT_STAR,
                        Difficulty.MEDIUM,
                        "Resolving a Technical Disagreement in a Team",
                        "Describe a time you and a teammate disagreed on a technical choice (such as framework, API schema, or scope). How did you reach a productive decision?",
                        "S: Present both viewpoints fairly without blaming anyone.\nT: Explain the deadline or quality constraint at stake.\nA: Show how you compared trade-offs objectively or built a quick prototype.\nR: Share the final decision and how it strengthened team collaboration."
                ),
                makeQuestion(
                        RoleCategory.TEAM_PROJECT_STAR,
                        Difficulty.EASY,
                        "Delivering Under a Tight Coursework Deadline",
                        "Tell me about a time your team faced an unexpected blocker right before a project demo or submission. How did you reprioritize and still deliver?",
                        "S: Explain the blocker (environment issue, scope creep, integration bug).\nT: State what had to work for the demo.\nA: Detail how you triaged MVP vs. stretch tasks and communicated clearly.\nR: Highlight the successful demo and what process change you adopted afterward."
                ),
                makeQuestion(
                        RoleCategory.TEAM_PROJECT_STAR,
                        Difficulty.HARD,
                        "Turning Peer or TA Feedback into a Better Product",
                        "Give an example of critical feedback you received from a professor, TA, or peer on a project. How did you evaluate it and iterate on your implementation?",
                        "S: Describe the initial design and the exact feedback received.\nT: Clarify what needed improvement.\nA: Walk through concrete design/code changes and verification steps.\nR: Explain how the revision improved usability, architecture, or final score."
                )
        );

        questionRepository.saveAll(curated);
    }

    private void seedDemoPeerDataIfEmpty() {
        if (userRepository.count() > 0) {
            return;
        }

        User alex = new User();
        alex.setUsername("Alex Chen");
        alex.setEmail("alex.chen@preppulse.edu");
        alex.setPasswordHash(passwordEncoder.encode("Demo1234!"));
        alex.setTargetRole(RoleCategory.SOFTWARE_ENGINEERING);
        alex = userRepository.save(alex);

        User maya = new User();
        maya.setUsername("Maya Lin");
        maya.setEmail("maya.lin@preppulse.edu");
        maya.setPasswordHash(passwordEncoder.encode("Demo1234!"));
        maya.setTargetRole(RoleCategory.FRONTEND_MOBILE);
        maya = userRepository.save(maya);

        List<Question> allQuestions = questionRepository.findAll();
        if (allQuestions.size() < 13) {
            return;
        }

        // Generate clean playable sample WAV clips so Peer Hub audio players work immediately on first launch
        String audio1 = audioStorageService.storeBytes(generateStudioChimeWav(3.2, 440.0), ".wav");
        String audio2 = audioStorageService.storeBytes(generateStudioChimeWav(3.0, 523.25), ".wav");
        String audio3 = audioStorageService.storeBytes(generateStudioChimeWav(3.4, 392.0), ".wav");

        PracticeSession s1 = new PracticeSession();
        s1.setUser(alex);
        s1.setQuestion(allQuestions.get(0));
        s1.setAudioPath(audio1);
        s1.setDurationSec(94);
        s1.setStarNotes(
                "S: Spring Boot API threw intermittent 500s during peak lab testing.\n"
                        + "T: Isolate race condition before our final demo.\n"
                        + "A: Added structured request logging, reproduced with concurrent JUnit tests, fixed transaction boundary.\n"
                        + "R: Error rate dropped to 0% across 500 concurrent requests."
        );
        s1.setSelfStar(4);
        s1.setSelfClarity(4);
        s1.setSelfTech(5);
        s1.setSelfRelevance(4);
        s1.setSelfReflection("Good technical explanation of the transaction fix, but I rushed the Result numbers at the end.");
        s1.setPublic(true);
        s1 = sessionRepository.save(s1);

        PracticeSession s2 = new PracticeSession();
        s2.setUser(maya);
        s2.setQuestion(allQuestions.get(4));
        s2.setAudioPath(audio2);
        s2.setDurationSec(82);
        s2.setStarNotes(
                "S: Built a 6-screen Expo mobile app for CS385FZ with audio recording.\n"
                        + "T: Keep navigation clear and responsive on both Android and iOS.\n"
                        + "A: Used Expo Router tabs + stack routes, SecureStore for JWT, and reusable rubric sliders.\n"
                        + "R: Teammates completed a full record-and-review flow in under 45 seconds without guidance."
        );
        s2.setSelfStar(5);
        s2.setSelfClarity(4);
        s2.setSelfTech(4);
        s2.setSelfRelevance(5);
        s2.setSelfReflection("Clear pacing overall; could mention accessibility touch targets and error states more explicitly.");
        s2.setPublic(true);
        s2 = sessionRepository.save(s2);

        PracticeSession s3 = new PracticeSession();
        s3.setUser(alex);
        s3.setQuestion(allQuestions.get(12));
        s3.setAudioPath(audio3);
        s3.setDurationSec(108);
        s3.setStarNotes(
                "S: Two-person CS385FZ mobile app project with tight semester milestones.\n"
                        + "T: Own the full Spring Boot + MySQL backend and unblock frontend early.\n"
                        + "A: Published Swagger OpenAPI contract on Day 1, seeded mock questions, wrote MockMvc integration tests.\n"
                        + "R: Zero integration blockers when connecting all 6 Expo screens."
        );
        s3.setSelfStar(4);
        s3.setSelfClarity(4);
        s3.setSelfTech(4);
        s3.setSelfRelevance(5);
        s3.setSelfReflection("Strong story about API-first collaboration; want to tighten the Situation intro by 15 seconds.");
        s3.setPublic(true);
        s3 = sessionRepository.save(s3);

        PeerFeedback fb = new PeerFeedback();
        fb.setSession(s1);
        fb.setReviewer(maya);
        fb.setStarScore(4);
        fb.setClarityScore(5);
        fb.setTechScore(5);
        fb.setRelevanceScore(4);
        fb.setComment("Super clear explanation of how you reproduced the concurrency bug! Try stating the 0% error-rate metric in your opening summary too.");
        feedbackRepository.save(fb);
    }

    private Question makeQuestion(RoleCategory role, Difficulty difficulty, String title, String prompt, String starHints) {
        Question q = new Question();
        q.setRoleCategory(role);
        q.setDifficulty(difficulty);
        q.setTitle(title);
        q.setPrompt(prompt);
        q.setStarHints(starHints);
        q.setCustom(false);
        return q;
    }

    /**
     * Generates a small, valid 16-bit mono PCM WAV audio clip (gentle studio chime)
     * so seeded peer recordings are immediately playable on mobile and web.
     */
    private byte[] generateStudioChimeWav(double durationSec, double baseFreq) {
        int sampleRate = 16000;
        int numSamples = (int) (sampleRate * durationSec);
        int dataSize = numSamples * 2;

        ByteArrayOutputStream out = new ByteArrayOutputStream(44 + dataSize);
        ByteBuffer header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        header.put(new byte[]{'R', 'I', 'F', 'F'});
        header.putInt(36 + dataSize);
        header.put(new byte[]{'W', 'A', 'V', 'E'});
        header.put(new byte[]{'f', 'm', 't', ' '});
        header.putInt(16);
        header.putShort((short) 1); // PCM
        header.putShort((short) 1); // Mono
        header.putInt(sampleRate);
        header.putInt(sampleRate * 2);
        header.putShort((short) 2);
        header.putShort((short) 16);
        header.put(new byte[]{'d', 'a', 't', 'a'});
        header.putInt(dataSize);
        out.writeBytes(header.array());

        ByteBuffer pcm = ByteBuffer.allocate(dataSize).order(ByteOrder.LITTLE_ENDIAN);
        for (int i = 0; i < numSamples; i++) {
            double t = (double) i / sampleRate;
            double env = Math.sin(Math.PI * Math.min(1.0, t / 0.12)) * Math.exp(-t * 0.9);
            double wave = 0.55 * Math.sin(2.0 * Math.PI * baseFreq * t)
                    + 0.25 * Math.sin(2.0 * Math.PI * (baseFreq * 1.25) * t)
                    + 0.15 * Math.sin(2.0 * Math.PI * (baseFreq * 1.5) * t);
            short sample = (short) Math.max(-32767, Math.min(32767, wave * env * 9000));
            pcm.putShort(sample);
        }
        out.writeBytes(pcm.array());
        return out.toByteArray();
    }
}
