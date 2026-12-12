package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.KhoanPhaiThu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Set;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;

public interface KhoanPhaiThuRepository extends JpaRepository<KhoanPhaiThu, Long> {

    interface NoticePaymentRow {
        String getMaTT();
        LocalDateTime getNgayNop();
        String getHinhThucTT();
        String getGhiChu();
        String getKyThu();
        BigDecimal getSoTienGach();
    }

    // Nợ của mọi hộ còn nợ (gồm cả hộ đã chuyển đi). maDTLoaiTru: bỏ qua đợt này (có thể null)
    @Query("""
        SELECT tb.maHGD AS maHGD, SUM(k.thanhTien - k.daThanhToan) AS tongNo
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN k.loaiKhoanThu l
        WHERE l.loaiThu = 'BAT_BUOC'
          AND (:maDTLoaiTru IS NULL OR tb.dotThu.maDT <> :maDTLoaiTru)
        GROUP BY tb.maHGD
        HAVING SUM(k.thanhTien - k.daThanhToan) > 0
    """)
    List<NoHoProjection> tongNoTheoHo(@Param("maDTLoaiTru") String maDTLoaiTru);

    // Nợ của các kỳ TRƯỚC kỳ (nam, thang) theo từng hộ — dùng khi chụp NoCuTonDong cho kỳ mới,
    // tránh cộng nhầm nợ của kỳ tương lai nếu phát hành bù một kỳ cũ hơn.
    @Query("""
        SELECT tb.maHGD AS maHGD, SUM(k.thanhTien - k.daThanhToan) AS tongNo
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE l.loaiThu = 'BAT_BUOC'
          AND (d.nam < :nam OR (d.nam = :nam AND d.thang < :thang))
        GROUP BY tb.maHGD
        HAVING SUM(k.thanhTien - k.daThanhToan) > 0
    """)
    List<NoHoProjection> tongNoTheoHoTruocKy(@Param("nam") int nam, @Param("thang") int thang);

    // Nợ của một hộ (0 nếu không nợ)
    @Query("""
        SELECT COALESCE(SUM(k.thanhTien - k.daThanhToan), 0)
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN k.loaiKhoanThu l
        WHERE tb.maHGD = :maHGD AND l.loaiThu = 'BAT_BUOC'
    """)
    BigDecimal tongNoCuaHo(@Param("maHGD") String maHGD);

    List<KhoanPhaiThu> findByThongBaoThu_MaTBOrderByMaKPTAsc(String maTB);

    boolean existsByMaPhuongTienAndThongBaoThu_DotThu_NamAndThongBaoThu_DotThu_Thang(
            String maPhuongTien, Integer nam, Integer thang);

    @Query("""
        SELECT k FROM KhoanPhaiThu k
        JOIN FETCH k.thongBaoThu tb
        JOIN FETCH tb.dotThu d
        JOIN FETCH k.loaiKhoanThu l
        WHERE k.maKPT IN :maKPTs
    """)
    List<KhoanPhaiThu> findByMaKPTInWithNoticeAndPeriod(@Param("maKPTs") Collection<Long> maKPTs);

    @Query("""
        SELECT k FROM KhoanPhaiThu k
        JOIN FETCH k.thongBaoThu tb
        JOIN FETCH k.loaiKhoanThu l
        WHERE tb.maTB IN :maTBs
    """)
    List<KhoanPhaiThu> findByMaTBInWithType(@Param("maTBs") Collection<String> maTBs);

    @Query("""
        SELECT k FROM KhoanPhaiThu k
        JOIN FETCH k.thongBaoThu tb
        JOIN FETCH k.loaiKhoanThu l
        WHERE tb.dotThu.maDT = :maDT
    """)
    List<KhoanPhaiThu> findByDotThuMaDTWithNoticeAndType(@Param("maDT") String maDT);

        // Các dòng BAT_BUOC còn nợ của một hộ, đúng thứ tự gạch nợ: kỳ cũ nhất trước, cùng kỳ theo ThuTuGachNo
    @Query("""
        SELECT k FROM KhoanPhaiThu k
        JOIN FETCH k.thongBaoThu tb
        JOIN FETCH tb.dotThu d
        JOIN FETCH k.loaiKhoanThu l
        WHERE tb.maHGD = :maHGD AND l.loaiThu = 'BAT_BUOC' AND k.thanhTien > k.daThanhToan
        ORDER BY d.nam ASC, d.thang ASC, l.thuTuGachNo ASC, k.maKPT ASC
    """)
    List<KhoanPhaiThu> findDongConNo(@Param("maHGD") String maHGD);

        // Dòng còn nợ của hộ, KHÔNG khóa (dùng cho preview). Lọc BAT_BUOC và sắp xếp làm ở PaymentService
    @Query("""
        SELECT k FROM KhoanPhaiThu k JOIN k.thongBaoThu tb
        WHERE tb.maHGD = :maHGD AND k.thanhTien > k.daThanhToan
    """)
    List<KhoanPhaiThu> findConNoByHo(@Param("maHGD") String maHGD);

    // Như trên nhưng khóa ghi (dùng khi thu tiền), chặn hai thu ngân gạch trùng cùng một hộ
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT k FROM KhoanPhaiThu k JOIN k.thongBaoThu tb
        WHERE tb.maHGD = :maHGD AND k.thanhTien > k.daThanhToan
    """)
    List<KhoanPhaiThu> findConNoByHoForUpdate(@Param("maHGD") String maHGD);

    boolean existsByThongBaoThu_DotThu_MaDTAndDaThanhToanGreaterThan(String maDT, BigDecimal amount);

    @Query("""
        SELECT COUNT(ct) > 0
        FROM ChiTietThanhToan ct, KhoanPhaiThu k
        WHERE ct.id.maKPT = k.maKPT
          AND k.thongBaoThu.dotThu.maDT = :maDT
    """)
    boolean existsPaymentDetailByDotThu(@Param("maDT") String maDT);

    @Query("""
        SELECT DISTINCT tb.dotThu.maDT
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        WHERE k.daThanhToan > 0
           OR EXISTS (SELECT 1 FROM ChiTietThanhToan ct WHERE ct.id.maKPT = k.maKPT)
    """)
    Set<String> findMaDTWithPayments();

    @Query("""
        SELECT COALESCE(SUM(k.thanhTien - k.daThanhToan), 0)
        FROM KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE tb.maHGD = :maHGD
          AND l.loaiThu = 'BAT_BUOC'
          AND (d.nam < :nam OR (d.nam = :nam AND d.thang < :thang))
    """)
    BigDecimal tongNoTruocKyCuaHo(@Param("maHGD") String maHGD,
                                  @Param("nam") int nam,
                                  @Param("thang") int thang);

    @Query("""
        SELECT tt.maTT AS maTT,
               tt.ngayNop AS ngayNop,
               tt.hinhThucTT AS hinhThucTT,
               tt.ghiChu AS ghiChu,
               d.kyThu AS kyThu,
               COALESCE(SUM(ct.soTienTra), 0) AS soTienGach
        FROM ChiTietThanhToan ct, ThanhToan tt, KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        WHERE ct.id.maTT = tt.maTT
          AND ct.id.maKPT = k.maKPT
          AND tt.trangThai = 'HIEU_LUC'
          AND tb.maTB = :maTB
        GROUP BY tt.maTT, tt.ngayNop, tt.hinhThucTT, tt.ghiChu, d.kyThu
        ORDER BY tt.ngayNop ASC, tt.maTT ASC
    """)
    List<NoticePaymentRow> findPaymentsByMaTB(@Param("maTB") String maTB);

    @Query("""
        SELECT tt.maTT AS maTT,
               tt.ngayNop AS ngayNop,
               tt.hinhThucTT AS hinhThucTT,
               tt.ghiChu AS ghiChu,
               d.kyThu AS kyThu,
               COALESCE(SUM(ct.soTienTra), 0) AS soTienGach
        FROM ChiTietThanhToan ct, ThanhToan tt, KhoanPhaiThu k
        JOIN k.thongBaoThu tb
        JOIN tb.dotThu d
        JOIN k.loaiKhoanThu l
        WHERE ct.id.maTT = tt.maTT
          AND ct.id.maKPT = k.maKPT
          AND tt.trangThai = 'HIEU_LUC'
          AND l.loaiThu = 'BAT_BUOC'
          AND tb.maHGD = :maHGD
          AND tt.ngayNop >= :tuLuc
          AND (d.nam < :nam OR (d.nam = :nam AND d.thang < :thang))
        GROUP BY tt.maTT, tt.ngayNop, tt.hinhThucTT, tt.ghiChu, d.kyThu
        ORDER BY tt.ngayNop ASC, tt.maTT ASC
    """)
    List<NoticePaymentRow> findPriorDebtPaymentsAfter(@Param("maHGD") String maHGD,
                                                      @Param("nam") int nam,
                                                      @Param("thang") int thang,
                                                      @Param("tuLuc") LocalDateTime tuLuc);

    @Modifying
    @Query("""
        DELETE FROM KhoanPhaiThu k
        WHERE k.thongBaoThu.maTB IN (SELECT tb.maTB FROM ThongBaoThu tb WHERE tb.dotThu.maDT = :maDT)
    """)
    void deleteByDotThu(@Param("maDT") String maDT);
}