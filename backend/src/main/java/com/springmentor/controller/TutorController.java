package com.springmentor.controller;

import com.springmentor.dto.ChatRequest;
import com.springmentor.dto.ChatResponse;
import com.springmentor.service.TutorService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tutor")
public class TutorController {

    @Autowired
    private TutorService tutorService;

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> askTutor(@Valid @RequestBody ChatRequest request) {
        String answer = tutorService.askTutor(request, "TUTOR");
        return ResponseEntity.ok(new ChatResponse(answer));
    }

    @PostMapping("/debug")
    public ResponseEntity<ChatResponse> debugError(@Valid @RequestBody ChatRequest request) {
        String answer = tutorService.askTutor(request, "DEBUG");
        return ResponseEntity.ok(new ChatResponse(answer));
    }

    @PostMapping("/generate")
    public ResponseEntity<ChatResponse> generateCode(@Valid @RequestBody ChatRequest request) {
        String answer = tutorService.askTutor(request, "GENERATE");
        return ResponseEntity.ok(new ChatResponse(answer));
    }

    @PostMapping("/project")
    public ResponseEntity<ChatResponse> generateProjectTemplate(@Valid @RequestBody ChatRequest request) {
        String answer = tutorService.askTutor(request, "PROJECT");
        return ResponseEntity.ok(new ChatResponse(answer));
    }

    @PostMapping("/interview")
    public ResponseEntity<ChatResponse> mockInterview(@Valid @RequestBody ChatRequest request) {
        String answer = tutorService.askTutor(request, "INTERVIEW");
        return ResponseEntity.ok(new ChatResponse(answer));
    }
}
