package com.springmentor.controller;

import com.springmentor.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoadmapTopicRepository roadmapTopicRepository;

    @Autowired
    private NoteRepository noteRepository;

    @Autowired
    private QuizSubmissionRepository quizSubmissionRepository;

    @Autowired
    private CertificateRepository certificateRepository;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getSystemStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalTopics", roadmapTopicRepository.count());
        stats.put("totalNotes", noteRepository.count());
        stats.put("totalSubmissions", quizSubmissionRepository.count());
        stats.put("totalCertificates", certificateRepository.count());
        
        // Expose a summary of users for admin list
        stats.put("usersList", userRepository.findAll().stream().map(u -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("username", u.getUsername());
            map.put("email", u.getEmail());
            map.put("role", u.getRole().name());
            map.put("createdAt", u.getCreatedAt().toString());
            return map;
        }).toList());

        return ResponseEntity.ok(stats);
    }
}
