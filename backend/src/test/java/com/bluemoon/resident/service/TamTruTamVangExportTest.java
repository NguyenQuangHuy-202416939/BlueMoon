package com.bluemoon.resident.service;

import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TamTruTamVangExportTest {

    @Mock TamTruTamVangRepository tamTruTamVangRepository;
    @Mock NhanKhauRepository nhanKhauRepository;
    @Mock CuDanService cuDanService;
    @Mock CanHoRepository canHoRepository;
    @Mock HoGiaDinhRepository hoGiaDinhRepository;
    @InjectMocks TamTruTamVangService service;

    private TamTruTamVang phieu(long ma, String loai, LocalDate ketThuc, String cotTrangThai) {
        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD000" + ma);
        nk.setHoTen("Người " + ma);
        TamTruTamVang t = new TamTruTamVang();
        t.setMaKhaiBao(ma);
        t.setNhanKhau(nk);
        t.setLoaiKhaiBao(loai);
        t.setNgayBatDau(LocalDate.of(2026, 1, 1));
        t.setNgayKetThuc(ketThuc);
        t.setDiaChiLienQuan("Hà Nội");
        t.setLyDo("Công tác");
        t.setTrangThai(cotTrangThai);
        return t;
    }

    @Test
    void xuatExcelTinhTrangThaiTuNgayVaDoiSangChuTiengViet() throws IOException {
        TamTruTamVang hetHan = phieu(1, "TAM_VANG", LocalDate.now().minusDays(1), "HIEU_LUC"); // cột DB lệch
        TamTruTamVang conHan = phieu(2, "TAM_TRU", LocalDate.now().plusDays(5), "HIEU_LUC");
        TamTruTamVang daHuy = phieu(3, "TAM_VANG", LocalDate.now().plusDays(5), "DA_HUY");
        when(tamTruTamVangRepository.searchTamTruTamVang(any(), any(), any(), any()))
                .thenReturn(List.of(hetHan, conHan, daHuy));

        byte[] bytes = service.exportExcel(null, null, null);

        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = wb.getSheetAt(0);
            assertEquals("Trạng thái", sheet.getRow(0).getCell(10).getStringCellValue());
            assertEquals("Tạm vắng", sheet.getRow(1).getCell(5).getStringCellValue());
            assertEquals("Hết hạn", sheet.getRow(1).getCell(10).getStringCellValue());
            assertEquals("Hiệu lực", sheet.getRow(2).getCell(10).getStringCellValue());
            assertEquals("Đã hủy", sheet.getRow(3).getCell(10).getStringCellValue());
        }
    }
}