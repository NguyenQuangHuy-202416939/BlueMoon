package com.bluemoon.common.util;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.WorkbookUtil;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Xuất dữ liệu ra file Excel (.xlsx). Dùng chung cho mọi module:
 * danh sách cư dân, tạm trú/tạm vắng (#8), danh sách hộ còn nợ (#17)...
 *
 * Cách dùng: truyền tên sheet, danh sách tiêu đề cột, danh sách dòng (mỗi dòng là một List
 * giá trị theo đúng thứ tự cột). Trả về mảng byte để controller gửi cho client.
 *
 * Quy ước kiểu dữ liệu trong ô:
 *  - null            : ô trống
 *  - Number/BigDecimal: ô số, định dạng có dấu phân cách hàng nghìn (cộng tổng được trong Excel)
 *  - LocalDate       : chữ dd/MM/yyyy
 *  - LocalDateTime   : chữ dd/MM/yyyy HH:mm
 *  - Boolean         : "Có" / "Không"
 *  - còn lại         : toString()
 *
 * Lưu ý: ô số của Excel là số thực, tiền lớn vẫn đủ chính xác cho hiển thị và cộng tổng
 * ở mức bài này; số tiền gốc luôn tính bằng BigDecimal trong backend.
 */
public final class ExcelExporter {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final int MAX_COLUMN_WIDTH_CHARS = 60;

    private ExcelExporter() {
    }

    public static byte[] export(String sheetName, List<String> headers, List<List<Object>> rows) {
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet(WorkbookUtil.createSafeSheetName(sheetName));

            CellStyle headerStyle = workbook.createCellStyle();
            Font bold = workbook.createFont();
            bold.setBold(true);
            headerStyle.setFont(bold);

            CellStyle integerStyle = workbook.createCellStyle();
            integerStyle.setDataFormat(workbook.createDataFormat().getFormat("#,##0"));

            CellStyle decimalStyle = workbook.createCellStyle();
            decimalStyle.setDataFormat(workbook.createDataFormat().getFormat("#,##0.##"));

            int[] maxLen = new int[headers.size()];

            Row headerRow = sheet.createRow(0);
            for (int c = 0; c < headers.size(); c++) {
                Cell cell = headerRow.createCell(c);
                cell.setCellValue(headers.get(c));
                cell.setCellStyle(headerStyle);
                maxLen[c] = headers.get(c).length();
            }

            for (int r = 0; r < rows.size(); r++) {
                Row row = sheet.createRow(r + 1);
                List<Object> values = rows.get(r);
                for (int c = 0; c < values.size() && c < headers.size(); c++) {
                    Object value = values.get(c);
                    if (value == null) {
                        continue; // để ô trống
                    }
                    Cell cell = row.createCell(c);
                    if (value instanceof BigDecimal bd) {
                        cell.setCellValue(bd.doubleValue());
                        boolean isWhole = bd.stripTrailingZeros().scale() <= 0;
                        cell.setCellStyle(isWhole ? integerStyle : decimalStyle);
                    } else if (value instanceof Byte || value instanceof Short
                            || value instanceof Integer || value instanceof Long) {
                        cell.setCellValue(((Number) value).longValue());
                        cell.setCellStyle(integerStyle);
                    } else if (value instanceof Number n) {
                        double d = n.doubleValue();
                        cell.setCellValue(d);
                        boolean isWhole = Double.isFinite(d) && Math.floor(d) == d;
                        cell.setCellStyle(isWhole ? integerStyle : decimalStyle);
                    } else {
                        String text = toText(value);
                        cell.setCellValue(text);
                        maxLen[c] = Math.max(maxLen[c], text.length());
                    }
                }
            }

            // Tự tính độ rộng cột bằng độ dài chữ (tránh autoSizeColumn vì cần font hệ thống)
            for (int c = 0; c < headers.size(); c++) {
                int chars = Math.min(MAX_COLUMN_WIDTH_CHARS, maxLen[c] + 2);
                sheet.setColumnWidth(c, Math.max(chars, 10) * 256);
            }
            sheet.createFreezePane(0, 1); // giữ dòng tiêu đề khi cuộn

            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Không thể tạo file Excel", e);
        }
    }

    private static String toText(Object value) {
        if (value instanceof LocalDate d) {
            return d.format(DATE_FMT);
        }
        if (value instanceof LocalDateTime dt) {
            return dt.format(DATETIME_FMT);
        }
        if (value instanceof Boolean b) {
            return b ? "Có" : "Không";
        }
        return value.toString();
    }
}