package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.ChiTietThanhToanId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ChiTietThanhToanRepository extends JpaRepository<ChiTietThanhToan, ChiTietThanhToanId> {
    List<ChiTietThanhToan> findById_MaTT(String maTT);
    List<ChiTietThanhToan> findById_MaTTIn(Collection<String> maTTs);
}