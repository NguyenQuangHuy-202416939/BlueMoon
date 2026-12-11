package com.bluemoon.account.dto;

import com.bluemoon.account.entity.VaiTro;

public record MeResponse(
        String maTV,
        String tenDangNhap,
        String hoTen,
        String email,
        String soDienThoai,
        VaiTro vaiTro,
        boolean batBuocDoiMatKhau,
        String maHGD,
        String soCanHo,
        String tenHo
) {
    public MeResponse(String maTV, String tenDangNhap, String hoTen,
                      String email, String soDienThoai,
                      VaiTro vaiTro, boolean batBuocDoiMatKhau) {
        this(maTV, tenDangNhap, hoTen, email, soDienThoai, vaiTro, batBuocDoiMatKhau, null, null, null);
    }
}
