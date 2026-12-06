package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.TamTruTamVang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TamTruTamVangRepository extends JpaRepository<TamTruTamVang, Long> {

    @Query("""
        SELECT t FROM TamTruTamVang t
        JOIN FETCH t.nhanKhau nk
        WHERE (:loaiKhaiBao IS NULL OR :loaiKhaiBao = '' OR t.loaiKhaiBao = :loaiKhaiBao)
          AND (:trangThai IS NULL OR :trangThai = '' OR t.trangThai = :trangThai)
          AND (:keyword IS NULL OR :keyword = ''
               OR LOWER(nk.hoTen) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(nk.soCCCD) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY t.ngayBatDau DESC, t.maKhaiBao DESC
    """)
    List<TamTruTamVang> searchTamTruTamVang(@Param("loaiKhaiBao") String loaiKhaiBao,
                                            @Param("trangThai") String trangThai,
                                            @Param("keyword") String keyword);
}