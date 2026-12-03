package com.bluemoon.account.repository;

import com.bluemoon.account.entity.ThanhVienBQT;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ThanhVienBQTRepository extends JpaRepository<ThanhVienBQT, String> {

    Optional<ThanhVienBQT> findByTenDangNhap(String tenDangNhap);

    boolean existsByTenDangNhap(String tenDangNhap);

    Optional<ThanhVienBQT> findTopByOrderByMaTVDesc();
}