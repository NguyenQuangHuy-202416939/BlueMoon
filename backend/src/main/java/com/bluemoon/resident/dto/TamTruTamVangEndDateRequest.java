package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** Body: {"ngayKetThuc":"2026-12-31"}. Dùng để rút ngắn (về sớm) hoặc gia hạn phiếu. */
public record TamTruTamVangEndDateRequest(
        @NotNull(message = "Ngày kết thúc không được để trống")
        LocalDate ngayKetThuc
) {}