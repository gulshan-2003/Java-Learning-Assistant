package com.springmentor.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "roadmap_topics")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoadmapTopic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    // "JAVA" or "SPRING_BOOT"
    @Column(name = "syllabus_type", nullable = false)
    private String syllabusType;

    // Level number (e.g. 1-15 for Java, 1-20 for Spring Boot)
    @Column(nullable = false)
    private Integer level;

    // Sorting order within the level
    @Column(nullable = false)
    private Integer sequence;

    // Main lesson theory / concept details
    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String explanation;

    // Real-world analogy / context
    @Lob
    @Column(name = "real_world_example", columnDefinition = "LONGTEXT")
    private String realWorldExample;

    // Mermaid syntax for flowchart visual rendering
    @Lob
    @Column(name = "flow_diagram", columnDefinition = "LONGTEXT")
    private String flowDiagram;

    // Copyable, fully compilable code block
    @Lob
    @Column(name = "code_example", columnDefinition = "LONGTEXT")
    private String codeExample;

    // Interview Questions stored as JSON String
    @Lob
    @Column(name = "interview_questions", columnDefinition = "LONGTEXT")
    private String interviewQuestions;

    // Exercises stored as JSON String
    @Lob
    @Column(name = "practice_exercises", columnDefinition = "LONGTEXT")
    private String practiceExercises;

    // Assignments stored as JSON String
    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String assignments;

    // Mini Projects (primarily for Spring Boot phases)
    @Lob
    @Column(name = "mini_project", columnDefinition = "LONGTEXT")
    private String miniProject;
}
