package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.resident.dto.CanHoRequest;
import com.bluemoon.resident.dto.CanHoResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CanHoServiceTest {

    private CanHoRepository canHoRepository;
    private HoGiaDinhRepository hoGiaDinhRepository;
    private NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private CanHoService service;

    @BeforeEach
    void setUp() {
        canHoRepository = mock(CanHoRepository.class);
        hoGiaDinhRepository = mock(HoGiaDinhRepository.class);
        nhanKhauHoGiaDinhRepository = mock(NhanKhauHoGiaDinhRepository.class);
        service = new CanHoService(canHoRepository, hoGiaDinhRepository, nhanKhauHoGiaDinhRepository);
    }

    @Test
    void taoCanHoVoiSoCanHoTrungThiNemBusinessException() {
        when(canHoRepository.existsById("CH0503")).thenReturn(false);
        when(canHoRepository.existsBySoCanHo("501")).thenReturn(true);

        CanHoRequest req = new CanHoRequest(
                "CH0503", "501", 5, new BigDecimal("70.00"), "Căn hộ tiêu chuẩn", "TRONG"
        );

        BusinessException ex = assertThrows(BusinessException.class, () -> service.create(req));

        assertEquals("Số căn hộ 501 đã tồn tại", ex.getMessage());
        verify(canHoRepository, never()).save(any());
    }

    @Test
    void taoCanHoHopLeThiLuuThanhCong() {
        when(canHoRepository.existsById("CH0503")).thenReturn(false);
        when(canHoRepository.existsBySoCanHo("503")).thenReturn(false);
        when(canHoRepository.save(any(CanHo.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH0503", "DANG_O"))
                .thenReturn(Optional.empty());

        CanHoRequest req = new CanHoRequest(
                "ch0503", "503", 5, new BigDecimal("70.00"), "Căn hộ tiêu chuẩn", null
        );

        CanHoResponse res = service.create(req);

        assertEquals("CH0503", res.maCanHo());
        assertEquals("503", res.soCanHo());
        assertEquals("TRONG", res.trangThai());
        verify(canHoRepository).save(any(CanHo.class));
    }
}
