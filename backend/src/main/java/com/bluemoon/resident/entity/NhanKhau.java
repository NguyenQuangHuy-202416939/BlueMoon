package com.bluemoon.resident.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "NhanKhau")
@Getter
@Setter
@NoArgsConstructor
public class NhanKhau {

    @Id
    @Column(name = "MaCuDan", length = 20)
    private String maCuDan;

    @Column(name = "HoTen", nullable = false, length = 100)
    private String hoTen;

    @Column(name = "NgaySinh", nullable = false)
    private LocalDate ngaySinh;

    @Column(name = "GioiTinh", nullable = false, length = 10)
    private String gioiTinh;

    @Column(name = "SoCCCD", unique = true, length = 20)
    private String soCCCD;

    @Column(name = "SoDienThoai", length = 15)
    private String soDienThoai;

    @Column(name = "Email", length = 100)
    private String email;
}