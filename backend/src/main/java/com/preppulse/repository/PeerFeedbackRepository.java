package com.preppulse.repository;

import com.preppulse.entity.PeerFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PeerFeedbackRepository extends JpaRepository<PeerFeedback, Long> {

    @Query("""
        SELECT f FROM PeerFeedback f
        JOIN FETCH f.reviewer
        WHERE f.session.id = :sessionId
        ORDER BY f.createdAt DESC
        """)
    List<PeerFeedback> findBySessionIdWithReviewer(@Param("sessionId") Long sessionId);

    long countBySessionId(Long sessionId);

    long countByReviewerId(Long reviewerId);

    long countBySessionUserId(Long ownerId);

    @Query("SELECT f FROM PeerFeedback f WHERE f.session.user.id = :ownerId")
    List<PeerFeedback> findAllReceivedByOwner(@Param("ownerId") Long ownerId);
}
