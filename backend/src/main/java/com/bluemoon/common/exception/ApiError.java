package com.bluemoon.common.exception;

import java.time.LocalDateTime;

public record ApiError(int status, String message, String timestamp) {
    public static ApiError of(int status, String message) {
        return new ApiError(status, message, LocalDateTime.now().toString());
    }
}