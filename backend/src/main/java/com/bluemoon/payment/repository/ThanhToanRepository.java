package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.ThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, String> {
    long countByMaTTStartingWith(String prefix);
    List<ThanhToan> findByMaHGDAndTrangThaiOrderByNgayNopDescMaTTDesc(String maHGD, String trangThai);
}