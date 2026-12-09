package com.bluemoon.payment.service;

import com.bluemoon.fee.dto.DebtLineView;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.service.DebtQueryService;
import com.bluemoon.payment.dto.DebtDetailResponse;
import com.bluemoon.payment.dto.HouseholdDebtSummary;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DebtLookupServiceTest {

    private final HoGiaDinhQueryService hoService = mock(HoGiaDinhQueryService.class);
    private final DebtQueryService debtService = mock(DebtQueryService.class);
    private final DotThuRepository dotThuRepo = mock(DotThuRepository.class);
    private final DebtLookupService service = new DebtLookupService(hoService, debtService, dotThuRepo);

    private static BigDecimal bd(String s) { return new BigDecimal(s); }

    private static HoInfoResponse ho(String trangThai) {
        return new HoInfoResponse("HGD002", "Hộ bà Vũ Kim Thư", trangThai, "CH0502", "502", 5,
                bd("80.00"), "Vũ Kim Thư", "0988776651");
    }

    @Test
    void timHo_ganDungNo_hoKhongNoLa0() {
        when(hoService.searchHoDangO("5")).thenReturn(List.of(
                new HoDangOResponse("HGD001", "Hộ A", "CH0501", "501", 5, bd("65.50"), "A", "0912345671"),
                new HoDangOResponse("HGD002", "Hộ B", "CH0502", "502", 5, bd("80.00"), "B", "0988776651")));
        when(debtService.noTheoHo(null)).thenReturn(Map.of("HGD002", bd("1860000")));

        List<HouseholdDebtSummary> r = service.searchHouseholds("5");

        assertEquals(2, r.size());
        assertEquals(0, BigDecimal.ZERO.compareTo(r.get(0).tongNo()));
        assertEquals(0, bd("1860000").compareTo(r.get(1).tongNo()));
    }

    @Test
    void chiTietNo_conNoTinhDung_vaCoQuyDangMo() {
        when(hoService.findHoByMaHGD("HGD002")).thenReturn(ho("DANG_O"));
        when(debtService.noCuaHo("HGD002")).thenReturn(bd("430000"));
        when(debtService.dongConNo("HGD002")).thenReturn(List.of(
                new DebtLineView(7L, "TB_10_HGD002", "DT202610", "10/2026", "Phí quản lý",
                        "Phí quản lý T10", bd("560000"), bd("200000")),
                new DebtLineView(8L, "TB_10_HGD002", "DT202610", "10/2026", "Phí gửi xe máy",
                        "Xe máy T10", bd("70000"), BigDecimal.ZERO)));
        DotThu quy = new DotThu();
        quy.setMaDT("DT_QUY_TET27");
        quy.setTenDotThu("Quà Tết nghĩa tình");
        quy.setKyThu("Đợt 2/2026");
        quy.setHanNop(LocalDate.of(2026, 12, 31));
        when(dotThuRepo.findByLoaiDotAndTrangThaiNotAndNgayBatDauLessThanEqualOrderByNgayBatDauDesc(
                eq("DONG_GOP"), eq("DA_KHOA"), any(LocalDate.class))).thenReturn(List.of(quy));

        DebtDetailResponse r = service.getDebtDetail("HGD002");

        assertEquals(2, r.cacDong().size());
        assertEquals(0, bd("360000").compareTo(r.cacDong().get(0).conNo()));
        assertEquals(0, bd("70000").compareTo(r.cacDong().get(1).conNo()));
        assertEquals(0, bd("430000").compareTo(r.tongNo()));
        assertEquals(1, r.quyDangMo().size());
        assertEquals("DT_QUY_TET27", r.quyDangMo().get(0).maDT());
    }

    @Test
    void hoDaChuyenDi_vanThayNo_nhungKhongCoQuyDeGop() {
        when(hoService.findHoByMaHGD("HGD002")).thenReturn(ho("DA_CHUYEN_DI"));
        when(debtService.noCuaHo("HGD002")).thenReturn(bd("70000"));
        when(debtService.dongConNo("HGD002")).thenReturn(List.of(
                new DebtLineView(8L, "TB_10_HGD002", "DT202610", "10/2026", "Phí gửi xe máy",
                        "Xe máy T10", bd("70000"), BigDecimal.ZERO)));

        DebtDetailResponse r = service.getDebtDetail("HGD002");

        assertEquals(1, r.cacDong().size());
        assertTrue(r.quyDangMo().isEmpty());
        verifyNoInteractions(dotThuRepo);
    }
}