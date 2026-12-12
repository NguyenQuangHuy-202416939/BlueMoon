package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.ThongBaoThu;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface ThongBaoThuRepository extends JpaRepository<ThongBaoThu, String> {
    @Query("SELECT t.maHGD FROM ThongBaoThu t WHERE t.dotThu.maDT = :maDT")
    Set<String> findMaHGDByDotThu(@Param("maDT") String maDT);

    List<ThongBaoThu> findByDotThu_MaDT(String maDT);

    boolean existsByMaHGDAndDotThu_NamAndDotThu_Thang(String maHGD, Integer nam, Integer thang);

    @Query(value = """
    SELECT t.maTB AS maTB, d.maDT AS maDT, d.kyThu AS kyThu, d.nam AS nam, d.thang AS thang, t.maHGD AS maHGD,
           h.tenHo AS tenHo, c.maCanHo AS maCanHo, c.soCanHo AS soCanHo,
           t.ngayLap AS ngayLap, t.hanNop AS hanNop,
           t.tienPhatSinhKyNay AS tienPhatSinhKyNay, t.noCuTonDong AS noCuTonDong,
           t.tongSoTien AS tongSoTien, t.trangThai AS trangThai
    FROM ThongBaoThu t
    JOIN t.dotThu d
    JOIN HoGiaDinh h ON h.maHGD = t.maHGD
    JOIN h.canHo c
    WHERE (:maDT IS NULL OR d.maDT = :maDT)
      AND (:trangThai IS NULL OR t.trangThai = :trangThai)
      AND (:keyword IS NULL OR :keyword = ''
           OR LOWER(c.maCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(c.soCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(h.tenHo)   LIKE LOWER(CONCAT('%', :keyword, '%')))
    ORDER BY d.nam DESC, d.thang DESC, c.tang ASC, c.soCanHo ASC
    """,
    countQuery = """
    SELECT COUNT(t)
    FROM ThongBaoThu t
    JOIN t.dotThu d
    JOIN HoGiaDinh h ON h.maHGD = t.maHGD
    JOIN h.canHo c
    WHERE (:maDT IS NULL OR d.maDT = :maDT)
      AND (:trangThai IS NULL OR t.trangThai = :trangThai)
      AND (:keyword IS NULL OR :keyword = ''
           OR LOWER(c.maCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(c.soCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(h.tenHo)   LIKE LOWER(CONCAT('%', :keyword, '%')))
    """)
    Page<NoticeRow> searchNotices(@Param("maDT") String maDT,
                                @Param("trangThai") String trangThai,
                                @Param("keyword") String keyword,
                                Pageable pageable);

    @Query("""
        SELECT t.maTB AS maTB, d.maDT AS maDT, d.kyThu AS kyThu, d.nam AS nam, d.thang AS thang, t.maHGD AS maHGD,
            h.tenHo AS tenHo, c.maCanHo AS maCanHo, c.soCanHo AS soCanHo,
            t.ngayLap AS ngayLap, t.hanNop AS hanNop,
            t.tienPhatSinhKyNay AS tienPhatSinhKyNay, t.noCuTonDong AS noCuTonDong,
            t.tongSoTien AS tongSoTien, t.trangThai AS trangThai
        FROM ThongBaoThu t
        JOIN t.dotThu d
        JOIN HoGiaDinh h ON h.maHGD = t.maHGD
        JOIN h.canHo c
        WHERE t.maTB = :maTB
        """)
    Optional<NoticeRow> findRowByMaTB(@Param("maTB") String maTB);

    @Query("""
        SELECT t.maTB AS maTB, d.maDT AS maDT, d.kyThu AS kyThu, d.nam AS nam, d.thang AS thang, t.maHGD AS maHGD,
            h.tenHo AS tenHo, c.maCanHo AS maCanHo, c.soCanHo AS soCanHo,
            t.ngayLap AS ngayLap, t.hanNop AS hanNop,
            t.tienPhatSinhKyNay AS tienPhatSinhKyNay, t.noCuTonDong AS noCuTonDong,
            t.tongSoTien AS tongSoTien, t.trangThai AS trangThai
        FROM ThongBaoThu t
        JOIN t.dotThu d
        JOIN HoGiaDinh h ON h.maHGD = t.maHGD
        JOIN h.canHo c
        WHERE t.maHGD = :maHGD
        ORDER BY d.nam DESC, d.thang DESC, t.ngayLap DESC, t.maTB DESC
        """)
    List<NoticeRow> findRowsByMaHGD(@Param("maHGD") String maHGD);

    @Modifying
    @Query("DELETE FROM ThongBaoThu tb WHERE tb.dotThu.maDT = :maDT")
    void deleteByDotThu(@Param("maDT") String maDT);
}