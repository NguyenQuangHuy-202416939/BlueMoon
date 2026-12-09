package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.ThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, String> {
    long countByMaTTStartingWith(String prefix);
}