package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.calculator.AreaFeeCalculator;
import com.bluemoon.fee.calculator.FeeCalculatorRegistry;
import com.bluemoon.fee.dto.GenerateResultResponse;
import com.bluemoon.fee.entity.*;
import com.bluemoon.fee.repository.*;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PeriodServiceTest {

    private DotThuRepository dotRepo;
    private ThongBaoThuRepository tbRepo;
    private KhoanPhaiThuRepository kptRepo;
    private HoGiaDinhQueryService hoQuery;
    private DebtQueryService debt;
    private PeriodService service;

    @BeforeEach
    void setUp() {
        dotRepo = mock(DotThuRepository.class);
        tbRepo = mock(ThongBaoThuRepository.class);
        kptRepo = mock(KhoanPhaiThuRepository.class);
        LoaiKhoanThuRepository loaiRepo = mock(LoaiKhoanThuRepository.class);
        hoQuery = mock(HoGiaDinhQueryService.class);
        debt = mock(DebtQueryService.class);
        CurrentUserService user = mock(CurrentUserService.class);

        DotThu dot = new DotThu();
        dot.setMaDT("DT202610");
        dot.setLoaiDot("THU_PHI_THANG");
        dot.setKyThu("10/2026");
        dot.setNam(2026);
        dot.setThang(10);
        dot.setTrangThai("DANG_MO");
        dot.setHanNop(LocalDate.of(2026, 10, 20));
        when(dotRepo.findById("DT202610")).thenReturn(Optional.of(dot));
        when(loaiRepo.findByTrangThaiAndLoaiThuAndChuKyThu("HOAT_DONG", "BAT_BUOC", "HANG_THANG"))
                .thenReturn(List.of(loai("LKT_DV", "2500"), loai("LKT_QL", "7000")));
        when(tbRepo.findMaHGDByDotThu("DT202610")).thenReturn(Set.of());
        when(debt.noTheoHoTruocKy(2026, 10)).thenReturn(Map.of());
        when(hoQuery.findAllHoDangO()).thenReturn(List.of(
                new HoDangOResponse("HGD1", "Hộ A", "A101", "A101", 1, new BigDecimal("100"), null, null)));
        when(user.getMaTV()).thenReturn("BQT002");

        service = new PeriodService(dotRepo, tbRepo, kptRepo, loaiRepo, hoQuery, debt,
                new PriceService(), new FeeCalculatorRegistry(List.of(new AreaFeeCalculator())), user);
    }

    private LoaiKhoanThu loai(String ma, String gia) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setMaLKT(ma);
        l.setTenLKT(ma);
        l.setCachTinh("THEO_DIEN_TICH");
        l.setDonGia(new BigDecimal(gia));
        return l;
    }

    @Test
    void viDuDe_950k_haiDong() {
        GenerateResultResponse r = service.generate("DT202610");
        ArgumentCaptor<ThongBaoThu> cap = ArgumentCaptor.forClass(ThongBaoThu.class);
        verify(tbRepo).save(cap.capture());
        assertEquals(0, new BigDecimal("950000").compareTo(cap.getValue().getTongSoTien()));
        assertEquals(1, r.soHoTaoMoi());
        verify(kptRepo).saveAll(argThat(c -> ((Collection<?>) c).size() == 2));
    }

    @Test
    void coNoCu150k_tong1_100k_vaVanChiHaiDongKhoanPhaiThu() {
        when(debt.noTheoHoTruocKy(2026, 10)).thenReturn(Map.of("HGD1", new BigDecimal("150000")));
        service.generate("DT202610");
        ArgumentCaptor<ThongBaoThu> cap = ArgumentCaptor.forClass(ThongBaoThu.class);
        verify(tbRepo).save(cap.capture());
        assertEquals(0, new BigDecimal("1100000").compareTo(cap.getValue().getTongSoTien()));
        assertEquals(0, new BigDecimal("150000").compareTo(cap.getValue().getNoCuTonDong()));
        verify(kptRepo).saveAll(argThat(c -> ((Collection<?>) c).size() == 2)); // nợ cũ không thành dòng mới
    }

    @Test
    void hoDaCoThongBao_biBoQua_chayLaiKhongTrung() {
        when(tbRepo.findMaHGDByDotThu("DT202610")).thenReturn(Set.of("HGD1"));
        GenerateResultResponse r = service.generate("DT202610");
        assertEquals(0, r.soHoTaoMoi());
        assertEquals(1, r.soHoBoQua());
        verify(tbRepo, never()).save(any());
    }

    @Test
    void preview_khongGhiDB() {
        GenerateResultResponse r = service.preview("DT202610");
        assertEquals(0, new BigDecimal("950000").compareTo(r.tongPhaiThu()));
        verify(tbRepo, never()).save(any());
        verify(kptRepo, never()).saveAll(any());
    }

    @Test
    void list_traDanhSachKyThuPhiThang() {
        DotThu d = new DotThu();
        d.setMaDT("DT202612");
        d.setTenDotThu("Đợt thu phí tháng 12/2026");
        d.setLoaiDot("THU_PHI_THANG");
        d.setKyThu("12/2026");
        d.setThang(12);
        d.setNam(2026);
        when(kptRepo.findMaDTWithPayments()).thenReturn(Set.of());
        when(dotRepo.findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG")).thenReturn(List.of(d));

        var list = service.list();
        assertEquals(1, list.size());
        assertEquals("DT202612", list.get(0).maDT());
        assertFalse(list.get(0).coThanhToan());
    }

    @Test
    void phatHanhDotChuaMo_chuyenTrangThaiSangDangMo() {
        DotThu dot12 = new DotThu();
        dot12.setMaDT("DT202612");
        dot12.setLoaiDot("THU_PHI_THANG");
        dot12.setKyThu("12/2026");
        dot12.setNam(2026);
        dot12.setThang(12);
        dot12.setTrangThai("CHUA_MO");
        dot12.setHanNop(LocalDate.of(2026, 12, 20));
        when(dotRepo.findById("DT202612")).thenReturn(Optional.of(dot12));
        when(tbRepo.findMaHGDByDotThu("DT202612")).thenReturn(Set.of());
        when(debt.noTheoHoTruocKy(2026, 12)).thenReturn(Map.of());

        GenerateResultResponse r = service.generate("DT202612");
        assertEquals(1, r.soHoTaoMoi());
        assertEquals("DANG_MO", dot12.getTrangThai());
        verify(dotRepo).save(dot12);
        verify(debt).noTheoHoTruocKy(2026, 12);
    }

    @Test
    void xoaKyThuChuaCoThanhToanThanhCong() {
        when(kptRepo.existsByThongBaoThu_DotThu_MaDTAndDaThanhToanGreaterThan("DT202610", BigDecimal.ZERO))
                .thenReturn(false);
        when(kptRepo.existsPaymentDetailByDotThu("DT202610")).thenReturn(false);

        service.delete("DT202610");

        verify(kptRepo).deleteByDotThu("DT202610");
        verify(tbRepo).deleteByDotThu("DT202610");
        verify(dotRepo).delete(any(DotThu.class));
    }

    @Test
    void xoaKyThuDaKhoaHoacCoThanhToanBiTuChoi() {
        DotThu locked = new DotThu();
        locked.setMaDT("DT202609");
        locked.setLoaiDot("THU_PHI_THANG");
        locked.setKyThu("09/2026");
        locked.setTrangThai("DA_KHOA");
        when(dotRepo.findById("DT202609")).thenReturn(Optional.of(locked));

        assertThrows(BusinessException.class, () -> service.delete("DT202609"));
        verify(dotRepo, never()).delete(any());

        when(kptRepo.existsByThongBaoThu_DotThu_MaDTAndDaThanhToanGreaterThan("DT202610", BigDecimal.ZERO))
                .thenReturn(true);
        assertThrows(BusinessException.class, () -> service.delete("DT202610"));
        verify(dotRepo, never()).delete(any());
    }

    @Test
    void khoaVaMoKhoaKyThuThanhCong() {
        when(dotRepo.save(any(DotThu.class))).thenAnswer(inv -> inv.getArgument(0));
        when(kptRepo.existsByThongBaoThu_DotThu_MaDTAndDaThanhToanGreaterThan("DT202610", BigDecimal.ZERO))
                .thenReturn(false);
        when(kptRepo.existsPaymentDetailByDotThu("DT202610")).thenReturn(false);

        var locked = service.setLocked("DT202610", true);
        assertEquals("DA_KHOA", locked.trangThai());

        var unlocked = service.setLocked("DT202610", false);
        assertEquals("DANG_MO", unlocked.trangThai());
    }
}