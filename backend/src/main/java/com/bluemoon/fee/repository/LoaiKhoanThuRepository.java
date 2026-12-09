package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.LoaiKhoanThu;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LoaiKhoanThuRepository extends JpaRepository<LoaiKhoanThu, String> {
    List<LoaiKhoanThu> findAllByOrderByMaLKTAsc();
    // Dùng ở bước 5: các khoản bắt buộc, hàng tháng, đang hoạt động
    List<LoaiKhoanThu> findByTrangThaiAndLoaiThuAndChuKyThu(String trangThai, String loaiThu, String chuKyThu);
    boolean existsByTenLKTIgnoreCase(String tenLKT);
}