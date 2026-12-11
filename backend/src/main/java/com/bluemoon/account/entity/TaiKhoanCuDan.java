package com.bluemoon.account.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Tài khoản Cổng Cư dân gắn 1-1 với Hộ gia đình (MaHGD), đại diện bởi Chủ hộ.
 * Tách riêng khỏi ThanhVienBQT để không lẫn khóa ngoại audit của cán bộ BQT.
 */
@Entity
@Table(name = "TaiKhoanCuDan")
@Getter
@Setter
@NoArgsConstructor
public class TaiKhoanCuDan {

    @Id
    @Column(name = "MaTKCuDan", length = 20)
    private String maTKCuDan;

    @Column(name = "MaHGD", nullable = false, unique = true, length = 20)
    private String maHGD;

    @Column(name = "TenDangNhap", nullable = false, unique = true, length = 50)
    private String tenDangNhap;

    @Column(name = "MatKhauHash", nullable = false, length = 255)
    private String matKhauHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "TrangThai", nullable = false, length = 20)
    private TrangThaiTaiKhoan trangThai;

    @Column(name = "BatBuocDoiMatKhau", nullable = false)
    private boolean batBuocDoiMatKhau;

    @Column(name = "NgayTao", nullable = false, insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}
