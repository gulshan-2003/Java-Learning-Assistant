package com.springmentor.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_certificates", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "roadmap_type"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Certificate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "roadmap_type", nullable = false)
    private String roadmapType; // "JAVA" or "SPRING_BOOT"

    @Column(name = "certificate_code", nullable = false, unique = true)
    private String certificateCode; // UUID string

    @Column(name = "issued_at")
    private LocalDateTime issuedAt;

    @PrePersist
    protected void onCreate() {
        issuedAt = LocalDateTime.now();
    }
}
