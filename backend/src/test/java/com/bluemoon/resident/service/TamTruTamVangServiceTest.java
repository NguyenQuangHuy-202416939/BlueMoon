package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TamTruTamVangServiceTest {

    private TamTruTamVangRepository tamTruTamVangRepository;
    private NhanKhauRepository nhanKhauRepository;
    private CuDanService cuDanService;
    private CanHoRepository canHoRepository;
    private HoGiaDinhRepository hoGiaDinhRepository;
    private TamTruTamVangService service;

    @BeforeEach
    void setUp() {
        tamTruTamVangRepository = mock(TamTruTamVangRepository.class);
        nhanKhauRepository = mock(NhanKhauRepository.class);
        cuDanService = mock(CuDanService.class);
        canHoRepository = mock(CanHoRepository.class);
        hoGiaDinhRepository = mock(HoGiaDinhRepository.class);
        service = new TamTruTamVangService(
                tamTruTamVangRepository, nhanKhauRepository, cuDanService, canHoRepository, hoGiaDinhRepository);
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

    @Test
    void taoPhieuTamTruVaoCanHoTrongCapNhatTrangThaiSangDangO() {
        CanHo canHo = new CanHo();
        canHo.setMaCanHo("CH2002");
        canHo.setSoCanHo("2002");
        canHo.setTrangThai("TRONG");

        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD0099");
        nk.setHoTen("Trần Thị Minh");

        when(canHoRepository.findById("CH2002")).thenReturn(Optional.of(canHo));
        when(cuDanService.findNhanKhauOrThrow("CD0099")).thenReturn(nk);
        when(tamTruTamVangRepository.save(any(TamTruTamVang.class))).thenAnswer(inv -> {
            TamTruTamVang saved = inv.getArgument(0);
            saved.setMaKhaiBao(10L);
            return saved;
        });

        TamTruTamVangRequest req = new TamTruTamVangRequest(
                "CD0099", null, null, null, null, null,
                "TAM_TRU", LocalDate.now(), LocalDate.now().plusDays(30),
                "Phòng 2002 (CH2002)", "Công tác", "CH2002");

        TamTruTamVangResponse res = service.create(req);

        assertEquals("HIEU_LUC", res.trangThai());
        assertEquals("DANG_O", canHo.getTrangThai());
        verify(canHoRepository).save(canHo);
    }

    @Test
    void huyPhieuTamTruCuoiCungCuaCanHoKhongCoHoGiaDinhTraVeTrong() {
        CanHo canHo = new CanHo();
        canHo.setMaCanHo("CH2002");
        canHo.setSoCanHo("2002");
        canHo.setTrangThai("DANG_O");

        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan("CD0099");
        nk.setHoTen("Trần Thị Minh");

        TamTruTamVang khaiBao = new TamTruTamVang();
        khaiBao.setMaKhaiBao(10L);
        khaiBao.setNhanKhau(nk);
        khaiBao.setLoaiKhaiBao("TAM_TRU");
        khaiBao.setNgayBatDau(LocalDate.now());
        khaiBao.setNgayKetThuc(LocalDate.now().plusDays(30));
        khaiBao.setDiaChiLienQuan("Phòng 2002 (CH2002)");
        khaiBao.setTrangThai("HIEU_LUC");

        when(tamTruTamVangRepository.findById(10L)).thenReturn(Optional.of(khaiBao));
        when(tamTruTamVangRepository.save(any(TamTruTamVang.class))).thenAnswer(inv -> inv.getArgument(0));
        when(canHoRepository.findAll()).thenReturn(List.of(canHo));
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH2002", "DANG_O"))
                .thenReturn(Optional.empty());
        when(tamTruTamVangRepository.searchTamTruTamVang(eq("TAM_TRU"), eq("HIEU_LUC"), isNull(), any()))
                .thenReturn(List.of());

        service.updateStatus(10L, "DA_HUY");

        assertEquals("TRONG", canHo.getTrangThai());
        verify(canHoRepository).save(canHo);
    }
}
