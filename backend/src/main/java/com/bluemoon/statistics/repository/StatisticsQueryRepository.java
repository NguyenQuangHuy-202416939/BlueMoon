package com.bluemoon.statistics.repository;

import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.resident.entity.HoGiaDinh;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

/**
 * Truy vấn tổng hợp chỉ đọc cho module Thống kê (#16, #17).
 * Tách riêng khỏi repository các module khác để tránh xung đột khi phát triển song song.
 */
public interface StatisticsQueryRepository extends Repository<KhoanPhaiThu, Long> {

    interface FeeReceivableRow {
        String getMaLKT();
        BigDecimal getTongPhaiThu();
        BigDecimal getTongConNo();
    }

    interface FeeCollectedRow {
        String getMaLKT();
        BigDecimal getTongDaThu();
    }

    interface CampaignCollectedRow {
        String getMaDT();
        long getSoLuotDongGop();
        long getSoHoThamGia();
        BigDecimal getTongThu();
    }

    interface PeriodReceivableRow {
        String getMaDT();
        long getSoHoPhatHanh();
        BigDecimal getTongPhaiThu();
        BigDecimal getTongDaThu();
        BigDecimal getTongConNo();
    }

    interface HouseholdPeriodDebtRow {
        String getMaHGD();
        String getMaDT();
        String getKyThu();
        Integer getNam();
        Integer getThang();
        LocalDate getHanNop();
        long getSoKhoanConNo();
        BigDecimal getConNo();
    }

    interface CampaignDonationRow {
        Long getMaDG();
        String getMaDT();
        String getMaHGD();
        BigDecimal getSoTien();
        String getMaTT();
        LocalDateTime getNgayNop();
        String getHinhThucTT();
        String getGhiChu();
    }

    interface ReceivableLineRow {
        Long getMaKPT();
        String getMaHGD();
        String getMaDT();
        String getKyThu();
        Integer getNam();
        Integer getThang();
        LocalDate getHanNop();
        String getMaLKT();
        BigDecimal getThanhTien();
        BigDecimal getDaThanhToan();
    }

    interface PaidByKptRow {
        Long getMaKPT();
        BigDecimal getTongDaTra();
    }

    @Query("""
        SELECT l.maLKT AS maLKT,
               COALESCE(SUM(k.thanhTien), 0) AS tongPhaiThu,
               COALESCE(SUM(k.thanhTien - k.daThanhToan), 0) AS tongConNo
        FROM KhoanPhaiThu k
        JOIN k.loaiKhoanThu l
        WHERE l.loaiThu = 'BAT_BUOC'
        GROUP BY l.maLKT
    """)
    List<FeeReceivableRow> sumPhaiThuVaNoTheoKhoan();

    @Query("""
        SELECT l.maLKT AS maLKT,
               COALESCE(SUM(ct.soTienTra), 0) AS tongDaThu
        FROM ChiTietThanhToan ct, ThanhToan tt, KhoanPhaiThu k
        JOIN k.loaiKhoanThu l
        WHERE ct.id.maTT = tt.maTT
          AND ct.id.maKPT = k.maKPT
          AND l.loaiThu = 'BAT_BUOC'
          AND tt.trangThai = 'HIEU_LUC'
          AND tt.ngayNop >= :tuLuc
          AND tt.ngayNop < :denLuc
        GROUP BY l.maLKT
    """)
    List<FeeCollectedRow> sumDaThuPhiTheoKhoan(@Param("tuLuc") LocalDateTime tuLuc,
                                               @Param("denLuc") LocalDateTime denLuc);

    @Query("""
        SELECT g.maDT AS maDT,
               COUNT(g.maDG) AS soLuotDongGop,
               COUNT(DISTINCT g.maHGD) AS soHoThamGia,
               COALESCE(SUM(g.soTien), 0) AS tongThu
        FROM DongGop g, ThanhToan tt
        WHERE g.maTT = tt.maTT
          AND tt.trangThai = 'HIEU_LUC'
          AND tt.ngayNop >= :tuLuc
          AND tt.ngayNop < :denLuc
        GROUP BY g.maDT
    """)
    List<CampaignCollectedRow> sumDongGopTheoDot(@Param("tuLuc") LocalDateTime tuLuc,
                                                 @Param("denLuc") LocalDateTime denLuc);

    @Query("""
        SELECT d.maDT AS maDT,
               COUNT(DISTINCT tb.maHGD) AS soHoPhatHanh,
               COALESCE(SUM(k.thanhTien), 0) AS tongPhaiThu,
               COALESCE(SUM(k.daThanhToan), 0) AS tongDaThu,
               COALESCE(SUM(k.thanhTien - k.daThanhToan), 0) AS tongConNo
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE d.loaiDot = 'THU_PHI_THANG'
          AND l.loaiThu = 'BAT_BUOC'
        GROUP BY d.maDT
    """)
    List<PeriodReceivableRow> sumTheoKyThuPhi();

    @Query("""
        SELECT tb.maHGD AS maHGD,
               d.maDT AS maDT,
               d.kyThu AS kyThu,
               d.nam AS nam,
               d.thang AS thang,
               tb.hanNop AS hanNop,
               COUNT(k.maKPT) AS soKhoanConNo,
               COALESCE(SUM(k.thanhTien - k.daThanhToan), 0) AS conNo
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE l.loaiThu = 'BAT_BUOC'
          AND k.thanhTien > k.daThanhToan
          AND (:maDT IS NULL OR d.maDT = :maDT)
        GROUP BY tb.maHGD, d.maDT, d.kyThu, d.nam, d.thang, tb.hanNop
        HAVING SUM(k.thanhTien - k.daThanhToan) > 0
        ORDER BY d.nam ASC, d.thang ASC, d.maDT ASC
    """)
    List<HouseholdPeriodDebtRow> findNoTheoHoVaKy(@Param("maDT") String maDT);

    @Query("""
        SELECT COUNT(tt)
        FROM ThanhToan tt
        WHERE tt.trangThai = 'HIEU_LUC'
          AND tt.ngayNop >= :tuLuc
          AND tt.ngayNop < :denLuc
    """)
    long countPhieuThu(@Param("tuLuc") LocalDateTime tuLuc,
                       @Param("denLuc") LocalDateTime denLuc);

    @Query("""
        SELECT tt
        FROM ThanhToan tt
        WHERE tt.trangThai = 'HIEU_LUC'
          AND tt.ngayNop >= :tuLuc
          AND tt.ngayNop < :denLuc
        ORDER BY tt.ngayNop DESC, tt.maTT DESC
    """)
    List<ThanhToan> findRecentPayments(@Param("tuLuc") LocalDateTime tuLuc,
                                       @Param("denLuc") LocalDateTime denLuc,
                                       Pageable pageable);

    @Query("""
        SELECT h FROM HoGiaDinh h
        JOIN FETCH h.canHo
        WHERE h.maHGD IN :maHGDs
    """)
    List<HoGiaDinh> findHoWithCanHoByIds(@Param("maHGDs") Collection<String> maHGDs);

    @Query("""
        SELECT g.maDG AS maDG,
               g.maDT AS maDT,
               g.maHGD AS maHGD,
               g.soTien AS soTien,
               g.maTT AS maTT,
               tt.ngayNop AS ngayNop,
               tt.hinhThucTT AS hinhThucTT,
               tt.ghiChu AS ghiChu
        FROM DongGop g, ThanhToan tt
        WHERE g.maTT = tt.maTT
          AND tt.trangThai = 'HIEU_LUC'
          AND (:maDT IS NULL OR g.maDT = :maDT)
        ORDER BY tt.ngayNop DESC, g.maDG DESC
    """)
    List<CampaignDonationRow> findDonations(@Param("maDT") String maDT);

    @Query("""
        SELECT g.maDG AS maDG,
               g.maDT AS maDT,
               g.maHGD AS maHGD,
               g.soTien AS soTien,
               g.maTT AS maTT,
               tt.ngayNop AS ngayNop,
               tt.hinhThucTT AS hinhThucTT,
               tt.ghiChu AS ghiChu
        FROM DongGop g, ThanhToan tt
        WHERE g.maTT = tt.maTT
          AND tt.trangThai = 'HIEU_LUC'
          AND (:maDT IS NULL OR g.maDT = :maDT)
          AND tt.ngayNop >= :tuLuc
          AND tt.ngayNop < :denLuc
        ORDER BY tt.ngayNop DESC, g.maDG DESC
    """)
    List<CampaignDonationRow> findDonationsInRange(@Param("maDT") String maDT,
                                                   @Param("tuLuc") LocalDateTime tuLuc,
                                                   @Param("denLuc") LocalDateTime denLuc);

    @Query("""
        SELECT k.maKPT AS maKPT,
               tb.maHGD AS maHGD,
               d.maDT AS maDT,
               d.kyThu AS kyThu,
               d.nam AS nam,
               d.thang AS thang,
               tb.hanNop AS hanNop,
               l.maLKT AS maLKT,
               k.thanhTien AS thanhTien,
               k.daThanhToan AS daThanhToan
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE l.loaiThu = 'BAT_BUOC'
          AND (:maDT IS NULL OR d.maDT = :maDT)
          AND (:tuNgay IS NULL OR d.hanNop >= :tuNgay)
          AND (:denNgay IS NULL OR d.ngayBatDau <= :denNgay)
        ORDER BY d.nam ASC, d.thang ASC, d.maDT ASC, k.maKPT ASC
    """)
    List<ReceivableLineRow> findReceivableLinesInPeriodRange(@Param("tuNgay") LocalDate tuNgay,
                                                             @Param("denNgay") LocalDate denNgay,
                                                             @Param("maDT") String maDT);

    @Query("""
        SELECT ct.id.maKPT AS maKPT,
               COALESCE(SUM(ct.soTienTra), 0) AS tongDaTra
        FROM ChiTietThanhToan ct, ThanhToan tt, KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE ct.id.maTT = tt.maTT
          AND ct.id.maKPT = k.maKPT
          AND l.loaiThu = 'BAT_BUOC'
          AND tt.trangThai = 'HIEU_LUC'
          AND tt.ngayNop < :denLuc
          AND (:maDT IS NULL OR d.maDT = :maDT)
          AND (:tuNgay IS NULL OR d.hanNop >= :tuNgay)
          AND (:denNgay IS NULL OR d.ngayBatDau <= :denNgay)
        GROUP BY ct.id.maKPT
    """)
    List<PaidByKptRow> sumPaidByKptBefore(@Param("tuNgay") LocalDate tuNgay,
                                          @Param("denNgay") LocalDate denNgay,
                                          @Param("maDT") String maDT,
                                          @Param("denLuc") LocalDateTime denLuc);
}
