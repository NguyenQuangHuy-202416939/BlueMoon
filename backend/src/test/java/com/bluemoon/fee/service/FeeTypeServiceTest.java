package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.fee.dto.CreateFeeTypeRequest;
import com.bluemoon.fee.dto.CreateUtilityFeeTypeRequest;
import com.bluemoon.fee.dto.LoaiKhoanThuResponse;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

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

    @Test
    void taoLoaiThuHo_khongCoDonGiaCoDinhVaThuTuTiepTheo() {
        LoaiKhoanThu dien = new LoaiKhoanThu();
        dien.setMaLKT("LKT_DIEN");
        dien.setThuTuGachNo(5);
        when(repo.existsByTenLKTIgnoreCase("Tiền rác")).thenReturn(false);
        when(repo.findAllByOrderByMaLKTAsc()).thenReturn(List.of(dien));
        when(repo.save(any(LoaiKhoanThu.class))).thenAnswer(i -> i.getArgument(0));

        LoaiKhoanThuResponse r = service.createUtilityType(new CreateUtilityFeeTypeRequest("Tiền rác", "Thu hộ"));
        assertEquals("BAT_BUOC", r.loaiThu());
        assertEquals("THU_HO", r.cachTinh());
        assertEquals("HANG_THANG", r.chuKyThu());
        assertEquals(0, BigDecimal.ZERO.compareTo(r.donGia()));
        assertEquals("HOAT_DONG", r.trangThai());
    }

    @Test
    void suaDonGia_choPhepXeMayVaChanThuHo() {
        LoaiKhoanThu xeMay = new LoaiKhoanThu();
        xeMay.setMaLKT("LKT_XEMAY");
        xeMay.setLoaiThu("BAT_BUOC");
        xeMay.setCachTinh("THEO_PHUONG_TIEN");
        xeMay.setDonGia(new BigDecimal("70000"));
        when(repo.findById("LKT_XEMAY")).thenReturn(Optional.of(xeMay));
        when(repo.save(any(LoaiKhoanThu.class))).thenAnswer(i -> i.getArgument(0));

        LoaiKhoanThuResponse updated = service.updatePrice("LKT_XEMAY", new BigDecimal("85000"));
        assertEquals(0, new BigDecimal("85000").compareTo(updated.donGia()));

        LoaiKhoanThu dien = new LoaiKhoanThu();
        dien.setMaLKT("LKT_DIEN");
        dien.setLoaiThu("BAT_BUOC");
        dien.setCachTinh("THU_HO");
        when(repo.findById("LKT_DIEN")).thenReturn(Optional.of(dien));

        assertThrows(BusinessException.class,
                () -> service.updatePrice("LKT_DIEN", new BigDecimal("10000")));

        LoaiKhoanThu ngung = new LoaiKhoanThu();
        ngung.setMaLKT("LKT_OLD");
        ngung.setLoaiThu("BAT_BUOC");
        ngung.setCachTinh("THEO_DIEN_TICH");
        ngung.setTrangThai("NGUNG");
        when(repo.findById("LKT_OLD")).thenReturn(Optional.of(ngung));

        assertThrows(BusinessException.class,
                () -> service.updatePrice("LKT_OLD", new BigDecimal("5000")));
    }
}