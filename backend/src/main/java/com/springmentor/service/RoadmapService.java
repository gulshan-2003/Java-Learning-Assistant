package com.springmentor.service;

import com.springmentor.entity.Certificate;
import com.springmentor.entity.RoadmapTopic;
import com.springmentor.entity.User;
import com.springmentor.entity.UserProgress;
import com.springmentor.exception.ResourceNotFoundException;
import com.springmentor.repository.CertificateRepository;
import com.springmentor.repository.RoadmapTopicRepository;
import com.springmentor.repository.UserProgressRepository;
import com.springmentor.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class RoadmapService {

    @Autowired
    private RoadmapTopicRepository roadmapTopicRepository;

    @Autowired
    private UserProgressRepository userProgressRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CertificateRepository certificateRepository;

    public List<RoadmapTopic> getRoadmap(String syllabusType) {
        return roadmapTopicRepository.findBySyllabusTypeOrderByLevelAscSequenceAsc(syllabusType.toUpperCase());
    }

    public RoadmapTopic getTopic(Long topicId) {
        return roadmapTopicRepository.findById(topicId)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found with id: " + topicId));
    }

    public Map<Long, String> getProgressMap(Long userId, String syllabusType) {
        List<UserProgress> progressList = userProgressRepository.findByUserIdAndTopicSyllabusType(userId, syllabusType.toUpperCase());
        Map<Long, String> progressMap = new HashMap<>();
        for (UserProgress progress : progressList) {
            progressMap.put(progress.getTopic().getId(), progress.getStatus());
        }
        return progressMap;
    }

    @Transactional
    public UserProgress updateProgress(Long userId, Long topicId, String status) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        RoadmapTopic topic = roadmapTopicRepository.findById(topicId)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        UserProgress progress = userProgressRepository.findByUserIdAndTopicId(userId, topicId)
                .orElse(null);

        if (progress == null) {
            progress = UserProgress.builder()
                    .user(user)
                    .topic(topic)
                    .status(status)
                    .build();
        } else {
            progress.setStatus(status);
            if ("COMPLETED".equalsIgnoreCase(status)) {
                progress.setCompletedAt(LocalDateTime.now());
            } else {
                progress.setCompletedAt(null);
            }
        }

        UserProgress savedProgress = userProgressRepository.save(progress);

        // Check for certificate generation
        checkAndGenerateCertificate(user, topic.getSyllabusType());

        return savedProgress;
    }

    private void checkAndGenerateCertificate(User user, String syllabusType) {
        // If certificate already exists, don't generate again
        Optional<Certificate> existing = certificateRepository.findByUserIdAndRoadmapType(user.getId(), syllabusType);
        if (existing.isPresent()) {
            return;
        }

        long totalTopics = roadmapTopicRepository.countBySyllabusType(syllabusType);
        long completedTopics = userProgressRepository.countCompletedByUserIdAndSyllabusType(user.getId(), syllabusType);

        if (totalTopics > 0 && totalTopics == completedTopics) {
            Certificate certificate = Certificate.builder()
                    .user(user)
                    .roadmapType(syllabusType)
                    .certificateCode(UUID.randomUUID().toString().replace("-", "").toUpperCase())
                    .build();
            certificateRepository.save(certificate);
        }
    }

    public Optional<Certificate> getCertificate(Long userId, String syllabusType) {
        return certificateRepository.findByUserIdAndRoadmapType(userId, syllabusType.toUpperCase());
    }
}
