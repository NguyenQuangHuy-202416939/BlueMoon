package com.bluemoon.resident.entity;

import com.bluemoon.account.entity.ThanhVienBQT;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "BienDongNhanKhau")
@Getter
@Setter
@NoArgsConstructor
public class BienDongNhanKhau {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaBienDong")
    private Long maBienDong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MaCuDan", nullable = false)
    private NhanKhau nhanKhau;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MaThanhVienBQT", nullable = false)
    private ThanhVienBQT nguoiGhiNhan;

    // CHUYEN_DEN, CHUYEN_DI, NHAP_HO, TACH_HO, DOI_CHU_HO
    @Column(name = "LoaiBienDong", nullable = false, length = 50)
    private String loaiBienDong;

    @Column(name = "NgayBienDong", nullable = false)
    private LocalDate ngayBienDong;

    @Column(name = "DiaChiTruoc", length = 255)
    private String diaChiTruoc;

    @Column(name = "DiaChiSau", length = 255)
    private String diaChiSau;

    @Column(name = "NoiDung", columnDefinition = "TEXT")
    private String noiDung;
}