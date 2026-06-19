package com.springmentor.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HibernatePracticeRequest {

    @NotBlank(message = "JPQL Query cannot be empty")
    private String jpqlQuery;
}
