package com.bluemoon.payment.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.payment.dto.CollectPaymentRequest;
import com.bluemoon.payment.dto.DongGopItem;
import com.bluemoon.payment.dto.PaymentPreviewResponse;
import com.bluemoon.payment.dto.PaymentResponse;
import com.bluemoon.payment.dto.PreviewPaymentRequest;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class PaymentServiceTest {

    private final HoGiaDinhQueryService hoService = mock(HoGiaDinhQueryService.class);
    private final KhoanPhaiThuRepository kptRepo = mock(KhoanPhaiThuRepository.class);
    private final ThanhToanRepository ttRepo = mock(ThanhToanRepository.class);
    private final ChiTietThanhToanRepository ctRepo = mock(ChiTietThanhToanRepository.class);
    private final DotThuRepository dotThuRepo = mock(DotThuRepository.class);
    private final DongGopRepository ggRepo = mock(DongGopRepository.class);
    private final CurrentUserService currentUser = mock(CurrentUserService.class);
    private final PaymentService service =
            new PaymentService(hoService, kptRepo, ttRepo, ctRepo, dotThuRepo, ggRepo, currentUser);

    private ThongBaoThu tb9, tb10;
    private KhoanPhaiThu k1, k2, k3;   // k1: T9 QL 150k | k2: T10 DV 250k | k3: T10 QL 700k

    private static BigDecimal bd(String s) { return new BigDecimal(s); }

    private static LoaiKhoanThu loai(String ten, int thuTu) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setTenLKT(ten);
        l.setLoaiThu("BAT_BUOC");
        l.setThuTuGachNo(thuTu);
        return l;
    }

    private static ThongBaoThu tb(String ma, int thang) {
        DotThu d = new DotThu();
        d.setMaDT("DT2026" + thang);
        d.setKyThu(String.format("%02d/2026", thang));
        d.setNam(2026);
        d.setThang(thang);
        ThongBaoThu t = new ThongBaoThu();
        t.setMaTB(ma);
        t.setDotThu(d);
        t.setMaHGD("HGD001");
        t.setTrangThai("CHUA_THANH_TOAN");
        return t;
    }

    private static KhoanPhaiThu kpt(long id, ThongBaoThu tb, LoaiKhoanThu l, String thanhTien) {
        KhoanPhaiThu k = new KhoanPhaiThu();
        k.setMaKPT(id);
        k.setThongBaoThu(tb);
        k.setLoaiKhoanThu(l);
        k.setThanhTien(bd(thanhTien));
        k.setDaThanhToan(BigDecimal.ZERO);
        k.setTrangThai("CHUA_NOP");
        k.setMoTa(l.getTenLKT());
        return k;
    }

    @BeforeEach
    void setUp() {
        LoaiKhoanThu dv = loai("Phí dịch vụ", 1), ql = loai("Phí quản lý", 2);
        tb9 = tb("TB9", 9);
        tb10 = tb("TB10", 10);
        k1 = kpt(1, tb9, ql, "150000");
        k2 = kpt(2, tb10, dv, "250000");
        k3 = kpt(3, tb10, ql, "700000");

        when(hoService.findHoByMaHGD("HGD001")).thenReturn(new HoInfoResponse(
                "HGD001", "Hộ A", "DANG_O", "CH0501", "501", 5, bd("100"), "A", "0912345671"));
        when(currentUser.getMaTV()).thenReturn("BQT002");
        // Cố ý trả sai thứ tự để kiểm tra service tự sắp xếp
        when(kptRepo.findConNoByHoForUpdate("HGD001")).thenReturn(List.of(k3, k2, k1));
        when(kptRepo.findConNoByHo("HGD001")).thenReturn(List.of(k3, k2, k1));
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB9")).thenReturn(List.of(k1));
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB10")).thenReturn(List.of(k2, k3));
        when(ttRepo.countByMaTTStartingWith(anyString())).thenReturn(0L);
        when(ttRepo.existsById(anyString())).thenReturn(false);
        when(ttRepo.saveAndFlush(any(ThanhToan.class))).thenAnswer(i -> i.getArgument(0));
    }

    private CollectPaymentRequest thu(String soTien) {
        return new CollectPaymentRequest("HGD001", bd(soTien), null, "TIEN_MAT", null);
    }

    private CollectPaymentRequest thuVaGop(String phi, DongGopItem... gop) {
        return new CollectPaymentRequest("HGD001", bd(phi), List.of(gop), "TIEN_MAT", null);
    }

    private DotThu quy(String ma, String loaiDot, String trangThai, LocalDate batDau) {
        DotThu d = new DotThu();
        d.setMaDT(ma);
        d.setTenDotThu("Quỹ " + ma);
        d.setLoaiDot(loaiDot);
        d.setTrangThai(trangThai);
        d.setNgayBatDau(batDau);
        when(dotThuRepo.findById(ma)).thenReturn(Optional.of(d));
        return d;
    }

    @Test
    void thu600k_trenNo1m1_noCuNhatTruoc_conNo500k() {
        PaymentResponse r = service.collect(thu("600000"));

        // T9 QL 150k đủ, T10 DV 250k đủ, T10 QL gạch 200k
        assertEquals(3, r.cacDong().size());
        assertEquals(1L, r.cacDong().get(0).maKPT());
        assertEquals(2L, r.cacDong().get(1).maKPT());
        assertEquals(3L, r.cacDong().get(2).maKPT());
        assertEquals(0, bd("200000").compareTo(r.cacDong().get(2).soTienGach()));
        assertEquals(0, bd("500000").compareTo(r.noConLaiSauThu()));

        assertEquals("DA_NOP", k1.getTrangThai());
        assertEquals("DA_NOP", k2.getTrangThai());
        assertEquals("CHUA_NOP", k3.getTrangThai());
        assertEquals(0, bd("200000").compareTo(k3.getDaThanhToan()));

        // Thông báo kỳ CŨ cũng đổi trạng thái
        assertEquals("DA_THANH_TOAN", tb9.getTrangThai());
        assertEquals("CON_THIEU", tb10.getTrangThai());

        ArgumentCaptor<ThanhToan> tt = ArgumentCaptor.forClass(ThanhToan.class);
        verify(ttRepo).saveAndFlush(tt.capture());
        assertEquals(0, bd("600000").compareTo(tt.getValue().getSoTien()));
        assertEquals("BQT002", tt.getValue().getMaNguoiXacNhan());
        assertTrue(tt.getValue().getMaTT().matches("TT\\d{8}_01"));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ChiTietThanhToan>> ct =
                (ArgumentCaptor<List<ChiTietThanhToan>>) (ArgumentCaptor<?>) ArgumentCaptor.forClass(List.class);
        verify(ctRepo).saveAll(ct.capture());
        BigDecimal tong = ct.getValue().stream().map(ChiTietThanhToan::getSoTienTra)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, bd("600000").compareTo(tong));
    }

    @Test
    void thuDuTongNo_tatCaThongBaoDaThanhToan() {
        PaymentResponse r = service.collect(thu("1100000"));
        assertEquals(0, BigDecimal.ZERO.compareTo(r.noConLaiSauThu()));
        assertEquals("DA_THANH_TOAN", tb9.getTrangThai());
        assertEquals("DA_THANH_TOAN", tb10.getTrangThai());
    }

    @Test
    void thuDu_biTuChoi_khongGhiGi() {
        assertThrows(BusinessException.class, () -> service.collect(thu("1100001")));
        verify(ttRepo, never()).saveAndFlush(any());
        verify(ctRepo, never()).saveAll(any());
        assertEquals(0, BigDecimal.ZERO.compareTo(k1.getDaThanhToan()));
    }

    @Test
    void soTienLe_biTuChoi() {
        assertThrows(BusinessException.class, () -> service.collect(thu("1000.5")));
    }

    @Test
    void preview_khongGhiDB_vaKhongDoiDuLieu() {
        PaymentPreviewResponse r = service.preview(new PreviewPaymentRequest("HGD001", bd("600000")));

        assertEquals(0, bd("1100000").compareTo(r.tongNoTruoc()));
        assertEquals(0, bd("500000").compareTo(r.tongNoSau()));
        assertEquals(3, r.cacDong().size());
        verify(ttRepo, never()).saveAndFlush(any());
        verify(ctRepo, never()).saveAll(any());
        verify(kptRepo, never()).findConNoByHoForUpdate(anyString());
        assertEquals(0, BigDecimal.ZERO.compareTo(k1.getDaThanhToan()));
        assertEquals("CHUA_THANH_TOAN", tb9.getTrangThai());
    }

    @Test
    void chiGopQuy_khongGachNo_noKhongDoi() {
        quy("Q1", "DONG_GOP", "DANG_MO", LocalDate.now().minusDays(1));
        PaymentResponse r = service.collect(thuVaGop("0", new DongGopItem("Q1", bd("100000"))));

        assertEquals(0, bd("100000").compareTo(r.soTien()));
        assertEquals(0, bd("1100000").compareTo(r.noConLaiSauThu()));   // nợ không đổi
        assertTrue(r.cacDong().isEmpty());
        assertEquals(0, BigDecimal.ZERO.compareTo(k1.getDaThanhToan()));
        verify(ggRepo).saveAll(any());
    }

    @Test
    void thuPhiVaGop_soTienPhieuLaTongHai() {
        quy("Q1", "DONG_GOP", "CHUA_MO", LocalDate.now());   // CHUA_MO vẫn góp được
        PaymentResponse r = service.collect(thuVaGop("600000", new DongGopItem("Q1", bd("100000"))));

        assertEquals(0, bd("700000").compareTo(r.soTien()));
        assertEquals(0, bd("600000").compareTo(r.soTienPhi()));
        assertEquals(0, bd("100000").compareTo(r.tongDongGop()));
        assertEquals(0, bd("500000").compareTo(r.noConLaiSauThu()));
        assertEquals(1, r.dongGop().size());
    }

    @Test
    void quyDaKhoa_biTuChoi() {
        quy("Q1", "DONG_GOP", "DA_KHOA", LocalDate.now().minusDays(30));
        assertThrows(BusinessException.class,
                () -> service.collect(thuVaGop("0", new DongGopItem("Q1", bd("1000")))));
        verify(ttRepo, never()).saveAndFlush(any());
    }

    @Test
    void quyChuaDenNgay_biTuChoi() {
        quy("Q1", "DONG_GOP", "DANG_MO", LocalDate.now().plusDays(1));
        assertThrows(BusinessException.class,
                () -> service.collect(thuVaGop("0", new DongGopItem("Q1", bd("1000")))));
    }

    @Test
    void dotThuPhiThang_khongPhaiQuy_biTuChoi() {
        quy("T10", "THU_PHI_THANG", "DANG_MO", LocalDate.now().minusDays(30));
        assertThrows(BusinessException.class,
                () -> service.collect(thuVaGop("0", new DongGopItem("T10", bd("1000")))));
    }

    @Test
    void hoDaChuyenDi_khongGopQuyDuoc() {
        when(hoService.findHoByMaHGD("HGD001")).thenReturn(new HoInfoResponse(
                "HGD001", "Hộ A", "DA_CHUYEN_DI", "CH0501", "501", 5, bd("100"), null, null));
        quy("Q1", "DONG_GOP", "DANG_MO", LocalDate.now().minusDays(1));
        assertThrows(BusinessException.class,
                () -> service.collect(thuVaGop("0", new DongGopItem("Q1", bd("1000")))));
    }

    @Test
    void gopTrungDot_biTuChoi() {
        quy("Q1", "DONG_GOP", "DANG_MO", LocalDate.now().minusDays(1));
        assertThrows(BusinessException.class, () -> service.collect(
                thuVaGop("0", new DongGopItem("Q1", bd("1000")), new DongGopItem("Q1", bd("2000")))));
    }

    @Test
    void tongBang0_biTuChoi() {
        assertThrows(BusinessException.class, () -> service.collect(thu("0")));
    }

    @Test
    void gachNoV2_dungThuTuDichVu_QuanLy_XeMay_OTo_Dien_Nuoc_Internet() {
        ThongBaoThu tb12 = tb("TB12", 12);
        KhoanPhaiThu dv = kpt(101, tb12, loai("Phí dịch vụ", 1), "100000");
        KhoanPhaiThu ql = kpt(102, tb12, loai("Phí quản lý", 2), "100000");
        KhoanPhaiThu xm = kpt(103, tb12, loai("Phí gửi xe máy", 3), "70000");
        KhoanPhaiThu oto = kpt(104, tb12, loai("Phí gửi ô tô", 4), "1200000");
        KhoanPhaiThu dien = kpt(105, tb12, loai("Tiền điện thu hộ", 5), "350000");
        KhoanPhaiThu nuoc = kpt(106, tb12, loai("Tiền nước thu hộ", 6), "120000");
        KhoanPhaiThu net = kpt(107, tb12, loai("Tiền internet thu hộ", 7), "220000");

        // Cố ý đảo lộn thứ tự trả về từ DB
        List<KhoanPhaiThu> shuffled = List.of(net, dien, oto, dv, nuoc, xm, ql);
        when(kptRepo.findConNoByHoForUpdate("HGD001")).thenReturn(shuffled);
        when(kptRepo.findByThongBaoThu_MaTBOrderByMaKPTAsc("TB12")).thenReturn(shuffled);

        // Nộp 1.900.000 đ -> trả đủ DV(100k)+QL(100k)+XM(70k)+OTO(1200k)+DIEN(350k) = 1.820.000,
        // còn 80.000 gạch vào NUOC (còn nợ 40.000), INTERNET chưa đụng tới (còn nợ 220.000).
        PaymentResponse r = service.collect(thu("1900000"));

        assertEquals(6, r.cacDong().size());
        assertEquals(101L, r.cacDong().get(0).maKPT());
        assertEquals(102L, r.cacDong().get(1).maKPT());
        assertEquals(103L, r.cacDong().get(2).maKPT());
        assertEquals(104L, r.cacDong().get(3).maKPT());
        assertEquals(105L, r.cacDong().get(4).maKPT());
        assertEquals(106L, r.cacDong().get(5).maKPT());
        assertEquals(0, bd("80000").compareTo(r.cacDong().get(5).soTienGach()));
        assertEquals(0, bd("40000").compareTo(r.cacDong().get(5).conNoSau()));
        assertEquals(0, bd("260000").compareTo(r.noConLaiSauThu()));
        assertEquals("CON_THIEU", tb12.getTrangThai());
    }
}