package com.springmentor.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatRequest {

    @NotBlank(message = "Message prompt cannot be empty")
    private String prompt;

    // Optional topic identifier to add contextual prompts
    private Long topicId;

    // Optional chat histories (alternating user/model exchanges)
    private List<ChatMessage> history;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChatMessage {
        private String role; // "user" or "model"
        private String text;
    }
}
