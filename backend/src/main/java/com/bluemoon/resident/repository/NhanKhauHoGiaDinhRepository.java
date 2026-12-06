package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinhId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NhanKhauHoGiaDinhRepository extends JpaRepository<NhanKhauHoGiaDinh, NhanKhauHoGiaDinhId> {

    List<NhanKhauHoGiaDinh> findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(String maHGD);

    Optional<NhanKhauHoGiaDinh> findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(String maHGD);

    Optional<NhanKhauHoGiaDinh> findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(String maCuDan);
}