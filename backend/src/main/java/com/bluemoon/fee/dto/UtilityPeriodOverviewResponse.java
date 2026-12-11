package com.bluemoon.fee.dto;

import com.bluemoon.resident.dto.HoDangOResponse;

import java.util.List;
import java.util.Set;

public record UtilityPeriodOverviewResponse(
        String maDT,
        String kyThu,
        String trangThaiDot,
        List<LoaiKhoanThuResponse> utilityTypes,
        List<HoDangOResponse> households,
        List<UtilityEntryResponse> entries,
        Set<String> noticeMaHGDs
) {}
