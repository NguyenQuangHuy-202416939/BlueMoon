package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinhId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NhanKhauHoGiaDinhRepository extends JpaRepository<NhanKhauHoGiaDinh, NhanKhauHoGiaDinhId> {

    List<NhanKhauHoGiaDinh> findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(String maHGD);

    Optional<NhanKhauHoGiaDinh> findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(String maHGD);

    Optional<NhanKhauHoGiaDinh> findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(String maCuDan);

    /**
     * Gom chủ hộ hiện tại (kèm NhanKhau) của nhiều hộ trong một truy vấn để tránh N+1.
     */
    @Query("SELECT n FROM NhanKhauHoGiaDinh n JOIN FETCH n.nhanKhau " +
           "WHERE n.hoGiaDinh.maHGD IN :maHGDs AND n.laChuHo = true AND n.ngayRoiHo IS NULL")
    List<NhanKhauHoGiaDinh> findChuHoByMaHGDs(@Param("maHGDs") List<String> maHGDs);
}