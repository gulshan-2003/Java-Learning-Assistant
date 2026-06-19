package com.springmentor.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompileResponse {
    private Boolean success;
    private String output;
    private String compilationError;
    private Boolean isTimeout;
    private Integer exitCode;
}
