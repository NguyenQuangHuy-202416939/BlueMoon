package com.bluemoon.resident.dto;

import java.math.BigDecimal;

/** Thông tin một hộ bất kể trạng thái (kể cả DA_CHUYEN_DI, vì nợ cũ nằm lại ở hộ cũ). */
public record HoInfoResponse(
        String maHGD,
        String tenHo,
        String trangThai,
        String maCanHo,
        String soCanHo,
        Integer tang,
        BigDecimal dienTich,
        String tenChuHo,
        String soDienThoaiChuHo
) {
}