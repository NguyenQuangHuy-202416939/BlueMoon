package com.bluemoon.fee.dto;

import java.math.BigDecimal;
import java.util.List;

public record UtilityApplyResultResponse(
        String maDT,
        int soThongBaoBoSung,
        int soDongThemMoi,
        int soDongCapNhat,
        int soDongXoa,
        int soHoChuaCoThongBao,
        BigDecimal tongTienThuHoBoSung,
        List<String> canhBao
) {}
