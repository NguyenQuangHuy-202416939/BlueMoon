package com.bluemoon.portal;

import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.NoticeRow;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.service.NoticeService;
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

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ResidentPortalServiceTest {

    private TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private ThongBaoThuRepository thongBaoThuRepository;
    private ThanhToanRepository thanhToanRepository;
    private NoticeService noticeService;
    private ReceiptService receiptService;
    private ResidentPortalService service;

    @BeforeEach
    void setUp() {
        taiKhoanCuDanRepository = mock(TaiKhoanCuDanRepository.class);
        thongBaoThuRepository = mock(ThongBaoThuRepository.class);
        thanhToanRepository = mock(ThanhToanRepository.class);
        noticeService = mock(NoticeService.class);
        receiptService = mock(ReceiptService.class);

        service = new ResidentPortalService(
                taiKhoanCuDanRepository,
                mock(HoGiaDinhRepository.class),
                mock(NhanKhauHoGiaDinhRepository.class),
                mock(PhuongTienRepository.class),
                mock(TamTruTamVangRepository.class),
                thongBaoThuRepository,
                thanhToanRepository,
                mock(ChiTietThanhToanRepository.class),
                mock(DongGopRepository.class),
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
}
