package com.springmentor.dto;

import lombok.*;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HibernatePracticeResponse {
    private Boolean success;
    private List<String> columns;
    private List<Map<String, Object>> rows;
    private String error;
    private Long executionTimeMs;
}
