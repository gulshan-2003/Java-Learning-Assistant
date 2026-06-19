package com.springmentor.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuizSubmissionRequest {

    @NotNull(message = "Answers map cannot be null")
    private Map<Long, String> answers; // Map of questionId -> chosenOption ("A", "B", "C", "D")
}
