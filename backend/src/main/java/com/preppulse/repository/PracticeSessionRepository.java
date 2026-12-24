package com.preppulse.repository;

import com.preppulse.entity.PracticeSession;
import com.preppulse.entity.RoleCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PracticeSessionRepository extends JpaRepository<PracticeSession, Long> {

    @Query("""
        SELECT s FROM PracticeSession s
        JOIN FETCH s.user
        JOIN FETCH s.question
        WHERE s.user.id = :userId
        ORDER BY s.createdAt DESC
        """)
    List<PracticeSession> findMineWithDetails(@Param("userId") Long userId);

    @Query("""
        SELECT s FROM PracticeSession s
        JOIN FETCH s.user
        JOIN FETCH s.question
        WHERE s.isPublic = true
          AND (:roleCategory IS NULL OR s.question.roleCategory = :roleCategory)
        ORDER BY s.createdAt DESC
        """)
    List<PracticeSession> findPublicWithDetails(@Param("roleCategory") RoleCategory roleCategory);

    @Query("""
        SELECT s FROM PracticeSession s
        JOIN FETCH s.user
        JOIN FETCH s.question
        WHERE s.id = :id
        """)
    Optional<PracticeSession> findByIdWithDetails(@Param("id") Long id);

    long countByUserId(Long userId);

    long countByUserIdAndIsPublicTrue(Long userId);
}
