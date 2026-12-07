package com.bluemoon.resident.dto;

import java.math.BigDecimal;

/**
 * Thông tin hộ gia đình đang ở kèm diện tích căn hộ và thông tin chủ hộ hiện tại,
 * dùng cho module Thu phí lập thông báo phí và tra cứu hộ.
 */
public record HoDangOResponse(
        String maHGD,
        String tenHo,
        String maCanHo,
        String soCanHo,
        Integer tang,
        BigDecimal dienTich,
        String tenChuHo,
        String soDienThoaiChuHo
) {
}
