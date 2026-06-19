package com.springmentor.controller;

import com.springmentor.entity.Note;
import com.springmentor.entity.RoadmapTopic;
import com.springmentor.entity.User;
import com.springmentor.exception.ResourceNotFoundException;
import com.springmentor.repository.NoteRepository;
import com.springmentor.repository.RoadmapTopicRepository;
import com.springmentor.repository.UserRepository;
import com.springmentor.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/notes")
public class NotesController {

    @Autowired
    private NoteRepository noteRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoadmapTopicRepository roadmapTopicRepository;

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return principal.getId();
    }

    @GetMapping("/topic/{topicId}")
    public ResponseEntity<Map<String, Object>> getNote(@PathVariable Long topicId) {
        Optional<Note> note = noteRepository.findByUserIdAndTopicId(getCurrentUserId(), topicId);
        Map<String, Object> response = new HashMap<>();
        if (note.isPresent()) {
            response.put("found", true);
            response.put("title", note.get().getTitle());
            response.put("contentMarkdown", note.get().getContentMarkdown());
        } else {
            response.put("found", false);
            response.put("contentMarkdown", "");
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/topic/{topicId}")
    public ResponseEntity<Map<String, Object>> saveNote(
            @PathVariable Long topicId,
            @RequestBody Map<String, String> payload) {
        
        String content = payload.getOrDefault("contentMarkdown", "");
        String title = payload.getOrDefault("title", "My Notes");

        User user = userRepository.findById(getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        RoadmapTopic topic = roadmapTopicRepository.findById(topicId)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        Note note = noteRepository.findByUserIdAndTopicId(user.getId(), topicId)
                .orElse(null);

        if (note == null) {
            note = Note.builder()
                    .user(user)
                    .topic(topic)
                    .title(title)
                    .contentMarkdown(content)
                    .build();
        } else {
            note.setTitle(title);
            note.setContentMarkdown(content);
            note.setUpdatedAt(LocalDateTime.now());
        }

        noteRepository.save(note);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        return ResponseEntity.ok(response);
    }
}
