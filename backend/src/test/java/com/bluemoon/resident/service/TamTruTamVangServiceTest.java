package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TamTruTamVangServiceTest {

    private TamTruTamVangRepository tamTruTamVangRepository;
    private NhanKhauRepository nhanKhauRepository;
    private CuDanService cuDanService;
    private TamTruTamVangService service;

    @BeforeEach
    void setUp() {
        tamTruTamVangRepository = mock(TamTruTamVangRepository.class);
        nhanKhauRepository = mock(NhanKhauRepository.class);
        cuDanService = mock(CuDanService.class);
        service = new TamTruTamVangService(tamTruTamVangRepository, nhanKhauRepository, cuDanService);
    }

    @Test
    void updateStatusTrangThaiHopLeThanhCong() {
        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD001");
        nk.setHoTen("Nguyễn Văn A");

        TamTruTamVang khaiBao = new TamTruTamVang();
        khaiBao.setMaKhaiBao(1L);
        khaiBao.setNhanKhau(nk);
        khaiBao.setLoaiKhaiBao("TAM_VANG");
        khaiBao.setNgayBatDau(LocalDate.of(2026, 12, 1));
        khaiBao.setNgayKetThuc(LocalDate.of(2026, 12, 10));
        khaiBao.setTrangThai("HIEU_LUC");

        when(tamTruTamVangRepository.findById(1L)).thenReturn(Optional.of(khaiBao));
        when(tamTruTamVangRepository.save(any(TamTruTamVang.class))).thenAnswer(inv -> inv.getArgument(0));

        TamTruTamVangResponse res = service.updateStatus(1L, "da_huy");

        assertEquals("DA_HUY", res.trangThai());
        assertEquals("DA_HUY", khaiBao.getTrangThai());
        verify(tamTruTamVangRepository).save(khaiBao);
    }

    @Test
    void updateStatusTrangThaiLaThiNemBusinessException() {
        assertThrows(BusinessException.class, () -> service.updateStatus(1L, "KHONG_HOP_LE"));
        verify(tamTruTamVangRepository, never()).findById(any());
        verify(tamTruTamVangRepository, never()).save(any());
    }

    @Test
    void updateStatusMaKhongTonTaiThiNemNotFoundException() {
        when(tamTruTamVangRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.updateStatus(999L, "HET_HAN"));
        verify(tamTruTamVangRepository, never()).save(any());
    }
}
