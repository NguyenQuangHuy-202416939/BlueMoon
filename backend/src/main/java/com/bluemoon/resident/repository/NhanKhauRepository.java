package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.NhanKhau;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NhanKhauRepository extends JpaRepository<NhanKhau, String> {

    boolean existsBySoCCCD(String soCCCD);

    Optional<NhanKhau> findBySoCCCD(String soCCCD);

    @Query("""
        SELECT DISTINCT nk FROM NhanKhau nk
        LEFT JOIN NhanKhauHoGiaDinh nkh ON nkh.nhanKhau = nk AND nkh.ngayRoiHo IS NULL
        LEFT JOIN HoGiaDinh h ON nkh.hoGiaDinh = h AND h.trangThai = 'DANG_O'
        LEFT JOIN CanHo c ON h.canHo = c
        WHERE (:keyword IS NULL OR :keyword = ''
               OR LOWER(nk.hoTen) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(nk.soCCCD) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(nk.soDienThoai) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.soCanHo) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:maCanHo IS NULL OR :maCanHo = '' OR c.maCanHo = :maCanHo)
          AND (:dangCuTru IS NULL
               OR (:dangCuTru = true AND nkh.id IS NOT NULL)
               OR (:dangCuTru = false AND nkh.id IS NULL))
        ORDER BY nk.maCuDan ASC
    """)
    List<NhanKhau> searchNhanKhau(@Param("keyword") String keyword,
                                  @Param("maCanHo") String maCanHo,
                                  @Param("dangCuTru") Boolean dangCuTru);
}