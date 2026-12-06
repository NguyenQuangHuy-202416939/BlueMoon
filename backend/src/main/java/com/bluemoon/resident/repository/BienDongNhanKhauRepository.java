package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.BienDongNhanKhau;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BienDongNhanKhauRepository extends JpaRepository<BienDongNhanKhau, Long> {
    List<BienDongNhanKhau> findByNhanKhau_MaCuDanOrderByNgayBienDongDescMaBienDongDesc(String maCuDan);

    List<BienDongNhanKhau> findAllByOrderByNgayBienDongDescMaBienDongDesc();
}