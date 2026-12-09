package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.KhoanPhaiThu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

public interface KhoanPhaiThuRepository extends JpaRepository<KhoanPhaiThu, Long> {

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
}