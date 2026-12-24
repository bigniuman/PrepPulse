package com.preppulse.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "practice_sessions")
public class PracticeSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "audio_path", length = 255)
    private String audioPath;

    @Column(name = "duration_sec", nullable = false)
    private Integer durationSec = 0;

    @Column(name = "star_notes", columnDefinition = "TEXT")
    private String starNotes;

    @Column(name = "self_star")
    private Integer selfStar;

    @Column(name = "self_clarity")
    private Integer selfClarity;

    @Column(name = "self_tech")
    private Integer selfTech;

    @Column(name = "self_relevance")
    private Integer selfRelevance;

    @Column(name = "self_reflection", columnDefinition = "TEXT")
    private String selfReflection;

    @Column(name = "is_public", nullable = false)
    private boolean isPublic = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (durationSec == null) {
            durationSec = 0;
        }
    }

    public boolean hasSelfEvaluation() {
        return selfStar != null && selfClarity != null && selfTech != null && selfRelevance != null;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Question getQuestion() {
        return question;
    }

    public void setQuestion(Question question) {
        this.question = question;
    }

    public String getAudioPath() {
        return audioPath;
    }

    public void setAudioPath(String audioPath) {
        this.audioPath = audioPath;
    }

    public Integer getDurationSec() {
        return durationSec;
    }

    public void setDurationSec(Integer durationSec) {
        this.durationSec = durationSec;
    }

    public String getStarNotes() {
        return starNotes;
    }

    public void setStarNotes(String starNotes) {
        this.starNotes = starNotes;
    }

    public Integer getSelfStar() {
        return selfStar;
    }

    public void setSelfStar(Integer selfStar) {
        this.selfStar = selfStar;
    }

    public Integer getSelfClarity() {
        return selfClarity;
    }

    public void setSelfClarity(Integer selfClarity) {
        this.selfClarity = selfClarity;
    }

    public Integer getSelfTech() {
        return selfTech;
    }

    public void setSelfTech(Integer selfTech) {
        this.selfTech = selfTech;
    }

    public Integer getSelfRelevance() {
        return selfRelevance;
    }

    public void setSelfRelevance(Integer selfRelevance) {
        this.selfRelevance = selfRelevance;
    }

    public String getSelfReflection() {
        return selfReflection;
    }

    public void setSelfReflection(String selfReflection) {
        this.selfReflection = selfReflection;
    }

    public boolean isPublic() {
        return isPublic;
    }

    public void setPublic(boolean isPublic) {
        this.isPublic = isPublic;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
