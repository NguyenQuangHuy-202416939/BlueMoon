package com.bluemoon.portal.dto;

import com.bluemoon.fee.dto.NoticeSummaryResponse;
import com.bluemoon.payment.dto.DebtLineResponse;
import com.bluemoon.payment.dto.OpenCampaignResponse;

import java.math.BigDecimal;
import java.util.List;

public record PortalBillsResponse(
        BigDecimal tongNoHienTai,
        List<DebtLineResponse> cacKhoanConNo,
        List<OpenCampaignResponse> quyDangMo,
        List<NoticeSummaryResponse> thongBaoPhi
) {
}
