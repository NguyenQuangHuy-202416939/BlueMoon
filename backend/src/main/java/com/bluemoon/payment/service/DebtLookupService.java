package com.bluemoon.payment.service;

import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.service.DebtQueryService;
import com.bluemoon.payment.dto.*;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** #12: tra công nợ cho thu ngân. Chỉ đọc. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DebtLookupService {

    private static final int MAX_RESULTS = 50;

    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final DebtQueryService debtQueryService;
    private final DotThuRepository dotThuRepository;

    /** Tìm hộ đang ở theo mã căn, số căn, tên, SĐT chủ hộ, kèm tổng nợ của từng hộ. */
    public List<HouseholdDebtSummary> searchHouseholds(String keyword) {
        Map<String, BigDecimal> noTheoHo = debtQueryService.noTheoHo(null);
        return hoGiaDinhQueryService.searchHoDangO(keyword).stream()
                .limit(MAX_RESULTS)
                .map(h -> new HouseholdDebtSummary(h.maHGD(), h.tenHo(), h.maCanHo(), h.soCanHo(),
                        h.tang(), h.tenChuHo(), h.soDienThoaiChuHo(),
                        noTheoHo.getOrDefault(h.maHGD(), BigDecimal.ZERO)))
                .toList();
    }

    /** Công nợ chi tiết của một hộ (kể cả hộ đã chuyển đi). */
    public DebtDetailResponse getDebtDetail(String maHGD) {
        HoInfoResponse ho = hoGiaDinhQueryService.findHoByMaHGD(maHGD);
        BigDecimal tongNo = debtQueryService.noCuaHo(maHGD);

        List<DebtLineResponse> cacDong = debtQueryService.dongConNo(maHGD).stream()
                .map(d -> new DebtLineResponse(d.maKPT(), d.maTB(), d.maDT(), d.kyThu(), d.tenKhoan(),
                        d.moTa(), d.thanhTien(), d.daThanhToan(), d.conNo()))
                .toList();

        // Hộ đã chuyển đi chỉ trả nợ cũ, không góp quỹ mới
        List<OpenCampaignResponse> quyDangMo = "DANG_O".equals(ho.trangThai())
                ? dotThuRepository
                    .findByLoaiDotAndTrangThaiNotAndNgayBatDauLessThanEqualOrderByNgayBatDauDesc(
                            "DONG_GOP", "DA_KHOA", LocalDate.now())
                    .stream()
                    .map(d -> new OpenCampaignResponse(d.getMaDT(), d.getTenDotThu(), d.getKyThu(), d.getHanNop()))
                    .toList()
                : List.of();

        return new DebtDetailResponse(ho, tongNo, cacDong, quyDangMo);
    }
}