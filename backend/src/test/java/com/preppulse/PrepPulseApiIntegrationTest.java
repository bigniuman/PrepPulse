package com.preppulse;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PrepPulseApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullInterviewPracticeAndPeerFeedbackFlow() throws Exception {
        // 1. Health endpoint is public
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        // 2. Unauthenticated access to protected endpoints is rejected with 401
        mockMvc.perform(get("/api/questions"))
                .andExpect(status().isUnauthorized());

        // 3. Register Student A (with validation check first)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"a","email":"bad-email","password":"123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        MvcResult regA = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "Zhu Yucheng",
                                  "email": "zhuyucheng@test.edu",
                                  "password": "Password123!",
                                  "targetRole": "SOFTWARE_ENGINEERING"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.username").value("Zhu Yucheng"))
                .andReturn();
        String tokenA = objectMapper.readTree(regA.getResponse().getContentAsString()).get("token").asText();

        // Login works with BCrypt password verification
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"zhuyucheng@test.edu","password":"Password123!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        // 4. Register Student B (Peer Reviewer)
        MvcResult regB = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "Gu Jiahao",
                                  "email": "gujiahao@test.edu",
                                  "password": "Password123!",
                                  "targetRole": "FRONTEND_MOBILE"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String tokenB = objectMapper.readTree(regB.getResponse().getContentAsString()).get("token").asText();

        // 5. Question bank seeded & random draw works
        MvcResult qList = mockMvc.perform(get("/api/questions")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode questions = objectMapper.readTree(qList.getResponse().getContentAsString());
        assertThat(questions.size()).isGreaterThanOrEqualTo(16);

        mockMvc.perform(get("/api/questions/random")
                        .param("roleCategory", "TEAM_PROJECT_STAR")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roleCategory").value("TEAM_PROJECT_STAR"));

        // 6. Create a custom interview question
        MvcResult createdQ = mockMvc.perform(post("/api/questions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "roleCategory": "TEAM_PROJECT_STAR",
                                  "difficulty": "MEDIUM",
                                  "title": "Splitting Frontend & Backend in a 2-Person Team",
                                  "prompt": "How did you align API contracts between Expo and Spring Boot so both teammates worked in parallel?",
                                  "starHints": "S: 2-person CS385FZ team. T: Avoid integration bottlenecks. A: Defined OpenAPI contract early. R: Smooth parallel delivery."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.custom").value(true))
                .andReturn();
        long questionId = objectMapper.readTree(createdQ.getResponse().getContentAsString()).get("id").asLong();

        // 7. Create Practice Session with Multipart Audio Upload + STAR notes
        MockMultipartFile audioClip = new MockMultipartFile(
                "audio",
                "mock-answer.wav",
                "audio/wav",
                new byte[]{'R', 'I', 'F', 'F', 36, 0, 0, 0, 'W', 'A', 'V', 'E', 1, 2, 3, 4}
        );

        MvcResult createdSession = mockMvc.perform(multipart("/api/sessions")
                        .file(audioClip)
                        .param("questionId", String.valueOf(questionId))
                        .param("durationSec", "75")
                        .param("starNotes", "S: CS385FZ lab project. T: Deliver clean APIs. A: Shared DTOs and Swagger. R: Zero blockers.")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.audioUrl").isNotEmpty())
                .andExpect(jsonPath("$.durationSec").value(75))
                .andReturn();

        JsonNode sessionJson = objectMapper.readTree(createdSession.getResponse().getContentAsString());
        long sessionId = sessionJson.get("id").asLong();
        String audioUrl = sessionJson.get("audioUrl").asText();

        // 8. Stream back uploaded audio
        mockMvc.perform(get(audioUrl))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "audio/wav"));

        // 9. Private session is blocked for Student B before publishing
        mockMvc.perform(get("/api/sessions/" + sessionId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden());

        // 10. Submit invalid self-evaluation (score out of 1-5 range) -> 400
        mockMvc.perform(patch("/api/sessions/" + sessionId + "/self-eval")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "selfStar": 6,
                                  "selfClarity": 4,
                                  "selfTech": 5,
                                  "selfRelevance": 4,
                                  "selfReflection": "Testing bounds",
                                  "isPublic": true
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.selfStar").exists());

        // 11. Submit valid 4-dimension self-evaluation & toggle public for peer review
        mockMvc.perform(patch("/api/sessions/" + sessionId + "/self-eval")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "selfStar": 4,
                                  "selfClarity": 5,
                                  "selfTech": 5,
                                  "selfRelevance": 4,
                                  "selfReflection": "Strong technical structure; could quantify impact earlier.",
                                  "isPublic": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selfAverage").value(4.5))
                .andExpect(jsonPath("$.isPublic").value(true));

        // 12. Owner cannot submit peer feedback on their own session
        mockMvc.perform(post("/api/sessions/" + sessionId + "/feedback")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "starScore": 5,
                                  "clarityScore": 5,
                                  "techScore": 5,
                                  "relevanceScore": 5,
                                  "comment": "Trying to review myself should be rejected."
                                }
                                """))
                .andExpect(status().isBadRequest());

        // 13. Student B sees public session in Peer Hub & submits structured peer feedback
        mockMvc.perform(get("/api/sessions")
                        .param("scope", "public")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isPublic").value(true));

        mockMvc.perform(post("/api/sessions/" + sessionId + "/feedback")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "starScore": 5,
                                  "clarityScore": 4,
                                  "techScore": 5,
                                  "relevanceScore": 5,
                                  "comment": "Great clarity on API-first teamwork! Mentioning automated tests made the Result very convincing."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewerUsername").value("Gu Jiahao"))
                .andExpect(jsonPath("$.averageScore").value(4.75));

        // 14. Stats endpoint reflects Student A's practice and received peer review
        mockMvc.perform(get("/api/stats/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSessions").value(1))
                .andExpect(jsonPath("$.evaluatedSessions").value(1))
                .andExpect(jsonPath("$.publicSessions").value(1))
                .andExpect(jsonPath("$.peerFeedbackReceived").value(1))
                .andExpect(jsonPath("$.overallSelfAverage").value(4.5))
                .andExpect(jsonPath("$.overallPeerAverage").value(4.75));
    }
}
