package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.fee.dto.CreateFeeTypeRequest;
import com.bluemoon.fee.dto.LoaiKhoanThuResponse;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FeeTypeServiceTest {

    private final LoaiKhoanThuRepository repo = mock(LoaiKhoanThuRepository.class);
    private final FeeTypeService service = new FeeTypeService(repo);

    @Test
    void taoQuyMoi_gachCotCoDinh() {
        when(repo.existsByTenLKTIgnoreCase("Quỹ khuyến học")).thenReturn(false);
        when(repo.save(any(LoaiKhoanThu.class))).thenAnswer(i -> i.getArgument(0));

        LoaiKhoanThuResponse r = service.createVoluntary(new CreateFeeTypeRequest("  Quỹ khuyến học ", " "));

        assertTrue(r.maLKT().startsWith("LKT_"));
        assertEquals("Quỹ khuyến học", r.tenLKT());
        assertEquals("TU_NGUYEN", r.loaiThu());
        assertEquals("TU_NGUYEN", r.cachTinh());
        assertEquals(0, BigDecimal.ZERO.compareTo(r.donGia()));
        assertEquals("THEO_DOT", r.chuKyThu());
        assertEquals("HOAT_DONG", r.trangThai());
        assertNull(r.moTa());
    }

    @Test
    void trungTen_biTuChoi() {
        when(repo.existsByTenLKTIgnoreCase("Quỹ vì người nghèo")).thenReturn(true);
        assertThrows(BusinessException.class,
                () -> service.createVoluntary(new CreateFeeTypeRequest("Quỹ vì người nghèo", null)));
        verify(repo, never()).save(any());
    }
}