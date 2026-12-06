package com.bluemoon.resident.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "NhanKhau_HoGiaDinh")
@Getter
@Setter
@NoArgsConstructor
public class NhanKhauHoGiaDinh {

    @EmbeddedId
    private NhanKhauHoGiaDinhId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("maHGD")
    @JoinColumn(name = "MaHGD")
    private HoGiaDinh hoGiaDinh;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("maCuDan")
    @JoinColumn(name = "MaCuDan")
    private NhanKhau nhanKhau;

    @Column(name = "QuanHeVoiChuHo", nullable = false, length = 50)
    private String quanHeVoiChuHo;

    @Column(name = "LaChuHo")
    private Boolean laChuHo = false;

    @Column(name = "NgayRoiHo")
    private LocalDate ngayRoiHo;
}