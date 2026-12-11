package com.bluemoon.account.repository;

import com.bluemoon.account.entity.TaiKhoanCuDan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TaiKhoanCuDanRepository extends JpaRepository<TaiKhoanCuDan, String> {
    Optional<TaiKhoanCuDan> findByTenDangNhap(String tenDangNhap);
    boolean existsByTenDangNhap(String tenDangNhap);
    Optional<TaiKhoanCuDan> findByMaHGD(String maHGD);
    boolean existsByMaHGD(String maHGD);
    Optional<TaiKhoanCuDan> findTopByOrderByMaTKCuDanDesc();
}
