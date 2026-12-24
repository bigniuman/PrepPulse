package com.preppulse.repository;

import com.preppulse.entity.Question;
import com.preppulse.entity.RoleCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("""
        SELECT q FROM Question q
        LEFT JOIN FETCH q.createdBy
        WHERE (:roleCategory IS NULL OR q.roleCategory = :roleCategory)
          AND (:search IS NULL OR LOWER(q.title) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(q.prompt) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY q.custom DESC, q.createdAt DESC, q.id ASC
        """)
    List<Question> findFiltered(
            @Param("roleCategory") RoleCategory roleCategory,
            @Param("search") String search
    );

    List<Question> findByRoleCategory(RoleCategory roleCategory);
}
