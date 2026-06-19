package com.springmentor.dto;

import lombok.*;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuizSubmissionResponse {
    private Integer score;
    private Integer maxScore;
    private Double percentage;
    private Boolean passed;
    private List<QuestionResult> questionResults;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class QuestionResult {
        private Long questionId;
        private String questionText;
        private String correctOption;
        private String chosenOption;
        private Boolean isCorrect;
        private String explanation;
    }
}
