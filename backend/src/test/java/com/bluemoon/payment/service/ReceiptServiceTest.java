package com.bluemoon.payment.service;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.payment.dto.ReceiptData;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.DongGop;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ReceiptServiceTest {

    private final ThanhToanRepository ttRepo = mock(ThanhToanRepository.class);
    private final ChiTietThanhToanRepository ctRepo = mock(ChiTietThanhToanRepository.class);
    private final DongGopRepository ggRepo = mock(DongGopRepository.class);
    private final KhoanPhaiThuRepository kptRepo = mock(KhoanPhaiThuRepository.class);
    private final DotThuRepository dotRepo = mock(DotThuRepository.class);
    private final ThanhVienBQTRepository tvRepo = mock(ThanhVienBQTRepository.class);
    private final HoGiaDinhQueryService hoService = mock(HoGiaDinhQueryService.class);
    private final PhuongTienRepository ptRepo = mock(PhuongTienRepository.class);
    private final ReceiptService service =
            new ReceiptService(ttRepo, ctRepo, ggRepo, kptRepo, dotRepo, tvRepo, hoService, ptRepo);

    private static BigDecimal bd(String s) { return new BigDecimal(s); }

    private static KhoanPhaiThu kpt(long id, int thang, String tenKhoan) {
        DotThu d = new DotThu();
        d.setNam(2026);
        d.setThang(thang);
        d.setKyThu(String.format("%02d/2026", thang));
        ThongBaoThu tb = new ThongBaoThu();
        tb.setDotThu(d);
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setTenLKT(tenKhoan);
        KhoanPhaiThu k = new KhoanPhaiThu();
        k.setMaKPT(id);
        k.setThongBaoThu(tb);
        k.setLoaiKhoanThu(l);
        return k;
    }

    @Test
    void dungDuLieu_dongSapTheoKyCuTruoc_tongKhop() {
        ThanhToan tt = new ThanhToan();
        tt.setMaTT("TT1");
        tt.setMaHGD("HGD001");
        tt.setMaNguoiXacNhan("BQT004");
        tt.setNgayNop(LocalDateTime.of(2026, 12, 9, 9, 0));
        tt.setSoTien(bd("800000"));
        tt.setHinhThucTT("TIEN_MAT");
        tt.setNoConLaiSauThu(bd("300000"));
        when(ttRepo.findById("TT1")).thenReturn(Optional.of(tt));
        when(hoService.findHoByMaHGD("HGD001")).thenReturn(new HoInfoResponse(
                "HGD001", "Hộ A", "DANG_O", "CH0501", "501", 5, bd("65"), "A", "0912345671"));
        ThanhVienBQT tv = new ThanhVienBQT();
        tv.setHoTen("Phạm Thu Hương");
        when(tvRepo.findById("BQT004")).thenReturn(Optional.of(tv));

        // Cố ý trả chi tiết kỳ mới trước kỳ cũ để kiểm tra sắp xếp
        when(ctRepo.findById_MaTT("TT1")).thenReturn(List.of(
                new ChiTietThanhToan("TT1", 2L, bd("400000")),
                new ChiTietThanhToan("TT1", 1L, bd("300000"))));
        when(kptRepo.findAllById(any())).thenReturn(List.of(kpt(1L, 9, "Phí quản lý"), kpt(2L, 10, "Phí dịch vụ")));

        DongGop g = new DongGop();
        g.setMaDT("Q1");
        g.setSoTien(bd("100000"));
        when(ggRepo.findByMaTT("TT1")).thenReturn(List.of(g));
        DotThu quy = new DotThu();
        quy.setMaDT("Q1");
        quy.setTenDotThu("Quà Tết nghĩa tình");
        when(dotRepo.findAllById(any())).thenReturn(List.of(quy));

        ReceiptData r = service.getReceiptData("TT1");

        assertEquals("Phạm Thu Hương", r.tenNguoiThu());
        assertEquals(2, r.cacDong().size());
        assertEquals("09/2026", r.cacDong().get(0).kyThu());
        assertEquals("10/2026", r.cacDong().get(1).kyThu());
        assertEquals(0, bd("700000").compareTo(r.tongPhi()));
        assertEquals(0, bd("100000").compareTo(r.tongGop()));
        assertEquals(0, bd("800000").compareTo(r.soTien()));
        assertEquals("Quà Tết nghĩa tình", r.dongGop().get(0).tenDotThu());
    }

    @Test
    void khongCoPhieu_404() {
        when(ttRepo.findById("TT999")).thenReturn(Optional.empty());
        assertThrows(NotFoundException.class, () -> service.getReceiptData("TT999"));
    }

    @Test
    void dungDuLieu_ganBienSoXeVaChiTietDichVuThuHo() {
        ThanhToan tt = new ThanhToan();
        tt.setMaTT("TT_V2");
        tt.setMaHGD("HGD001");
        tt.setMaNguoiXacNhan("BQT004");
        tt.setNgayNop(LocalDateTime.of(2026, 12, 11, 10, 0));
        tt.setSoTien(bd("1620000"));
        tt.setHinhThucTT("CHUYEN_KHOAN");
        tt.setNoConLaiSauThu(BigDecimal.ZERO);
        when(ttRepo.findById("TT_V2")).thenReturn(Optional.of(tt));
        when(hoService.findHoByMaHGD("HGD001")).thenReturn(new HoInfoResponse(
                "HGD001", "Hộ ông Hiếu", "DANG_O", "CH0501", "501", 5, bd("65.5"), "Phạm Tuấn Hiếu", "0912345671"));
        when(tvRepo.findById("BQT004")).thenReturn(Optional.empty());

        KhoanPhaiThu xm = kpt(10L, 12, "Phí gửi xe máy");
        xm.getLoaiKhoanThu().setCachTinh("THEO_PHUONG_TIEN");
        xm.getLoaiKhoanThu().setThuTuGachNo(3);
        xm.setMaPhuongTien("PT001");

        KhoanPhaiThu oto = kpt(11L, 12, "Phí gửi ô tô");
        oto.getLoaiKhoanThu().setCachTinh("THEO_PHUONG_TIEN");
        oto.getLoaiKhoanThu().setThuTuGachNo(4);
        oto.setMaPhuongTien("PT002");

        KhoanPhaiThu dien = kpt(12L, 12, "Tiền điện thu hộ");
        dien.getLoaiKhoanThu().setCachTinh("THU_HO");
        dien.getLoaiKhoanThu().setThuTuGachNo(5);
        dien.setMoTa("Tiền điện thu hộ (140 kWh) tháng 12/2026");

        KhoanPhaiThu nuoc = kpt(13L, 12, "Tiền nước thu hộ");
        nuoc.getLoaiKhoanThu().setCachTinh("THU_HO");
        nuoc.getLoaiKhoanThu().setThuTuGachNo(6);
        nuoc.setMoTa("Tiền nước thu hộ tháng 12/2026");

        PhuongTien pt1 = new PhuongTien();
        pt1.setMaPhuongTien("PT001");
        pt1.setBienSoXe("29B1-123.45");
        PhuongTien pt2 = new PhuongTien();
        pt2.setMaPhuongTien("PT002");
        pt2.setBienSoXe("29A-678.90");

        when(ctRepo.findById_MaTT("TT_V2")).thenReturn(List.of(
                new ChiTietThanhToan("TT_V2", 13L, bd("120000")),
                new ChiTietThanhToan("TT_V2", 12L, bd("350000")),
                new ChiTietThanhToan("TT_V2", 11L, bd("1200000")),
                new ChiTietThanhToan("TT_V2", 10L, bd("70000"))
        ));
        when(kptRepo.findAllById(any())).thenReturn(List.of(nuoc, dien, oto, xm));
        when(ptRepo.findAllById(any())).thenReturn(List.of(pt1, pt2));
        when(ggRepo.findByMaTT("TT_V2")).thenReturn(List.of());

        ReceiptData r = service.getReceiptData("TT_V2");

        assertEquals(4, r.cacDong().size());
        // Sắp đúng theo ThuTuGachNo: xe máy (3) -> ô tô (4) -> điện (5) -> nước (6)
        assertEquals("29B1-123.45", r.cacDong().get(0).bienSoXe());
        assertFalse(r.cacDong().get(0).laThuHo());
        assertEquals("29A-678.90", r.cacDong().get(1).bienSoXe());
        assertTrue(r.cacDong().get(2).laThuHo());
        assertEquals("140 kWh", r.cacDong().get(2).chiTiet());
        // Dòng nước không có ghi chú bổ sung -> chiTiet null để tránh lặp chữ trên PDF
        assertTrue(r.cacDong().get(3).laThuHo());
        assertNull(r.cacDong().get(3).chiTiet());
    }
}