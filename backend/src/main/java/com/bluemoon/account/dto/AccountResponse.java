package com.bluemoon.account.dto;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.entity.VaiTro;

import java.time.LocalDateTime;

public record AccountResponse(String maTV, String tenDangNhap, String hoTen,
                              String email, String soDienThoai,
                              VaiTro vaiTro, TrangThaiTaiKhoan trangThai,
                              boolean batBuocDoiMatKhau, LocalDateTime ngayTao) {

    public static AccountResponse from(ThanhVienBQT u) {
        return new AccountResponse(u.getMaTV(), u.getTenDangNhap(), u.getHoTen(),
                u.getEmail(), u.getSoDienThoai(), u.getVaiTro(), u.getTrangThai(),
                u.isBatBuocDoiMatKhau(), u.getNgayTao());
    }
}