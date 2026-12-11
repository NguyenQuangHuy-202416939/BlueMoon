package com.bluemoon.fee.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ThuHoHangThang")
@Getter
@Setter
@NoArgsConstructor
public class ThuHoHangThang {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaThuHo")
    private Long maThuHo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "MaDT")
    private DotThu dotThu;

    @Column(name = "MaHGD", nullable = false, length = 20)
    private String maHGD;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "MaLKT")
    private LoaiKhoanThu loaiKhoanThu;

    @Column(name = "SoTien", nullable = false, precision = 14, scale = 2)
    private BigDecimal soTien;

    @Column(name = "GhiChu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "MaNguoiNhap", nullable = false, length = 20)
    private String maNguoiNhap;

    @Column(name = "NgayCapNhat", nullable = false)
    private LocalDateTime ngayCapNhat;
}
