package com.springmentor.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompileRequest {

    @NotBlank(message = "Code cannot be empty")
    private String code;

    // e.g. "Main"
    private String className;
}
