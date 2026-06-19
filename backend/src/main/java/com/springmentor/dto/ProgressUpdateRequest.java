package com.springmentor.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgressUpdateRequest {

    @NotBlank(message = "Status cannot be blank")
    private String status; // "NOT_STARTED", "IN_PROGRESS", "COMPLETED"
}
