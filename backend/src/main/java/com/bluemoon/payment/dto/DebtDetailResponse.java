package com.bluemoon.payment.dto;

import com.bluemoon.resident.dto.HoInfoResponse;

import java.math.BigDecimal;
import java.util.List;

public record DebtDetailResponse(HoInfoResponse ho, BigDecimal tongNo,
                                 List<DebtLineResponse> cacDong,
                                 List<OpenCampaignResponse> quyDangMo) {
}