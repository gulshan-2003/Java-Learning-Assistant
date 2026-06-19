package com.springmentor.service;

import com.springmentor.dto.QuizSubmissionRequest;
import com.springmentor.dto.QuizSubmissionResponse;
import com.springmentor.entity.QuizQuestion;
import com.springmentor.entity.QuizSubmission;
import com.springmentor.entity.RoadmapTopic;
import com.springmentor.entity.User;
import com.springmentor.exception.ResourceNotFoundException;
import com.springmentor.repository.QuizQuestionRepository;
import com.springmentor.repository.QuizSubmissionRepository;
import com.springmentor.repository.RoadmapTopicRepository;
import com.springmentor.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class QuizService {

    @Autowired
    private QuizQuestionRepository quizQuestionRepository;

    @Autowired
    private QuizSubmissionRepository quizSubmissionRepository;

    @Autowired
    private RoadmapTopicRepository roadmapTopicRepository;

    @Autowired
    private UserRepository userRepository;

    public List<QuizQuestion> getQuestionsForTopic(Long topicId) {
        return quizQuestionRepository.findByTopicId(topicId);
    }

    @Transactional
    public QuizSubmissionResponse submitQuiz(Long userId, Long topicId, QuizSubmissionRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        RoadmapTopic topic = roadmapTopicRepository.findById(topicId)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        List<QuizQuestion> questions = quizQuestionRepository.findByTopicId(topicId);
        if (questions.isEmpty()) {
            throw new ResourceNotFoundException("No quiz questions found for this topic");
        }

        Map<Long, String> userAnswers = request.getAnswers();
        int score = 0;
        List<QuizSubmissionResponse.QuestionResult> results = new ArrayList<>();

        for (QuizQuestion question : questions) {
            String chosenOption = userAnswers.get(question.getId());
            boolean isCorrect = chosenOption != null && chosenOption.trim().equalsIgnoreCase(question.getCorrectOption().trim());

            if (isCorrect) {
                score++;
            }

            results.add(QuizSubmissionResponse.QuestionResult.builder()
                    .questionId(question.getId())
                    .questionText(question.getQuestionText())
                    .correctOption(question.getCorrectOption())
                    .chosenOption(chosenOption)
                    .isCorrect(isCorrect)
                    .explanation(question.getExplanation())
                    .build());
        }

        int maxScore = questions.size();
        double percentage = ((double) score / maxScore) * 100.0;
        boolean passed = percentage >= 70.0; // 70% passing threshold

        // Save submission
        QuizSubmission submission = QuizSubmission.builder()
                .user(user)
                .topic(topic)
                .score(score)
                .maxScore(maxScore)
                .build();
        quizSubmissionRepository.save(submission);

        return QuizSubmissionResponse.builder()
                .score(score)
                .maxScore(maxScore)
                .percentage(percentage)
                .passed(passed)
                .questionResults(results)
                .build();
    }
}
