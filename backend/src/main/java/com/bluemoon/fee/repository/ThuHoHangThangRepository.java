package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.ThuHoHangThang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ThuHoHangThangRepository extends JpaRepository<ThuHoHangThang, Long> {

    @Query("""
        SELECT t FROM ThuHoHangThang t
        JOIN FETCH t.loaiKhoanThu
        WHERE t.dotThu.maDT = :maDT
        ORDER BY t.maHGD ASC, t.loaiKhoanThu.maLKT ASC
    """)
    List<ThuHoHangThang> findByDotThuMaDT(@Param("maDT") String maDT);

    Optional<ThuHoHangThang> findByDotThu_MaDTAndMaHGDAndLoaiKhoanThu_MaLKT(
            String maDT, String maHGD, String maLKT);

    @Modifying
    @Query("DELETE FROM ThuHoHangThang t WHERE t.dotThu.maDT = :maDT")
    void deleteByDotThu(@Param("maDT") String maDT);
}
