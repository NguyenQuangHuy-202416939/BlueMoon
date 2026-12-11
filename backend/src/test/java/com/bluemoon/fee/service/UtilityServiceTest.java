package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.calculator.UtilityFeeCalculator;
import com.bluemoon.fee.dto.UtilityApplyResultResponse;
import com.bluemoon.fee.dto.UtilityBatchSaveRequest;
import com.bluemoon.fee.dto.UtilityBatchSaveRequest.UtilityEntryItemRequest;
import com.bluemoon.fee.dto.UtilityImportPreviewResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.entity.ThuHoHangThang;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.repository.ThuHoHangThangRepository;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UtilityServiceTest {

    private DotThuRepository dotRepo;
    private LoaiKhoanThuRepository lktRepo;
    private ThuHoHangThangRepository thuHoRepo;
    private ThongBaoThuRepository tbRepo;
    private KhoanPhaiThuRepository kptRepo;
    private CanHoRepository canHoRepo;
    private HoGiaDinhQueryService hoQuery;
    private CurrentUserService currentUser;
    private UtilityService service;

    private DotThu dot12;
    private LoaiKhoanThu lktDien;
    private LoaiKhoanThu lktNuoc;
    private LoaiKhoanThu lktInternet;

    @BeforeEach
    void setUp() {
        dotRepo = mock(DotThuRepository.class);
        lktRepo = mock(LoaiKhoanThuRepository.class);
        thuHoRepo = mock(ThuHoHangThangRepository.class);
        tbRepo = mock(ThongBaoThuRepository.class);
        kptRepo = mock(KhoanPhaiThuRepository.class);
        canHoRepo = mock(CanHoRepository.class);
        hoQuery = mock(HoGiaDinhQueryService.class);
        currentUser = mock(CurrentUserService.class);

        dot12 = new DotThu();
        dot12.setMaDT("DT202612");
        dot12.setLoaiDot("THU_PHI_THANG");
        dot12.setKyThu("12/2026");
        dot12.setNam(2026);
        dot12.setThang(12);
        dot12.setTrangThai("DANG_MO");
        when(dotRepo.findById("DT202612")).thenReturn(Optional.of(dot12));

        lktDien = loaiThuHo("LKT_DIEN", "Tiền điện thu hộ", 5);
        lktNuoc = loaiThuHo("LKT_NUOC", "Tiền nước thu hộ", 6);
        lktInternet = loaiThuHo("LKT_INTERNET", "Tiền internet thu hộ", 7);

        when(lktRepo.findByTrangThaiAndLoaiThuAndChuKyThu("HOAT_DONG", "BAT_BUOC", "HANG_THANG"))
                .thenReturn(List.of(lktDien, lktNuoc, lktInternet));
        when(currentUser.getMaTV()).thenReturn("BQT002");

        when(hoQuery.findAllHoDangO()).thenReturn(List.of(
                new HoDangOResponse("HGD001", "Hộ ông Hiếu", "CH0501", "501", 5, new BigDecimal("65.5"), "Hiếu", "0912345671")
        ));

        service = new UtilityService(dotRepo, lktRepo, thuHoRepo, tbRepo, kptRepo, canHoRepo, hoQuery, currentUser);
    }

    private static LoaiKhoanThu loaiThuHo(String ma, String ten, int thuTu) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setMaLKT(ma);
        l.setTenLKT(ten);
        l.setLoaiThu("BAT_BUOC");
        l.setCachTinh("THU_HO");
        l.setDonGia(BigDecimal.ZERO);
        l.setChuKyThu("HANG_THANG");
        l.setTrangThai("HOAT_DONG");
        l.setThuTuGachNo(thuTu);
        return l;
    }

    private static CanHo canHo(String ma, String so) {
        CanHo c = new CanHo();
        c.setMaCanHo(ma);
        c.setSoCanHo(so);
        return c;
    }

    @Test
    void previewImportCsv_baoLoiDongSaiMaCanVaSoTienAm() {
        when(canHoRepo.findAll()).thenReturn(List.of(
                canHo("CH0501", "501"),
                canHo("CH2002", "2002")
        ));

        String csv = """
                Mã căn,Loại dịch vụ,Số tiền,Ghi chú
                501,DIEN,350000,140 kWh
                CH0501,NUOC,120000,10 m3
                999,DIEN,100000,Ma can khong ton tai
                2002,INTERNET,200000,Can ho trong
                501,INTERNET,-50000,So tien am
                """;
        MockMultipartFile file = new MockMultipartFile(
                "file", "thuho.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));

        UtilityImportPreviewResponse preview = service.previewImport("DT202612", file);

        assertEquals(5, preview.totalRows());
        assertEquals(2, preview.validCount());
        assertEquals(3, preview.errorCount());

        assertTrue(preview.rows().get(0).valid());
        assertEquals("LKT_DIEN", preview.rows().get(0).maLKT());
        assertTrue(preview.rows().get(1).valid());
        assertEquals("LKT_NUOC", preview.rows().get(1).maLKT());

        assertFalse(preview.rows().get(2).valid());
        assertTrue(preview.rows().get(2).errorMessage().contains("không tồn tại"));

        assertFalse(preview.rows().get(3).valid());
        assertTrue(preview.rows().get(3).errorMessage().contains("không có hộ đang ở"));

        assertFalse(preview.rows().get(4).valid());
        assertTrue(preview.rows().get(4).errorMessage().contains("âm"));
    }

    @Test
    void previewImportExcel_docDuocXlsxChuan() throws Exception {
        when(canHoRepo.findAll()).thenReturn(List.of(canHo("CH0501", "501")));

        byte[] bytes;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("ThuHo");
            Row h = sheet.createRow(0);
            h.createCell(0).setCellValue("Mã căn");
            h.createCell(1).setCellValue("Loại dịch vụ");
            h.createCell(2).setCellValue("Số tiền");

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("501");
            r1.createCell(1).setCellValue("INTERNET");
            r1.createCell(2).setCellValue(220000);
            wb.write(out);
            bytes = out.toByteArray();
        }

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "thuho.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                bytes
        );

        UtilityImportPreviewResponse preview = service.previewImport("DT202612", file);
        assertEquals(1, preview.totalRows());
        assertEquals(1, preview.validCount());
        assertEquals("HGD001", preview.rows().get(0).maHGD());
        assertEquals("LKT_INTERNET", preview.rows().get(0).maLKT());
        assertEquals(0, new BigDecimal("220000").compareTo(preview.rows().get(0).soTien()));
    }

    @Test
    void applyToNotices_boSungVaoThongBaoDaTaoVaCapNhatTongTienTrangThai() {
        ThongBaoThu tb = new ThongBaoThu();
        tb.setMaTB("TB_DT202612_HGD001");
        tb.setDotThu(dot12);
        tb.setMaHGD("HGD001");
        tb.setTienPhatSinhKyNay(new BigDecimal("655000"));
        tb.setNoCuTonDong(new BigDecimal("100000"));
        tb.setTongSoTien(new BigDecimal("755000"));
        tb.setTrangThai("DA_THANH_TOAN");

        LoaiKhoanThu dv = new LoaiKhoanThu();
        dv.setMaLKT("LKT_DV");
        dv.setCachTinh("THEO_DIEN_TICH");

        KhoanPhaiThu existingDv = new KhoanPhaiThu();
        existingDv.setMaKPT(1L);
        existingDv.setThongBaoThu(tb);
        existingDv.setLoaiKhoanThu(dv);
        existingDv.setThanhTien(new BigDecimal("655000"));
        existingDv.setDaThanhToan(new BigDecimal("655000"));
        existingDv.setTrangThai("DA_NOP");

        ThuHoHangThang dienEntry = new ThuHoHangThang();
        dienEntry.setDotThu(dot12);
        dienEntry.setMaHGD("HGD001");
        dienEntry.setLoaiKhoanThu(lktDien);
        dienEntry.setSoTien(new BigDecimal("350000"));

        ThuHoHangThang nuocEntry = new ThuHoHangThang();
        nuocEntry.setDotThu(dot12);
        nuocEntry.setMaHGD("HGD001");
        nuocEntry.setLoaiKhoanThu(lktNuoc);
        nuocEntry.setSoTien(new BigDecimal("120000"));

        when(thuHoRepo.findByDotThuMaDT("DT202612")).thenReturn(List.of(dienEntry, nuocEntry));
        when(tbRepo.findByDotThu_MaDT("DT202612")).thenReturn(List.of(tb));
        when(kptRepo.findByDotThuMaDTWithNoticeAndType("DT202612")).thenReturn(List.of(existingDv));

        UtilityApplyResultResponse res = service.applyToNotices("DT202612");

        assertEquals(1, res.soThongBaoBoSung());
        assertEquals(2, res.soDongThemMoi());
        assertEquals(0, new BigDecimal("470000").compareTo(res.tongTienThuHoBoSung()));
        // 655000 + 350000 + 120000 = 1125000
        assertEquals(0, new BigDecimal("1125000").compareTo(tb.getTienPhatSinhKyNay()));
        assertEquals(0, new BigDecimal("1225000").compareTo(tb.getTongSoTien()));
        assertEquals("CON_THIEU", tb.getTrangThai());
        verify(kptRepo).saveAll(any());
        verify(tbRepo).save(tb);
    }

    @Test
    void saveBatch_chanSoTienAm() {
        when(thuHoRepo.findByDotThuMaDT("DT202612")).thenReturn(List.of());
        UtilityBatchSaveRequest req = new UtilityBatchSaveRequest(List.of(
                new UtilityEntryItemRequest("HGD001", "LKT_DIEN", new BigDecimal("-1000"), null)
        ));

        assertThrows(BusinessException.class, () -> service.saveBatch("DT202612", req));
    }

    @Test
    void utilityFeeCalculator_traVeDongKhiDaNhapThuHoTruocGenerate() {
        ThuHoHangThang entry = new ThuHoHangThang();
        entry.setDotThu(dot12);
        entry.setMaHGD("HGD001");
        entry.setLoaiKhoanThu(lktDien);
        entry.setSoTien(new BigDecimal("400000"));
        entry.setGhiChu("160 kWh");

        when(thuHoRepo.findByDotThu_MaDTAndMaHGDAndLoaiKhoanThu_MaLKT("DT202612", "HGD001", "LKT_DIEN"))
                .thenReturn(Optional.of(entry));

        UtilityFeeCalculator calc = new UtilityFeeCalculator(thuHoRepo);
        var lines = calc.tinhNhieu(
                new HoDangOResponse("HGD001", "Hộ A", "CH0501", "501", 5, new BigDecimal("65.5"), null, null),
                lktDien,
                BigDecimal.ZERO,
                dot12
        );
        assertEquals(1, lines.size());
        assertEquals(0, new BigDecimal("400000").compareTo(lines.get(0).thanhTien()));
        assertEquals("160 kWh", lines.get(0).moTaBoSung());
    }

    @Test
    void previewImportCsvWideFormat_hoTroBangNgangDienNuocInternet() {
        when(canHoRepo.findAll()).thenReturn(List.of(canHo("CH0501", "501")));
        when(kptRepo.findByDotThuMaDTWithNoticeAndType("DT202612")).thenReturn(List.of());

        String csv = """
                Mã căn,Điện,Nước,Internet,Ghi chú
                501,350000,120000,-10000,Tháng 12
                999,100000,,,Căn không tồn tại
                """;
        MockMultipartFile file = new MockMultipartFile(
                "file", "thuho-ngang.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));

        UtilityImportPreviewResponse preview = service.previewImport("DT202612", file);

        assertEquals(4, preview.totalRows());
        assertEquals(2, preview.validCount());
        assertEquals(2, preview.errorCount());
        assertTrue(preview.rows().get(0).valid());
        assertEquals("LKT_DIEN", preview.rows().get(0).maLKT());
        assertTrue(preview.rows().get(1).valid());
        assertEquals("LKT_NUOC", preview.rows().get(1).maLKT());
        assertFalse(preview.rows().get(2).valid());
        assertTrue(preview.rows().get(2).errorMessage().contains("âm"));
        assertFalse(preview.rows().get(3).valid());
        assertTrue(preview.rows().get(3).errorMessage().contains("không tồn tại"));
    }

    @Test
    void saveBatchVaPreviewImport_chanSuaSoTienKhoanDaThanhToan() {
        ThongBaoThu tb = new ThongBaoThu();
        tb.setMaTB("TB_DT202612_HGD001");
        tb.setDotThu(dot12);
        tb.setMaHGD("HGD001");

        KhoanPhaiThu paidDien = new KhoanPhaiThu();
        paidDien.setMaKPT(10L);
        paidDien.setThongBaoThu(tb);
        paidDien.setLoaiKhoanThu(lktDien);
        paidDien.setThanhTien(new BigDecimal("350000"));
        paidDien.setDaThanhToan(new BigDecimal("350000"));

        when(kptRepo.findByDotThuMaDTWithNoticeAndType("DT202612")).thenReturn(List.of(paidDien));
        when(thuHoRepo.findByDotThuMaDT("DT202612")).thenReturn(List.of());
        when(canHoRepo.findAll()).thenReturn(List.of(canHo("CH0501", "501")));

        UtilityBatchSaveRequest req = new UtilityBatchSaveRequest(List.of(
                new UtilityEntryItemRequest("HGD001", "LKT_DIEN", new BigDecimal("400000"), null)
        ));
        assertThrows(BusinessException.class, () -> service.saveBatch("DT202612", req));

        String csv = """
                Mã căn,Loại dịch vụ,Số tiền
                501,DIEN,400000
                """;
        MockMultipartFile file = new MockMultipartFile(
                "file", "thuho.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));
        UtilityImportPreviewResponse preview = service.previewImport("DT202612", file);
        assertEquals(1, preview.errorCount());
        assertTrue(preview.rows().get(0).errorMessage().contains("đã phát sinh thanh toán"));
    }

    @Test
    void previewApply_khongBaoCapNhatGiaKhiMoTaTrungDinhDangPeriodService() {
        ThongBaoThu tb = new ThongBaoThu();
        tb.setMaTB("TB_DT202612_HGD001");
        tb.setDotThu(dot12);
        tb.setMaHGD("HGD001");
        tb.setTienPhatSinhKyNay(new BigDecimal("350000"));
        tb.setNoCuTonDong(BigDecimal.ZERO);
        tb.setTongSoTien(new BigDecimal("350000"));
        tb.setTrangThai("CHUA_THANH_TOAN");

        KhoanPhaiThu generatedDien = new KhoanPhaiThu();
        generatedDien.setMaKPT(11L);
        generatedDien.setThongBaoThu(tb);
        generatedDien.setLoaiKhoanThu(lktDien);
        generatedDien.setThanhTien(new BigDecimal("350000"));
        generatedDien.setDaThanhToan(BigDecimal.ZERO);
        generatedDien.setMoTa("Tiền điện thu hộ (140 kWh) tháng 12/2026");

        ThuHoHangThang dienEntry = new ThuHoHangThang();
        dienEntry.setDotThu(dot12);
        dienEntry.setMaHGD("HGD001");
        dienEntry.setLoaiKhoanThu(lktDien);
        dienEntry.setSoTien(new BigDecimal("350000"));
        dienEntry.setGhiChu("140 kWh");

        when(thuHoRepo.findByDotThuMaDT("DT202612")).thenReturn(List.of(dienEntry));
        when(tbRepo.findByDotThu_MaDT("DT202612")).thenReturn(List.of(tb));
        when(kptRepo.findByDotThuMaDTWithNoticeAndType("DT202612")).thenReturn(List.of(generatedDien));

        UtilityApplyResultResponse preview = service.previewApplyToNotices("DT202612");
        assertEquals(0, preview.soThongBaoBoSung());
        assertEquals(0, preview.soDongThemMoi());
        assertEquals(0, preview.soDongCapNhat());
        assertEquals(0, preview.soDongXoa());
    }
}
