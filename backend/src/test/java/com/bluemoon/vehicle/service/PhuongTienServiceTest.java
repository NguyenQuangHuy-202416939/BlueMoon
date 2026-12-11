package com.bluemoon.vehicle.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import com.bluemoon.vehicle.dto.PhuongTienCreateRequest;
import com.bluemoon.vehicle.dto.PhuongTienResponse;
import com.bluemoon.vehicle.dto.PhuongTienUpdateRequest;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PhuongTienServiceTest {

    @Mock
    private PhuongTienRepository phuongTienRepository;

    @Mock
    private HoGiaDinhQueryService hoGiaDinhQueryService;

    @InjectMocks
    private PhuongTienService service;

    private static HoInfoResponse hoInfo(String maHGD, String tenHo, String trangThai,
                                         String maCanHo, String soCanHo, int tang,
                                         String tenChuHo, String sdt) {
        return new HoInfoResponse(
                maHGD, tenHo, trangThai, maCanHo, soCanHo, tang,
                new BigDecimal("65.50"), tenChuHo, sdt
        );
    }

    private static HoDangOResponse hoDangO(String maHGD, String tenHo,
                                           String maCanHo, String soCanHo, int tang,
                                           String tenChuHo, String sdt) {
        return new HoDangOResponse(
                maHGD, tenHo, maCanHo, soCanHo, tang,
                new BigDecimal("65.50"), tenChuHo, sdt
        );
    }

    private static PhuongTien sampleVehicle(String maPT, String maHGD, String bienSo,
                                            String loaiXe, LocalDate batDau, String trangThai) {
        PhuongTien pt = new PhuongTien();
        pt.setMaPhuongTien(maPT);
        pt.setMaHGD(maHGD);
        pt.setBienSoXe(bienSo);
        pt.setLoaiXe(loaiXe);
        pt.setNgayDangKy(batDau);
        pt.setNgayBatDauGui(batDau);
        pt.setTrangThai(trangThai);
        return pt;
    }

    @Test
    void create_dangKyThanhCongVaSinhMaTiepTheo() {
        HoInfoResponse ho = hoInfo("HGD001", "Hộ ông Phạm Tuấn Hiếu", "DANG_O",
                "CH0501", "501", 5, "Phạm Tuấn Hiếu", "0912345671");
        PhuongTien existing = sampleVehicle("PT008", "HGD006", "30G-777.77",
                "O_TO", LocalDate.of(2023, 7, 10), "DANG_GUI");

        when(hoGiaDinhQueryService.findHoByMaHGD("HGD001")).thenReturn(ho);
        when(phuongTienRepository.findByTrangThai("DANG_GUI")).thenReturn(List.of(existing));
        when(phuongTienRepository.findAll()).thenReturn(List.of(existing));
        when(phuongTienRepository.existsById("PT009")).thenReturn(false);
        when(phuongTienRepository.save(any(PhuongTien.class))).thenAnswer(inv -> inv.getArgument(0));

        PhuongTienResponse res = service.create(new PhuongTienCreateRequest(
                "HGD001", " 29b1-999.88 ", "xe_may", LocalDate.of(2026, 12, 11)
        ));

        assertEquals("PT009", res.maPhuongTien());
        assertEquals("29B1-999.88", res.bienSoXe());
        assertEquals("XE_MAY", res.loaiXe());
        assertEquals("DANG_GUI", res.trangThai());
        assertNull(res.ngayKetThucGui());
        assertEquals("501", res.soCanHo());
        assertEquals("Phạm Tuấn Hiếu", res.tenChuHo());
    }

    @Test
    void create_chanHoDaChuyenDi() {
        HoInfoResponse movedOut = hoInfo("HGD099", "Hộ cũ", "DA_CHUYEN_DI",
                "CH2002", "2002", 20, null, null);
        when(hoGiaDinhQueryService.findHoByMaHGD("HGD099")).thenReturn(movedOut);

        assertThrows(BusinessException.class, () -> service.create(new PhuongTienCreateRequest(
                "HGD099", "29A-123.45", "O_TO", LocalDate.of(2026, 12, 11)
        )));
    }

    @Test
    void create_chanTrungBienSoDangGuiKeCaKhacDauGachChamHoaThuong() {
        HoInfoResponse ho = hoInfo("HGD002", "Hộ bà Vũ Kim Thư", "DANG_O",
                "CH0502", "502", 5, "Vũ Kim Thư", "0988776651");
        PhuongTien active = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2023, 7, 1), "DANG_GUI");

        when(hoGiaDinhQueryService.findHoByMaHGD("HGD002")).thenReturn(ho);
        when(phuongTienRepository.findByTrangThai("DANG_GUI")).thenReturn(List.of(active));

        BusinessException ex = assertThrows(BusinessException.class, () -> service.create(
                new PhuongTienCreateRequest("HGD002", "29b1 12345", "XE_MAY", LocalDate.of(2026, 12, 11))
        ));
        assertTrue(ex.getMessage().contains("HGD001"));
    }

    @Test
    void create_choPhepDangKyLaiBienSoDaNgungGui() {
        HoInfoResponse ho = hoInfo("HGD002", "Hộ bà Vũ Kim Thư", "DANG_O",
                "CH0502", "502", 5, "Vũ Kim Thư", "0988776651");
        PhuongTien stopped = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2023, 7, 1), "NGUNG_GUI");
        stopped.setNgayKetThucGui(LocalDate.of(2025, 1, 1));

        when(hoGiaDinhQueryService.findHoByMaHGD("HGD002")).thenReturn(ho);
        when(phuongTienRepository.findByTrangThai("DANG_GUI")).thenReturn(List.of());
        when(phuongTienRepository.findAll()).thenReturn(List.of(stopped));
        when(phuongTienRepository.existsById("PT002")).thenReturn(false);
        when(phuongTienRepository.save(any(PhuongTien.class))).thenAnswer(inv -> inv.getArgument(0));

        PhuongTienResponse res = service.create(new PhuongTienCreateRequest(
                "HGD002", "29B1-123.45", "XE_MAY", LocalDate.of(2026, 12, 11)
        ));

        assertEquals("PT002", res.maPhuongTien());
        assertEquals("DANG_GUI", res.trangThai());
        assertEquals("HGD002", res.maHGD());
    }

    @Test
    void update_chanSuaXeDaNgungGui() {
        PhuongTien stopped = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2023, 7, 1), "NGUNG_GUI");
        when(phuongTienRepository.findById("PT001")).thenReturn(Optional.of(stopped));

        assertThrows(BusinessException.class, () -> service.update(
                "PT001",
                new PhuongTienUpdateRequest(null, "29B1-999.99", "XE_MAY", LocalDate.of(2023, 7, 1))
        ));
    }

    @Test
    void stop_capNhatNgayKetThucVaTrangThaiMem_chanNgayKetThucNhoHonBatDau() {
        PhuongTien active = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2026, 6, 10), "DANG_GUI");
        when(phuongTienRepository.findById("PT001")).thenReturn(Optional.of(active));

        // Ngày kết thúc nhỏ hơn ngày bắt đầu -> lỗi
        assertThrows(BusinessException.class,
                () -> service.stop("PT001", LocalDate.of(2026, 6, 9)));

        // Hợp lệ -> chuyển NGUNG_GUI, không xóa cứng
        HoInfoResponse ho = hoInfo("HGD001", "Hộ ông Phạm Tuấn Hiếu", "DANG_O",
                "CH0501", "501", 5, "Phạm Tuấn Hiếu", "0912345671");
        when(hoGiaDinhQueryService.findHoByMaHGD("HGD001")).thenReturn(ho);
        when(phuongTienRepository.save(any(PhuongTien.class))).thenAnswer(inv -> inv.getArgument(0));

        PhuongTienResponse stopped = service.stop("PT001", LocalDate.of(2026, 12, 11));
        assertEquals("NGUNG_GUI", stopped.trangThai());
        assertEquals(LocalDate.of(2026, 12, 11), stopped.ngayKetThucGui());

        // Ngừng gửi lần 2 -> bị chặn
        assertThrows(BusinessException.class,
                () -> service.stop("PT001", LocalDate.of(2026, 12, 12)));
    }

    @Test
    void search_timKhongDauKhongPhanBietHoaThuongVaLocTheoLoaiHo() {
        PhuongTien pt1 = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2023, 7, 1), "DANG_GUI");
        PhuongTien pt2 = sampleVehicle("PT002", "HGD001", "29A-678.90",
                "O_TO", LocalDate.of(2023, 7, 1), "DANG_GUI");
        PhuongTien pt3 = sampleVehicle("PT007", "HGD005", "30E-222.33",
                "O_TO", LocalDate.of(2024, 3, 15), "DANG_GUI");

        when(phuongTienRepository.findAll()).thenReturn(List.of(pt1, pt2, pt3));
        when(hoGiaDinhQueryService.findAllHoDangO()).thenReturn(List.of(
                hoDangO("HGD001", "Hộ ông Phạm Tuấn Hiếu", "CH0501", "501", 5, "Phạm Tuấn Hiếu", "0912345671"),
                hoDangO("HGD005", "Hộ ông Đỗ Thu Hằng", "CH2001", "2001", 20, "Đỗ Thu Hằng", "0944556677")
        ));

        // Tìm không dấu chữ "đ" -> "do thu hang"
        List<PhuongTienResponse> byOwnerNoAccent = service.search("do thu hang", null, null, null);
        assertEquals(1, byOwnerNoAccent.size());
        assertEquals("PT007", byOwnerNoAccent.get(0).maPhuongTien());

        // Tìm theo biển số viết liền chữ thường "29b112345"
        List<PhuongTienResponse> byPlate = service.search("29b112345", null, null, null);
        assertEquals(1, byPlate.size());
        assertEquals("PT001", byPlate.get(0).maPhuongTien());

        // Lọc kết hợp theo hộ HGD001 + loại xe O_TO
        List<PhuongTienResponse> filtered = service.search(null, "HGD001", "o_to", "DANG_GUI");
        assertEquals(1, filtered.size());
        assertEquals("PT002", filtered.get(0).maPhuongTien());
    }

    @Test
    void exportExcel_dungLaiExcelExporterGhiDungSheetVaDuLieu() throws IOException {
        PhuongTien pt1 = sampleVehicle("PT001", "HGD001", "29B1-123.45",
                "XE_MAY", LocalDate.of(2023, 7, 1), "DANG_GUI");
        when(phuongTienRepository.findAll()).thenReturn(List.of(pt1));
        when(hoGiaDinhQueryService.findAllHoDangO()).thenReturn(List.of(
                hoDangO("HGD001", "Hộ ông Phạm Tuấn Hiếu", "CH0501", "501", 5, "Phạm Tuấn Hiếu", "0912345671")
        ));

        byte[] bytes = service.exportExcel(null, null, null, null);

        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = wb.getSheet("Phương tiện");
            assertNotNull(sheet);
            assertEquals("Biển số xe", sheet.getRow(0).getCell(2).getStringCellValue());
            assertEquals(1, sheet.getLastRowNum());
            assertEquals("PT001", sheet.getRow(1).getCell(1).getStringCellValue());
            assertEquals("29B1-123.45", sheet.getRow(1).getCell(2).getStringCellValue());
            assertEquals("Xe máy", sheet.getRow(1).getCell(3).getStringCellValue());
            assertEquals("501", sheet.getRow(1).getCell(4).getStringCellValue());
            assertEquals("Phạm Tuấn Hiếu", sheet.getRow(1).getCell(8).getStringCellValue());
            assertEquals("Đang gửi", sheet.getRow(1).getCell(13).getStringCellValue());
        }
    }
}
