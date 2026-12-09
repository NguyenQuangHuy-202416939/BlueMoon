package com.bluemoon.fee.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity @Table(name = "ThongBaoThu")
@Getter @Setter @NoArgsConstructor
public class ThongBaoThu {
    @Id @Column(name = "MaTB", length = 30)
    private String maTB;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "MaDT")
    private DotThu dotThu;

    @Column(name = "MaHGD", nullable = false, length = 20)
    private String maHGD;

    @Column(name = "NgayLap", nullable = false) private LocalDate ngayLap;
    @Column(name = "HanNop", nullable = false)  private LocalDate hanNop;

    @Column(name = "TienPhatSinhKyNay", nullable = false, precision = 14, scale = 2)
    private BigDecimal tienPhatSinhKyNay = BigDecimal.ZERO;

    // Ảnh chụp lúc lập, KHÔNG dùng để tính nợ
    @Column(name = "NoCuTonDong", nullable = false, precision = 14, scale = 2)
    private BigDecimal noCuTonDong = BigDecimal.ZERO;

    @Column(name = "TongSoTien", nullable = false, precision = 14, scale = 2)
    private BigDecimal tongSoTien = BigDecimal.ZERO;

    // CHUA_THANH_TOAN, CON_THIEU, DA_THANH_TOAN
    @Column(name = "TrangThai", length = 30)
    private String trangThai;

    @Column(name = "MaNguoiLap", nullable = false, length = 20)
    private String maNguoiLap;
}
