package com.bluemoon.fee.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity @Table(name = "KhoanPhaiThu")
@Getter @Setter @NoArgsConstructor
public class KhoanPhaiThu {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaKPT")
    private Long maKPT;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "MaTB")
    private ThongBaoThu thongBaoThu;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "MaLKT")
    private LoaiKhoanThu loaiKhoanThu;

    // v2.0 (phí gửi xe)
    @Column(name = "MaPhuongTien", length = 20)
    private String maPhuongTien;

    // Với phí theo diện tích: SoLuong = m²
    @Column(name = "SoLuong", precision = 8, scale = 2)
    private BigDecimal soLuong;

    // Đơn giá chụp lại lúc tạo, sửa đơn giá sau này không ảnh hưởng dòng cũ
    @Column(name = "DonGia", nullable = false, precision = 12, scale = 2)
    private BigDecimal donGia;

    @Column(name = "ThanhTien", nullable = false, precision = 14, scale = 2)
    private BigDecimal thanhTien;

    @Column(name = "DaThanhToan", nullable = false, precision = 14, scale = 2)
    private BigDecimal daThanhToan = BigDecimal.ZERO;

    // CHUA_NOP, DA_NOP (nợ = thanhTien - daThanhToan)
    @Column(name = "TrangThai", length = 30)
    private String trangThai;

    @Column(name = "MoTa", columnDefinition = "TEXT")
    private String moTa;
}
