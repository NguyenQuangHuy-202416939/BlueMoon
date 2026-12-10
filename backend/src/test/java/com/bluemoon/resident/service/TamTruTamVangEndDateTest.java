package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TamTruTamVangEndDateTest {

    @Mock TamTruTamVangRepository tamTruTamVangRepository;
    @Mock NhanKhauRepository nhanKhauRepository;
    @Mock CuDanService cuDanService;
    @Mock CanHoRepository canHoRepository;
    @Mock HoGiaDinhRepository hoGiaDinhRepository;
    @InjectMocks TamTruTamVangService service;

    private TamTruTamVang phieu(String cotTrangThai, LocalDate batDau, LocalDate ketThuc) {
        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD0001");
        nk.setHoTen("Người A");
        TamTruTamVang t = new TamTruTamVang();
        t.setMaKhaiBao(1L);
        t.setNhanKhau(nk);
        t.setLoaiKhaiBao("TAM_VANG");
        t.setNgayBatDau(batDau);
        t.setNgayKetThuc(ketThuc);
        t.setTrangThai(cotTrangThai);
        return t;
    }

    @Test
    void giaHanPhieuDaHetHanThiTroLaiHieuLuc() {
        TamTruTamVang t = phieu("HIEU_LUC", LocalDate.now().minusDays(30), LocalDate.now().minusDays(1));
        when(tamTruTamVangRepository.findById(1L)).thenReturn(Optional.of(t));
        when(tamTruTamVangRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        LocalDate ngayMoi = LocalDate.now().plusDays(10);
        TamTruTamVangResponse res = service.updateEndDate(1L, ngayMoi);

        assertEquals(ngayMoi, res.ngayKetThuc());
        assertEquals("HIEU_LUC", res.trangThai());
    }

    @Test
    void rutNganPhieuVeNgayDaQuaThiHetHan() {
        TamTruTamVang t = phieu("HIEU_LUC", LocalDate.now().minusDays(10), LocalDate.now().plusDays(10));
        when(tamTruTamVangRepository.findById(1L)).thenReturn(Optional.of(t));
        when(tamTruTamVangRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        TamTruTamVangResponse res = service.updateEndDate(1L, LocalDate.now().minusDays(1));

        assertEquals("HET_HAN", res.trangThai());
    }

    @Test
    void phieuDaHuyKhongDuocSuaNgay() {
        TamTruTamVang t = phieu("DA_HUY", LocalDate.now().minusDays(5), LocalDate.now().plusDays(5));
        when(tamTruTamVangRepository.findById(1L)).thenReturn(Optional.of(t));

        assertThrows(BusinessException.class, () -> service.updateEndDate(1L, LocalDate.now().plusDays(20)));
        verify(tamTruTamVangRepository, never()).save(any());
    }

    @Test
    void ngayKetThucTruocNgayBatDauBiTuChoi() {
        TamTruTamVang t = phieu("HIEU_LUC", LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 20));
        when(tamTruTamVangRepository.findById(1L)).thenReturn(Optional.of(t));

        assertThrows(BusinessException.class, () -> service.updateEndDate(1L, LocalDate.of(2026, 10, 31)));
        verify(tamTruTamVangRepository, never()).save(any());
    }

    @Test
    void maKhongTonTaiThiNotFound() {
        when(tamTruTamVangRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.updateEndDate(99L, LocalDate.now()));
    }
}