package com.springmentor.repository;

import com.springmentor.entity.QuizSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface QuizSubmissionRepository extends JpaRepository<QuizSubmission, Long> {
    List<QuizSubmission> findByUserId(Long userId);
    Optional<QuizSubmission> findTopByUserIdAndTopicIdOrderByCompletedAtDesc(Long userId, Long topicId);
}
