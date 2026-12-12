package com.bluemoon.fee.service;

import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.NoticeRow;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageImpl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class NoticeServiceTest {

    private ThongBaoThuRepository tbRepo;
    private KhoanPhaiThuRepository kptRepo;
    private NoticeService service;

    @BeforeEach
    void setUp() {
        tbRepo = mock(ThongBaoThuRepository.class);
        kptRepo = mock(KhoanPhaiThuRepository.class);
        service = new NoticeService(tbRepo, kptRepo);
    }

    private NoticeRow row(String noCu) {
        NoticeRow r = mock(NoticeRow.class);
        when(r.getMaTB()).thenReturn("TB1");
        when(r.getNoCuTonDong()).thenReturn(new BigDecimal(noCu));
        return r;
    }

    private KhoanPhaiThu khoan(String moTa, String thanhTien) {
        KhoanPhaiThu k = new KhoanPhaiThu();
        k.setMoTa(moTa);
        k.setThanhTien(new BigDecimal(thanhTien));
        k.setDaThanhToan(BigDecimal.ZERO);
        return k;
    }

    @Test
    void chiTiet_coNoCu_ba_dong_trongDo_dongCuoiLaNoKyTruoc() {
        NoticeRow r = row("150000");
        when(tbRepo.findRowByMaTB("TB1")).thenReturn(Optional.of(r));
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB1"))
                .thenReturn(List.of(khoan("Phí dịch vụ", "250000"), khoan("Phí quản lý", "700000")));

        NoticeDetailResponse d = service.getDetail("TB1");

        assertEquals(3, d.cacDong().size());
        assertEquals("NO_KY_TRUOC", d.cacDong().get(2).loai());
        assertEquals(0, new BigDecimal("150000").compareTo(d.cacDong().get(2).thanhTien()));
    }

    @Test
    void chiTiet_khongNoCu_haiDong() {
        NoticeRow r = row("0");
        when(tbRepo.findRowByMaTB("TB1")).thenReturn(Optional.of(r));
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB1"))
                .thenReturn(List.of(khoan("Phí dịch vụ", "250000"), khoan("Phí quản lý", "700000")));
        assertEquals(2, service.getDetail("TB1").cacDong().size());
    }

    @Test
    void chiTiet_khongTonTai_404() {
        when(tbRepo.findRowByMaTB("X")).thenReturn(Optional.empty());
        assertThrows(NotFoundException.class, () -> service.getDetail("X"));
    }

    @Test
    void size_biChanToiDa100_vaToiThieu1() {
        when(tbRepo.searchNotices(any(), any(), any(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        service.search(null, null, null, -5, 1000);
        ArgumentCaptor<Pageable> cap = ArgumentCaptor.forClass(Pageable.class);
        verify(tbRepo).searchNotices(any(), any(), any(), cap.capture());
        assertEquals(100, cap.getValue().getPageSize());
        assertEquals(0, cap.getValue().getPageNumber());
    }

    @Test
    void chiTiet_traVeLichSuCacLanThuVaDoiChieuNoCuSauLap() {
        NoticeRow r = row("630000");
        when(r.getMaHGD()).thenReturn("HGD002");
        when(r.getNam()).thenReturn(2026);
        when(r.getThang()).thenReturn(11);
        when(r.getNgayLap()).thenReturn(LocalDate.of(2026, 11, 1));
        when(tbRepo.findRowByMaTB("TB_11_HGD002")).thenReturn(Optional.of(r));
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB_11_HGD002"))
                .thenReturn(List.of(khoan("Phí dịch vụ", "800000")));
        when(kptRepo.tongNoCuaHo("HGD002")).thenReturn(new BigDecimal("1860000"));
        when(kptRepo.tongNoTruocKyCuaHo("HGD002", 2026, 11)).thenReturn(new BigDecimal("430000"));
        when(kptRepo.findPaymentsByMaTB("TB_11_HGD002")).thenReturn(List.of());

        KhoanPhaiThuRepository.NoticePaymentRow priorPay = new KhoanPhaiThuRepository.NoticePaymentRow() {
            @Override public String getMaTT() { return "TT20261112_01"; }
            @Override public LocalDateTime getNgayNop() { return LocalDateTime.of(2026, 11, 12, 11, 20); }
            @Override public String getHinhThucTT() { return "Tiền mặt"; }
            @Override public String getGhiChu() { return "Nộp thêm trừ nợ cũ"; }
            @Override public String getKyThu() { return "10/2026"; }
            @Override public BigDecimal getSoTienGach() { return new BigDecimal("200000"); }
        };
        when(kptRepo.findPriorDebtPaymentsAfter("HGD002", 2026, 11, LocalDate.of(2026, 11, 1).atStartOfDay()))
                .thenReturn(List.of(priorPay));

        NoticeDetailResponse res = service.getDetail("TB_11_HGD002");

        assertEquals(0, new BigDecimal("200000").compareTo(res.daTraNoCuSauLap()));
        assertEquals(0, new BigDecimal("430000").compareTo(res.noCuConLaiHienTai()));
        assertEquals(1, res.lichSuThu().size());
        assertEquals("NO_KY_TRUOC", res.lichSuThu().get(0).phamVi());
        assertEquals("10/2026", res.lichSuThu().get(0).kyThuDuocTru());
        // Dòng Nợ kỳ trước phải hiển thị luôn số tiền đã trả cho nợ cũ (630k - 430k = 200k)
        assertEquals(0, new BigDecimal("200000").compareTo(res.cacDong().get(1).daThanhToan()));
    }

    @Test
    void chiTiet_sapXepCacDongTheoThuTuGachNo() {
        NoticeRow r = row("100000");
        when(tbRepo.findRowByMaTB("TB_SORT")).thenReturn(Optional.of(r));

        KhoanPhaiThu dien = khoanWithOrder(1L, "Tiền điện", "800000", 5);
        KhoanPhaiThu dv = khoanWithOrder(2L, "Phí dịch vụ", "800000", 1);
        KhoanPhaiThu internet = khoanWithOrder(3L, "Tiền internet", "500000", 7);
        KhoanPhaiThu nuoc = khoanWithOrder(4L, "Tiền nước", "500000", 6);
        KhoanPhaiThu ql = khoanWithOrder(5L, "Phí quản lý", "560000", 2);
        KhoanPhaiThu xe = khoanWithOrder(6L, "Phí gửi xe máy", "70000", 3);

        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB_SORT"))
                .thenReturn(List.of(dien, dv, internet, nuoc, ql, xe));

        NoticeDetailResponse res = service.getDetail("TB_SORT");

        assertEquals(List.of(
                "Phí dịch vụ",
                "Phí quản lý",
                "Phí gửi xe máy",
                "Tiền điện",
                "Tiền nước",
                "Tiền internet",
                "Nợ kỳ trước (tại thời điểm lập thông báo)"
        ), res.cacDong().stream().map(com.bluemoon.fee.dto.NoticeLineResponse::moTa).toList());
    }

    private KhoanPhaiThu khoanWithOrder(long maKPT, String moTa, String thanhTien, int thuTu) {
        KhoanPhaiThu k = khoan(moTa, thanhTien);
        k.setMaKPT(maKPT);
        LoaiKhoanThu lkt = new LoaiKhoanThu();
        lkt.setThuTuGachNo(thuTu);
        k.setLoaiKhoanThu(lkt);
        return k;
    }
}