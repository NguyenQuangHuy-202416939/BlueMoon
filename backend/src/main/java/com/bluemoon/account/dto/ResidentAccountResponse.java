package com.bluemoon.account.dto;

import com.bluemoon.account.entity.TrangThaiTaiKhoan;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ResidentAccountResponse(
        String maTKCuDan,
        String tenDangNhap,
        String maHGD,
        String tenHo,
        String trangThaiHo,
        String maCanHo,
        String soCanHo,
        Integer tang,
        String tenChuHo,
        String soDienThoaiChuHo,
        String emailChuHo,
        TrangThaiTaiKhoan trangThai,
        boolean batBuocDoiMatKhau,
        LocalDateTime ngayTao,
        BigDecimal tongNo
) {
}
