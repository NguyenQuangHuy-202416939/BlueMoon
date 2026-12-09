package com.bluemoon.fee.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity @Table(name = "LoaiKhoanThu")
@Getter @Setter @NoArgsConstructor
public class LoaiKhoanThu {
    @Id @Column(name = "MaLKT", length = 20)
    private String maLKT;

    @Column(name = "TenLKT", nullable = false, length = 100)
    private String tenLKT;

    // BAT_BUOC, TU_NGUYEN
    @Column(name = "LoaiThu", nullable = false, length = 20)
    private String loaiThu;

    // THEO_DIEN_TICH, THEO_PHUONG_TIEN, THEO_CHI_SO, TU_NGUYEN
    @Column(name = "CachTinh", length = 50)
    private String cachTinh;

    @Column(name = "DonGia", precision = 12, scale = 2)
    private BigDecimal donGia;

    // HANG_THANG, THEO_DOT
    @Column(name = "ChuKyThu", length = 30)
    private String chuKyThu;

    @Column(name = "MoTa", columnDefinition = "TEXT")
    private String moTa;

    // HOAT_DONG, NGUNG (không xóa cứng)
    @Column(name = "TrangThai", nullable = false, length = 20)
    private String trangThai;

    // Thứ tự gạch nợ trong cùng kỳ (nhỏ hơn trừ trước). Null với khoản tự nguyện.
    @Column(name = "ThuTuGachNo")
    private Integer thuTuGachNo;
}