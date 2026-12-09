package com.bluemoon.fee.dto;

import java.util.List;

public record NoticeDetailResponse(NoticeSummaryResponse thongBao, List<NoticeLineResponse> cacDong) {}