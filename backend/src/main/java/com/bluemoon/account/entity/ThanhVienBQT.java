package com.bluemoon.account.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "ThanhVienBQT")
@Getter
@Setter
@NoArgsConstructor
public class ThanhVienBQT {

    @Id
    @Column(name = "MaTV", length = 20)
    private String maTV;

    @Column(name = "TenDangNhap", nullable = false, unique = true, length = 50)
    private String tenDangNhap;

    @Column(name = "MatKhauHash", nullable = false, length = 255)
    private String matKhauHash;

    @Column(name = "HoTen", nullable = false, length = 100)
    private String hoTen;

    @Column(name = "Email", length = 100)
    private String email;

    @Column(name = "SoDienThoai", length = 15)
    private String soDienThoai;

    @Enumerated(EnumType.STRING)
    @Column(name = "VaiTro", nullable = false, length = 50)
    private VaiTro vaiTro;

    @Enumerated(EnumType.STRING)
    @Column(name = "TrangThai", nullable = false, length = 20)
    private TrangThaiTaiKhoan trangThai;

    @Column(name = "BatBuocDoiMatKhau", nullable = false)
    private boolean batBuocDoiMatKhau;

    @Column(name = "NgayTao", nullable = false, insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}