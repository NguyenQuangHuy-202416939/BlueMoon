package com.bluemoon.fee.dto;

import jakarta.validation.constraints.NotNull;

public record PeriodLockRequest(
        @NotNull(message = "Thiếu trạng thái khóa kỳ thu")
        Boolean khoa
) {}
