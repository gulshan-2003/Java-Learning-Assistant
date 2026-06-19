package com.springmentor.repository;

import com.springmentor.entity.UserProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserProgressRepository extends JpaRepository<UserProgress, Long> {
    Optional<UserProgress> findByUserIdAndTopicId(Long userId, Long topicId);
    List<UserProgress> findByUserId(Long userId);
    
    @Query("SELECT up FROM UserProgress up JOIN FETCH up.topic t WHERE up.user.id = :userId AND t.syllabusType = :syllabusType")
    List<UserProgress> findByUserIdAndTopicSyllabusType(@Param("userId") Long userId, @Param("syllabusType") String syllabusType);

    @Query("SELECT COUNT(up) FROM UserProgress up JOIN up.topic t WHERE up.user.id = :userId AND t.syllabusType = :syllabusType AND up.status = 'COMPLETED'")
    long countCompletedByUserIdAndSyllabusType(@Param("userId") Long userId, @Param("syllabusType") String syllabusType);
}
