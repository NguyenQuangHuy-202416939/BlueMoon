package com.bluemoon.fee.calculator;

import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.dto.GenerateResultResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.service.DebtQueryService;
import com.bluemoon.fee.service.PeriodService;
import com.bluemoon.fee.service.PriceService;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class VehicleFeeCalculatorTest {

    private final PhuongTienRepository ptRepo = mock(PhuongTienRepository.class);
    private final ThongBaoThuRepository tbRepoMock = mock(ThongBaoThuRepository.class);
    private final KhoanPhaiThuRepository kptRepoMock = mock(KhoanPhaiThuRepository.class);
    private final VehicleFeeCalculator calculator = new VehicleFeeCalculator(ptRepo, tbRepoMock, kptRepoMock);

    private static HoDangOResponse ho(String maHGD) {
        return new HoDangOResponse(maHGD, "Hộ A", "CH0501", "501", 5, new BigDecimal("65.50"), null, null);
    }

    private static LoaiKhoanThu loai(String ma, String ten, String gia) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setMaLKT(ma);
        l.setTenLKT(ten);
        l.setCachTinh("THEO_PHUONG_TIEN");
        l.setDonGia(new BigDecimal(gia));
        return l;
    }

    private static PhuongTien pt(String ma, String bienSo, String loaiXe, LocalDate batDau) {
        PhuongTien p = new PhuongTien();
        p.setMaPhuongTien(ma);
        p.setMaHGD("HGD001");
        p.setBienSoXe(bienSo);
        p.setLoaiXe(loaiXe);
        p.setNgayDangKy(batDau);
        p.setNgayBatDauGui(batDau);
        p.setTrangThai("DANG_GUI");
        return p;
    }

    @Test
    void tinhNhieu_moiXeDangGuiLaMotDongCoMaPhuongTien() {
        DotThu dot = new DotThu();
        dot.setMaDT("DT202612");
        dot.setNam(2026);
        dot.setThang(12);
        dot.setKyThu("12/2026");

        PhuongTien xm1 = pt("PT001", "29B1-123.45", "XE_MAY", LocalDate.of(2025, 1, 1));
        PhuongTien xm2 = pt("PT009", "29B1-999.88", "XE_MAY", LocalDate.of(2026, 12, 15)); // đăng ký giữa tháng -> tính cả tháng
        PhuongTien xmTuongLai = pt("PT010", "29B1-000.01", "XE_MAY", LocalDate.of(2027, 1, 2));

        when(ptRepo.findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc("HGD001", "XE_MAY", "DANG_GUI"))
                .thenReturn(List.of(xm1, xm2, xmTuongLai));

        List<FeeCalculator.FeeLine> lines = calculator.tinhNhieu(
                ho("HGD001"), loai("LKT_XEMAY", "Phí gửi xe máy", "70000"), new BigDecimal("70000"), dot);

        assertEquals(2, lines.size());
        assertEquals("PT001", lines.get(0).maPhuongTien());
        assertEquals("29B1-123.45", lines.get(0).moTaBoSung());
        assertEquals(0, new BigDecimal("70000").compareTo(lines.get(0).thanhTien()));
        assertEquals("PT009", lines.get(1).maPhuongTien());
        assertEquals("29B1-999.88", lines.get(1).moTaBoSung());
    }

    @Test
    void tichHopVaoPeriodServiceGenerate_taoDongKhoanPhaiThuTheoTungXe() {
        DotThuRepository dotRepo = mock(DotThuRepository.class);
        ThongBaoThuRepository tbRepo = mock(ThongBaoThuRepository.class);
        KhoanPhaiThuRepository kptRepo = mock(KhoanPhaiThuRepository.class);
        LoaiKhoanThuRepository loaiRepo = mock(LoaiKhoanThuRepository.class);
        HoGiaDinhQueryService hoQuery = mock(HoGiaDinhQueryService.class);
        DebtQueryService debt = mock(DebtQueryService.class);
        CurrentUserService user = mock(CurrentUserService.class);

        DotThu dot = new DotThu();
        dot.setMaDT("DT202612");
        dot.setLoaiDot("THU_PHI_THANG");
        dot.setKyThu("12/2026");
        dot.setNam(2026);
        dot.setThang(12);
        dot.setTrangThai("DANG_MO");
        dot.setHanNop(LocalDate.of(2026, 12, 20));

        LoaiKhoanThu dv = new LoaiKhoanThu();
        dv.setMaLKT("LKT_DV");
        dv.setTenLKT("Phí dịch vụ");
        dv.setCachTinh("THEO_DIEN_TICH");
        dv.setDonGia(new BigDecimal("10000"));

        LoaiKhoanThu xm = loai("LKT_XEMAY", "Phí gửi xe máy", "80000"); // đơn giá cấu hình mới
        LoaiKhoanThu oto = loai("LKT_OTO", "Phí gửi ô tô", "1200000");

        when(dotRepo.findById("DT202612")).thenReturn(Optional.of(dot));
        when(loaiRepo.findByTrangThaiAndLoaiThuAndChuKyThu("HOAT_DONG", "BAT_BUOC", "HANG_THANG"))
                .thenReturn(List.of(dv, xm, oto));
        when(tbRepo.findMaHGDByDotThu("DT202612")).thenReturn(Set.of());
        when(debt.noTheoHoTruocKy(2026, 12)).thenReturn(Map.of());
        when(hoQuery.findAllHoDangO()).thenReturn(List.of(ho("HGD001")));
        when(user.getMaTV()).thenReturn("BQT002");

        when(ptRepo.findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc("HGD001", "XE_MAY", "DANG_GUI"))
                .thenReturn(List.of(pt("PT001", "29B1-123.45", "XE_MAY", LocalDate.of(2023, 7, 1))));
        when(ptRepo.findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc("HGD001", "O_TO", "DANG_GUI"))
                .thenReturn(List.of(pt("PT002", "29A-678.90", "O_TO", LocalDate.of(2023, 7, 1))));

        PeriodService periodService = new PeriodService(
                dotRepo, tbRepo, kptRepo, loaiRepo, hoQuery, debt,
                new PriceService(),
                new FeeCalculatorRegistry(List.of(new AreaFeeCalculator(), calculator)),
                user
        );

        GenerateResultResponse res = periodService.generate("DT202612");
        // 65.5 * 10000 = 655000 + 80000 + 1200000 = 1935000
        assertEquals(0, new BigDecimal("1935000").compareTo(res.tongPhatSinh()));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<KhoanPhaiThu>> rowsCap = ArgumentCaptor.forClass(List.class);
        verify(kptRepo).saveAll(rowsCap.capture());
        List<KhoanPhaiThu> rows = rowsCap.getValue();
        assertEquals(3, rows.size());

        KhoanPhaiThu bikeRow = rows.stream().filter(r -> "LKT_XEMAY".equals(r.getLoaiKhoanThu().getMaLKT())).findFirst().orElseThrow();
        assertEquals("PT001", bikeRow.getMaPhuongTien());
        assertEquals(0, new BigDecimal("80000").compareTo(bikeRow.getDonGia()));
        assertTrue(bikeRow.getMoTa().contains("29B1-123.45"));

        KhoanPhaiThu carRow = rows.stream().filter(r -> "LKT_OTO".equals(r.getLoaiKhoanThu().getMaLKT())).findFirst().orElseThrow();
        assertEquals("PT002", carRow.getMaPhuongTien());
        assertEquals(0, new BigDecimal("1200000").compareTo(carRow.getThanhTien()));
        verify(tbRepo).save(any(ThongBaoThu.class));
    }

    @Test
    void xeDangKyGiuaThangTruocChuaTinhPhiThiTuDongTruyThuVaoThangSau() {
        DotThu dotT1 = new DotThu();
        dotT1.setMaDT("DT202701");
        dotT1.setNam(2027);
        dotT1.setThang(1);
        dotT1.setKyThu("01/2027");

        // Xe đăng ký từ 2025 (không truy thu), xe mới gửi từ 15/12/2026 chưa bị tính T12 (truy thu T12),
        // xe gửi từ 05/12/2026 nhưng đã tính T12 rồi (không truy thu trùng)
        PhuongTien xeCu = pt("PT001", "29B1-111.11", "XE_MAY", LocalDate.of(2025, 3, 1));
        PhuongTien xeGiuaThangChuaTinh = pt("PT015", "29B1-999.88", "XE_MAY", LocalDate.of(2026, 12, 15));
        PhuongTien xeThangTruocDaTinh = pt("PT016", "29B1-888.77", "XE_MAY", LocalDate.of(2026, 12, 5));

        when(ptRepo.findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc("HGD001", "XE_MAY", "DANG_GUI"))
                .thenReturn(List.of(xeCu, xeGiuaThangChuaTinh, xeThangTruocDaTinh));
        when(tbRepoMock.existsByMaHGDAndDotThu_NamAndDotThu_Thang("HGD001", 2026, 12)).thenReturn(true);
        when(kptRepoMock.existsByMaPhuongTienAndThongBaoThu_DotThu_NamAndThongBaoThu_DotThu_Thang("PT015", 2026, 12))
                .thenReturn(false);
        when(kptRepoMock.existsByMaPhuongTienAndThongBaoThu_DotThu_NamAndThongBaoThu_DotThu_Thang("PT016", 2026, 12))
                .thenReturn(true);

        List<FeeCalculator.FeeLine> lines = calculator.tinhNhieu(
                ho("HGD001"), loai("LKT_XEMAY", "Phí gửi xe máy", "70000"), new BigDecimal("70000"), dotT1);

        // 3 dòng kỳ 01/2027 + 1 dòng truy thu kỳ 12/2026 cho PT015 = 4 dòng
        assertEquals(4, lines.size());
        long backfillCount = lines.stream()
                .filter(l -> l.moTaTuyChinh() != null && l.moTaTuyChinh().startsWith("Truy thu"))
                .count();
        assertEquals(1, backfillCount);

        FeeCalculator.FeeLine backfill = lines.stream()
                .filter(l -> l.moTaTuyChinh() != null)
                .findFirst().orElseThrow();
        assertEquals("PT015", backfill.maPhuongTien());
        assertEquals("29B1-999.88", backfill.moTaBoSung());
        assertEquals("Truy thu phí gửi xe máy (29B1-999.88) tháng 12/2026", backfill.moTaTuyChinh());
        assertEquals(0, new BigDecimal("70000").compareTo(backfill.thanhTien()));
    }
}
