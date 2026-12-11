package com.bluemoon.account.dto;

public record ResidentAccountCreatedResponse(
        ResidentAccountResponse account,
        String matKhauTamThoi
) {
}
