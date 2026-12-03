package com.bluemoon.account.dto;

import jakarta.validation.constraints.NotNull;

public record LockRequest(@NotNull(message = "Thiếu giá trị khoa (true/false)") Boolean khoa) {
}