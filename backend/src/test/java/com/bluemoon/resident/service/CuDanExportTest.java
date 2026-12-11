package com.bluemoon.resident.service;

import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.repository.*;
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
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CuDanExportTest {

    @Mock NhanKhauRepository nhanKhauRepository;
    @Mock HoGiaDinhRepository hoGiaDinhRepository;
    @Mock NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    @Mock BienDongNhanKhauRepository bienDongRepository;
    @Mock ThanhVienBQTRepository thanhVienBQTRepository;
    @Mock CanHoService canHoService;
    @Mock CanHoRepository canHoRepository;
    @Mock PhuongTienRepository phuongTienRepository;
    @InjectMocks CuDanService service;

    @Test
    void xuatExcelGhiDungTieuDeVaDongCuDan() throws IOException {
        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD0001");
        nk.setHoTen("Phạm Tuấn Hiếu");
        nk.setNgaySinh(LocalDate.of(1980, 5, 12));
        nk.setGioiTinh("Nam");
        nk.setSoCCCD("001080001111");
        when(nhanKhauRepository.searchNhanKhau(null, null, null)).thenReturn(List.of(nk));

        byte[] bytes = service.exportExcel(null, null, null);

        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = wb.getSheetAt(0);
            assertEquals("Họ tên", sheet.getRow(0).getCell(2).getStringCellValue());
            assertEquals(1, sheet.getLastRowNum());
            assertEquals("CD0001", sheet.getRow(1).getCell(1).getStringCellValue());
            assertEquals("Phạm Tuấn Hiếu", sheet.getRow(1).getCell(2).getStringCellValue());
            assertEquals("12/05/1980", sheet.getRow(1).getCell(3).getStringCellValue());
        }
    }
}