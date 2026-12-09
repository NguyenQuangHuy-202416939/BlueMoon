package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.dto.CreateCampaignRequest;
import com.bluemoon.fee.dto.DotThuResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CampaignServiceTest {

    private DotThuRepository dotThuRepo;
    private LoaiKhoanThuRepository loaiRepo;
    private CurrentUserService currentUser;
    private CampaignService service;

    @BeforeEach
    void setUp() {
        dotThuRepo = mock(DotThuRepository.class);
        loaiRepo = mock(LoaiKhoanThuRepository.class);
        currentUser = mock(CurrentUserService.class);
        service = new CampaignService(dotThuRepo, loaiRepo, currentUser);
        when(currentUser.getMaTV()).thenReturn("BQT002");
        when(dotThuRepo.save(any(DotThu.class))).thenAnswer(i -> i.getArgument(0));
    }

    private LoaiKhoanThu quy(String loaiThu, String trangThai) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setMaLKT("LKT_NGHEO");
        l.setLoaiThu(loaiThu);
        l.setTrangThai(trangThai);
        return l;
    }

    private CreateCampaignRequest req(LocalDate bd, LocalDate han) {
        return new CreateCampaignRequest("Quỹ người nghèo 2026", "LKT_NGHEO", bd, han);
    }

    @Test
    void taoThanhCong_laDongGop_khongCoThangNam() {
        when(loaiRepo.findById("LKT_NGHEO")).thenReturn(Optional.of(quy("TU_NGUYEN", "HOAT_DONG")));
        DotThuResponse r = service.create(req(LocalDate.now().minusDays(1), LocalDate.now().plusDays(10)));
        assertEquals("DONG_GOP", r.loaiDot());
        assertNull(r.thang());
        assertNull(r.nam());
        assertEquals("DANG_MO", r.trangThai());
    }

    @Test
    void ngayBatDauTuongLai_thiChuaMo() {
        when(loaiRepo.findById("LKT_NGHEO")).thenReturn(Optional.of(quy("TU_NGUYEN", "HOAT_DONG")));
        DotThuResponse r = service.create(req(LocalDate.now().plusDays(5), LocalDate.now().plusDays(20)));
        assertEquals("CHUA_MO", r.trangThai());
    }

    @Test
    void hanNopTruocNgayBatDau_biTuChoi() {
        assertThrows(BusinessException.class,
                () -> service.create(req(LocalDate.now(), LocalDate.now().minusDays(1))));
    }

    @Test
    void khoanBatBuoc_khongTaoDuocDotDongGop() {
        when(loaiRepo.findById("LKT_NGHEO")).thenReturn(Optional.of(quy("BAT_BUOC", "HOAT_DONG")));
        assertThrows(BusinessException.class,
                () -> service.create(req(LocalDate.now(), LocalDate.now().plusDays(5))));
    }
}