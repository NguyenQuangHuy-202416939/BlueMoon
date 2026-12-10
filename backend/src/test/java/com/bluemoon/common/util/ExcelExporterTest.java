package com.bluemoon.common.util;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ExcelExporterTest {

    private Sheet readFirstSheet(byte[] bytes) throws IOException {
        return new XSSFWorkbook(new ByteArrayInputStream(bytes)).getSheetAt(0);
    }

    @Test
    void ghiDungTieuDeVaGiaTriTheoTungKieu() throws IOException {
        byte[] bytes = ExcelExporter.export(
                "Nợ",
                List.of("Mã căn", "Số tiền nợ", "Ngày", "Đang ở", "Ghi chú"),
                List.<List<Object>>of(
                        Arrays.asList("CH0501", new BigDecimal("950000.00"), LocalDate.of(2026, 12, 5), true, null)
                )
        );

        Sheet sheet = readFirstSheet(bytes);
        assertEquals("Mã căn", sheet.getRow(0).getCell(0).getStringCellValue());
        assertEquals("CH0501", sheet.getRow(1).getCell(0).getStringCellValue());
        assertEquals(950000.0, sheet.getRow(1).getCell(1).getNumericCellValue());
        assertEquals("05/12/2026", sheet.getRow(1).getCell(2).getStringCellValue());
        assertEquals("Có", sheet.getRow(1).getCell(3).getStringCellValue());
        Cell trong = sheet.getRow(1).getCell(4);
        assertTrue(trong == null || trong.getCellType() == org.apache.poi.ss.usermodel.CellType.BLANK);
    }

    @Test
    void khongCoDongDuLieuThiChiCoTieuDe() throws IOException {
        byte[] bytes = ExcelExporter.export("Trống", List.of("A", "B"), List.of());
        Sheet sheet = readFirstSheet(bytes);
        assertEquals(0, sheet.getLastRowNum());
        assertEquals("B", sheet.getRow(0).getCell(1).getStringCellValue());
    }

    @Test
    void tenSheetDaiHoacCoKyTuCamKhongBiLoi() throws IOException {
        String tenXau = "Danh sách/cư dân: rất dài rất dài rất dài rất dài";
        byte[] bytes = ExcelExporter.export(tenXau, List.of("A"), List.of());
        assertNotNull(readFirstSheet(bytes));
    }

    @Test
    void soNguyenKhongCoDauChamThapPhanTrongDinhDangExcel() throws IOException {
        byte[] bytes = ExcelExporter.export(
                "Hộ còn nợ",
                List.of("STT", "Số khoản chưa nộp đủ", "Tổng nợ", "Diện tích"),
                List.<List<Object>>of(
                        Arrays.asList(1, 3, new BigDecimal("1860000.00"), new BigDecimal("65.50"))
                )
        );

        Sheet sheet = readFirstSheet(bytes);
        assertEquals("#,##0", sheet.getRow(1).getCell(0).getCellStyle().getDataFormatString());
        assertEquals("#,##0", sheet.getRow(1).getCell(1).getCellStyle().getDataFormatString());
        assertEquals("#,##0", sheet.getRow(1).getCell(2).getCellStyle().getDataFormatString());
        assertEquals("#,##0.##", sheet.getRow(1).getCell(3).getCellStyle().getDataFormatString());
    }
}