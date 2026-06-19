package com.springmentor.controller;

import com.springmentor.dto.QuizSubmissionRequest;
import com.springmentor.dto.QuizSubmissionResponse;
import com.springmentor.entity.QuizQuestion;
import com.springmentor.security.UserPrincipal;
import com.springmentor.service.QuizService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/quiz")
public class QuizController {

    @Autowired
    private QuizService quizService;

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return principal.getId();
    }

    @GetMapping("/topic/{topicId}")
    public ResponseEntity<List<QuizQuestion>> getQuizQuestions(@PathVariable Long topicId) {
        List<QuizQuestion> questions = quizService.getQuestionsForTopic(topicId);
        return ResponseEntity.ok(questions);
    }

    @PostMapping("/submit/{topicId}")
    public ResponseEntity<QuizSubmissionResponse> submitQuiz(
            @PathVariable Long topicId,
            @Valid @RequestBody QuizSubmissionRequest request) {
        
        QuizSubmissionResponse response = quizService.submitQuiz(getCurrentUserId(), topicId, request);
        return ResponseEntity.ok(response);
    }
}
