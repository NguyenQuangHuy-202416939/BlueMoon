package com.bluemoon.vehicle.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "PhuongTien")
@Getter
@Setter
@NoArgsConstructor
public class PhuongTien {

    @Id
    @Column(name = "MaPhuongTien", length = 20)
    private String maPhuongTien;

    @Column(name = "MaHGD", length = 20, nullable = false)
    private String maHGD;

    @Column(name = "BienSoXe", length = 20, nullable = false)
    private String bienSoXe;

    // XE_MAY, O_TO
    @Column(name = "LoaiXe", length = 20, nullable = false)
    private String loaiXe;

    @Column(name = "NgayDangKy", nullable = false)
    private LocalDate ngayDangKy;

    @Column(name = "NgayBatDauGui", nullable = false)
    private LocalDate ngayBatDauGui;

    @Column(name = "NgayKetThucGui")
    private LocalDate ngayKetThucGui;

    // DANG_GUI, NGUNG_GUI
    @Column(name = "TrangThai", length = 30)
    private String trangThai;
}
