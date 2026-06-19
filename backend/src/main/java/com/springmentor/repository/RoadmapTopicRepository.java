package com.springmentor.repository;

import com.springmentor.entity.RoadmapTopic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface RoadmapTopicRepository extends JpaRepository<RoadmapTopic, Long> {
    List<RoadmapTopic> findBySyllabusTypeOrderByLevelAscSequenceAsc(String syllabusType);
    List<RoadmapTopic> findBySyllabusTypeAndLevelOrderBySequenceAsc(String syllabusType, Integer level);
    long countBySyllabusType(String syllabusType);
    Optional<RoadmapTopic> findByTitleAndSyllabusType(String title, String syllabusType);
}
