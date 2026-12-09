package com.bluemoon.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity @Table(name = "ThanhToan")
@Getter @Setter @NoArgsConstructor
public class ThanhToan {
    @Id @Column(name = "MaTT", length = 30)
    private String maTT;

    @Column(name = "MaHGD", nullable = false, length = 20)
    private String maHGD;

    @Column(name = "MaNguoiXacNhan", nullable = false, length = 20)
    private String maNguoiXacNhan;

    @Column(name = "NgayNop", nullable = false)
    private LocalDateTime ngayNop;

    @Column(name = "SoTien", nullable = false, precision = 14, scale = 2)
    private BigDecimal soTien;

    @Column(name = "HinhThucTT", nullable = false, length = 50)
    private String hinhThucTT;

    @Column(name = "NgayXacNhan", nullable = false)
    private LocalDateTime ngayXacNhan;

    @Column(name = "GhiChu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "TrangThai", nullable = false, length = 30)
    private String trangThai = "HIEU_LUC";

    @Column(name = "NoConLaiSauThu", precision = 14, scale = 2)
    private BigDecimal noConLaiSauThu;
}