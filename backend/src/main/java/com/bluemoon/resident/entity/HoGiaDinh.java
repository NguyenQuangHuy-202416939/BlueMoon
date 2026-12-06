package com.bluemoon.resident.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "HoGiaDinh")
@Getter
@Setter
@NoArgsConstructor
public class HoGiaDinh {

    @Id
    @Column(name = "MaHGD", length = 20)
    private String maHGD;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MaCanHo", nullable = false)
    private CanHo canHo;

    @Column(name = "TenHo", length = 100)
    private String tenHo;

    @Column(name = "NgayLapHo", nullable = false)
    private LocalDate ngayLapHo;

    @Column(name = "NgayRoiDi")
    private LocalDate ngayRoiDi;

    @Column(name = "HanMucNo", precision = 14, scale = 2)
    private BigDecimal hanMucNo = new BigDecimal("2000000.00");

    // DANG_O, DA_CHUYEN_DI
    @Column(name = "TrangThai", length = 30)
    private String trangThai;

    @Column(name = "GhiChu", columnDefinition = "TEXT")
    private String ghiChu;
}