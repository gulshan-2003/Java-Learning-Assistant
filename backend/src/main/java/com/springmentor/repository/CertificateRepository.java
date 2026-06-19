package com.springmentor.repository;

import com.springmentor.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CertificateRepository extends JpaRepository<Certificate, Long> {
    Optional<Certificate> findByUserIdAndRoadmapType(Long userId, String roadmapType);
    Optional<Certificate> findByCertificateCode(String certificateCode);
}
