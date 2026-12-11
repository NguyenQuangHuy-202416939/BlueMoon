package com.bluemoon.vehicle.repository;

import com.bluemoon.vehicle.entity.PhuongTien;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PhuongTienRepository extends JpaRepository<PhuongTien, String> {

    List<PhuongTien> findByTrangThai(String trangThai);

    List<PhuongTien> findByMaHGDOrderByNgayBatDauGuiDescMaPhuongTienDesc(String maHGD);

    List<PhuongTien> findByMaHGDAndTrangThai(String maHGD, String trangThai);

    List<PhuongTien> findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc(
            String maHGD, String loaiXe, String trangThai);
}
