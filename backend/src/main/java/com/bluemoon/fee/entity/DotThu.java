package com.bluemoon.fee.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity @Table(name = "DotThu")
@Getter @Setter @NoArgsConstructor
public class DotThu {
    @Id @Column(name = "MaDT", length = 20)
    private String maDT;

    @Column(name = "TenDotThu", nullable = false, length = 150)
    private String tenDotThu;

    // THU_PHI_THANG, DONG_GOP
    @Column(name = "LoaiDot", nullable = false, length = 20)
    private String loaiDot;

    // Nhãn hiển thị, vd "10/2026". Sắp xếp và kiểm tra trùng dùng nam + thang
    @Column(name = "KyThu", nullable = false, length = 20)
    private String kyThu;

    @Column(name = "Thang") private Integer thang;
    @Column(name = "Nam")   private Integer nam;

    // Chỉ đợt DONG_GOP mới có: quỹ nào
    @Column(name = "MaLKT", length = 20)
    private String maLKT;

    @Column(name = "NgayBatDau", nullable = false) private LocalDate ngayBatDau;
    @Column(name = "HanNop", nullable = false)     private LocalDate hanNop;

    // CHUA_MO, DANG_MO, DA_KHOA
    @Column(name = "TrangThai", length = 30)
    private String trangThai;

    @Column(name = "MaNguoiTao", nullable = false, length = 20)
    private String maNguoiTao;
}
