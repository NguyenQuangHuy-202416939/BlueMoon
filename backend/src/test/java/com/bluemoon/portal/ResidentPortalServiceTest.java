package com.bluemoon.portal;

import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.NoticeRow;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.service.NoticeService;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.payment.service.DebtLookupService;
import com.bluemoon.payment.service.ReceiptService;
import com.bluemoon.portal.service.ResidentPortalService;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ResidentPortalServiceTest {

    private TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private ThongBaoThuRepository thongBaoThuRepository;
    private KhoanPhaiThuRepository khoanPhaiThuRepository;
    private ThanhToanRepository thanhToanRepository;
    private ChiTietThanhToanRepository chiTietThanhToanRepository;
    private DongGopRepository dongGopRepository;
    private NoticeService noticeService;
    private ReceiptService receiptService;
    private ResidentPortalService service;

    @BeforeEach
    void setUp() {
        taiKhoanCuDanRepository = mock(TaiKhoanCuDanRepository.class);
        thongBaoThuRepository = mock(ThongBaoThuRepository.class);
        khoanPhaiThuRepository = mock(KhoanPhaiThuRepository.class);
        thanhToanRepository = mock(ThanhToanRepository.class);
        chiTietThanhToanRepository = mock(ChiTietThanhToanRepository.class);
        dongGopRepository = mock(DongGopRepository.class);
        noticeService = mock(NoticeService.class);
        receiptService = mock(ReceiptService.class);

        service = new ResidentPortalService(
                taiKhoanCuDanRepository,
                mock(HoGiaDinhRepository.class),
                mock(NhanKhauHoGiaDinhRepository.class),
                mock(PhuongTienRepository.class),
                mock(TamTruTamVangRepository.class),
                thongBaoThuRepository,
                khoanPhaiThuRepository,
                thanhToanRepository,
                chiTietThanhToanRepository,
                dongGopRepository,
                mock(DotThuRepository.class),
                mock(ThanhVienBQTRepository.class),
                mock(DebtLookupService.class),
                noticeService,
                receiptService
        );

        TaiKhoanCuDan tk = new TaiKhoanCuDan();
        tk.setMaTKCuDan("TKCD001");
        tk.setMaHGD("HGD001");
        tk.setTenDangNhap("cudan_501");
        when(taiKhoanCuDanRepository.findByTenDangNhap("cudan_501")).thenReturn(Optional.of(tk));
    }

    @Test
    void chanTruyCapThongBaoPhiCuaHoKhac() {
        NoticeRow otherRow = mock(NoticeRow.class);
        when(otherRow.getMaHGD()).thenReturn("HGD002");
        when(thongBaoThuRepository.findRowByMaTB("TB_11_HGD002")).thenReturn(Optional.of(otherRow));

        assertThrows(NotFoundException.class, () -> service.getBillDetail("cudan_501", "TB_11_HGD002"));
        verify(noticeService, never()).getDetail(any());
    }

    @Test
    void choPhepXemThongBaoPhiCuaChinhHoMinh() {
        NoticeRow ownRow = mock(NoticeRow.class);
        when(ownRow.getMaHGD()).thenReturn("HGD001");
        when(thongBaoThuRepository.findRowByMaTB("TB_11_HGD001")).thenReturn(Optional.of(ownRow));
        NoticeDetailResponse expected = mock(NoticeDetailResponse.class);
        when(noticeService.getDetail("TB_11_HGD001")).thenReturn(expected);

        assertSame(expected, service.getBillDetail("cudan_501", "TB_11_HGD001"));
    }

    @Test
    void chanTaiPhieuThuPdfCuaHoKhac() {
        ThanhToan otherPayment = new ThanhToan();
        otherPayment.setMaTT("TT20261110_02");
        otherPayment.setMaHGD("HGD002");
        otherPayment.setTrangThai("HIEU_LUC");
        when(thanhToanRepository.findById("TT20261110_02")).thenReturn(Optional.of(otherPayment));

        assertThrows(NotFoundException.class, () -> service.generateReceiptPdf("cudan_501", "TT20261110_02"));
        verify(receiptService, never()).generatePdf(any());
    }

    @Test
    void choPhepTaiPhieuThuPdfCuaChinhHoMinh() {
        ThanhToan ownPayment = new ThanhToan();
        ownPayment.setMaTT("TT20261110_01");
        ownPayment.setMaHGD("HGD001");
        ownPayment.setTrangThai("HIEU_LUC");
        when(thanhToanRepository.findById("TT20261110_01")).thenReturn(Optional.of(ownPayment));
        byte[] pdf = "%PDF-1.4".getBytes();
        when(receiptService.generatePdf("TT20261110_01")).thenReturn(pdf);

        assertArrayEquals(pdf, service.generateReceiptPdf("cudan_501", "TT20261110_01"));
    }

    @Test
    void lichSuThanhToanHienThiRoDotThuVaTinhDungNoSauThuCuaDotDangThu() {
        DotThu dt10 = new DotThu();
        dt10.setMaDT("DT202610");
        dt10.setKyThu("10/2026");
        dt10.setNam(2026);
        dt10.setThang(10);

        ThongBaoThu tb10 = new ThongBaoThu();
        tb10.setMaTB("TB_10_HGD001");
        tb10.setDotThu(dt10);

        LoaiKhoanThu lktDv = new LoaiKhoanThu();
        lktDv.setLoaiThu("BAT_BUOC");

        KhoanPhaiThu kpt10 = new KhoanPhaiThu();
        kpt10.setMaKPT(10L);
        kpt10.setThongBaoThu(tb10);
        kpt10.setLoaiKhoanThu(lktDv);
        kpt10.setThanhTien(new BigDecimal("1430000"));

        ThanhToan tt1 = new ThanhToan();
        tt1.setMaTT("TT20261012_01");
        tt1.setMaHGD("HGD001");
        tt1.setNgayNop(LocalDateTime.of(2026, 10, 12, 14, 15));
        tt1.setSoTien(new BigDecimal("500000"));
        tt1.setHinhThucTT("TIEN_MAT");
        tt1.setNoConLaiSauThu(null); // seed cũ có NULL

        ThanhToan tt2 = new ThanhToan();
        tt2.setMaTT("TT20261018_01");
        tt2.setMaHGD("HGD001");
        tt2.setNgayNop(LocalDateTime.of(2026, 10, 18, 16, 45));
        tt2.setSoTien(new BigDecimal("300000"));
        tt2.setHinhThucTT("TIEN_MAT");
        tt2.setNoConLaiSauThu(null);

        when(thanhToanRepository.findByMaHGDAndTrangThaiOrderByNgayNopDescMaTTDesc("HGD001", "HIEU_LUC"))
                .thenReturn(List.of(tt2, tt1));
        when(chiTietThanhToanRepository.findById_MaTTIn(any()))
                .thenReturn(List.of(
                        new ChiTietThanhToan("TT20261012_01", 10L, new BigDecimal("500000")),
                        new ChiTietThanhToan("TT20261018_01", 10L, new BigDecimal("300000"))
                ));
        when(dongGopRepository.findByMaTTIn(any())).thenReturn(List.of());
        when(khoanPhaiThuRepository.findByMaKPTInWithNoticeAndPeriod(any())).thenReturn(List.of(kpt10));
        when(khoanPhaiThuRepository.findByMaTBInWithType(any())).thenReturn(List.of(kpt10));

        var res = service.getPayments("cudan_501");

        assertEquals(2, res.thanhToan().size());
        // Mới nhất đứng đầu (TT20261018_01): 1.430k - 500k - 300k = 630k
        assertEquals("TT20261018_01", res.thanhToan().get(0).maTT());
        assertEquals("Kỳ 10/2026", res.thanhToan().get(0).dotThu());
        assertEquals(0, new BigDecimal("630000").compareTo(res.thanhToan().get(0).noConLaiSauThu()));
        // Cũ hơn (TT20261012_01): 1.430k - 500k = 930k
        assertEquals("TT20261012_01", res.thanhToan().get(1).maTT());
        assertEquals("Kỳ 10/2026", res.thanhToan().get(1).dotThu());
        assertEquals(0, new BigDecimal("930000").compareTo(res.thanhToan().get(1).noConLaiSauThu()));
    }
}
