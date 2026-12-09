package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.ChiTietThanhToanId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChiTietThanhToanRepository extends JpaRepository<ChiTietThanhToan, ChiTietThanhToanId> {
        java.util.List<ChiTietThanhToan> findById_MaTT(String maTT);
}