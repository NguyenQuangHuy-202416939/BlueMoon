package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.DotThu;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface DotThuRepository extends JpaRepository<DotThu, String> {
    List<DotThu> findByLoaiDotOrderByNgayBatDauDesc(String loaiDot);
    List<DotThu> findByLoaiDotOrderByNamDescThangDesc(String loaiDot);
    boolean existsByLoaiDotAndNamAndThang(String loaiDot, Integer nam, Integer thang);
        // Quỹ đang nhận góp: chưa khóa và đã đến ngày bắt đầu (không phụ thuộc cột TrangThai CHUA_MO/DANG_MO)
    List<DotThu> findByLoaiDotAndTrangThaiNotAndNgayBatDauLessThanEqualOrderByNgayBatDauDesc(
            String loaiDot, String trangThai, LocalDate homNay);
}