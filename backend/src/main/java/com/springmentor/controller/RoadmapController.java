package com.springmentor.controller;

import com.springmentor.dto.ProgressUpdateRequest;
import com.springmentor.entity.Certificate;
import com.springmentor.entity.RoadmapTopic;
import com.springmentor.entity.UserProgress;
import com.springmentor.security.UserPrincipal;
import com.springmentor.service.RoadmapService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/roadmap")
public class RoadmapController {

    @Autowired
    private RoadmapService roadmapService;

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return principal.getId();
    }

    @GetMapping("/{syllabusType}")
    public ResponseEntity<List<RoadmapTopic>> getRoadmap(@PathVariable String syllabusType) {
        List<RoadmapTopic> topics = roadmapService.getRoadmap(syllabusType);
        return ResponseEntity.ok(topics);
    }

    @GetMapping("/topic/{topicId}")
    public ResponseEntity<RoadmapTopic> getTopic(@PathVariable Long topicId) {
        RoadmapTopic topic = roadmapService.getTopic(topicId);
        return ResponseEntity.ok(topic);
    }

    @GetMapping("/progress/{syllabusType}")
    public ResponseEntity<Map<Long, String>> getProgress(@PathVariable String syllabusType) {
        Map<Long, String> progressMap = roadmapService.getProgressMap(getCurrentUserId(), syllabusType);
        return ResponseEntity.ok(progressMap);
    }

    @PostMapping("/progress/{topicId}")
    public ResponseEntity<Map<String, Object>> updateProgress(
            @PathVariable Long topicId,
            @Valid @RequestBody ProgressUpdateRequest request) {
        
        UserProgress progress = roadmapService.updateProgress(getCurrentUserId(), topicId, request.getStatus());
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("topicId", topicId);
        response.put("status", progress.getStatus());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/certificate/{syllabusType}")
    public ResponseEntity<Map<String, Object>> getCertificate(@PathVariable String syllabusType) {
        Optional<Certificate> certificate = roadmapService.getCertificate(getCurrentUserId(), syllabusType);
        Map<String, Object> response = new HashMap<>();
        if (certificate.isPresent()) {
            response.put("eligible", true);
            response.put("certificateCode", certificate.get().getCertificateCode());
            response.put("issuedAt", certificate.get().getIssuedAt().toString());
        } else {
            response.put("eligible", false);
            response.put("message", "You have not completed this learning path yet.");
        }
        return ResponseEntity.ok(response);
    }
}
