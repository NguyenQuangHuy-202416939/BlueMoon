package com.bluemoon.payment.dto;

import java.time.LocalDate;

public record OpenCampaignResponse(String maDT, String tenDotThu, String kyThu, LocalDate hanNop) {
}