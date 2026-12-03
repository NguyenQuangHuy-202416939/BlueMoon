package com.bluemoon.account.dto;

import com.bluemoon.account.entity.VaiTro;

public record LoginResponse(
        String token,
        String tokenType,
        String hoTen,
        VaiTro vaiTro,
        boolean batBuocDoiMatKhau) {
}