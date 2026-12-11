package com.bluemoon.account;

import com.bluemoon.account.dto.AccountCreatedResponse;
import com.bluemoon.account.dto.CreateAccountRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.service.AdminAccountService;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminAccountServiceTest {

    private ThanhVienBQTRepository repository;
    private TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private PasswordEncoder encoder;
    private AdminAccountService service;

    @BeforeEach
    void setUp() {
        repository = mock(ThanhVienBQTRepository.class);
        taiKhoanCuDanRepository = mock(TaiKhoanCuDanRepository.class);
        encoder = new BCryptPasswordEncoder();
        service = new AdminAccountService(repository, taiKhoanCuDanRepository, encoder);
        when(repository.save(any(ThanhVienBQT.class))).thenAnswer(i -> i.getArgument(0));
    }

    private ThanhVienBQT user(String ma, String ten) {
        ThanhVienBQT u = new ThanhVienBQT();
        u.setMaTV(ma);
        u.setTenDangNhap(ten);
        u.setMatKhauHash(encoder.encode("matkhaucu123"));
        u.setTrangThai(TrangThaiTaiKhoan.HOAT_DONG);
        u.setBatBuocDoiMatKhau(false);
        return u;
    }

    private CreateAccountRequest requestMoi() {
        return new CreateAccountRequest("nguoi_moi", "Nguyen Van A", null, null, VaiTro.KE_TOAN);
    }

    @Test
    void taoMoiThanhCongSinhMaVaMatKhauTamThoi() {
        when(repository.existsByTenDangNhap("nguoi_moi")).thenReturn(false);
        when(repository.findTopByOrderByMaTVDesc()).thenReturn(Optional.of(user("BQT007", "quanly_thanh")));

        AccountCreatedResponse res = service.create(requestMoi());

        assertEquals("BQT008", res.account().maTV());
        assertEquals(TrangThaiTaiKhoan.HOAT_DONG, res.account().trangThai());
        assertTrue(res.account().batBuocDoiMatKhau());
        assertTrue(res.matKhauTamThoi().length() >= 8);

        ArgumentCaptor<ThanhVienBQT> captor = ArgumentCaptor.forClass(ThanhVienBQT.class);
        verify(repository).save(captor.capture());
        assertTrue(encoder.matches(res.matKhauTamThoi(), captor.getValue().getMatKhauHash()));
    }

    @Test
    void bangRongThiBatDauTuBQT001() {
        when(repository.findTopByOrderByMaTVDesc()).thenReturn(Optional.empty());

        assertEquals("BQT001", service.create(requestMoi()).account().maTV());
    }

    @Test
    void trungTenDangNhapThiBaoLoiVaKhongLuu() {
        when(repository.existsByTenDangNhap("nguoi_moi")).thenReturn(true);

        assertThrows(BusinessException.class, () -> service.create(requestMoi()));
        verify(repository, never()).save(any());
    }

    @Test
    void khongDuocTuKhoaChinhMinh() {
        when(repository.findById("BQT003")).thenReturn(Optional.of(user("BQT003", "admin_dung")));

        assertThrows(BusinessException.class, () -> service.setLocked("admin_dung", "BQT003", true));
        verify(repository, never()).save(any());
    }

    @Test
    void khoaNguoiKhacThanhCong() {
        ThanhVienBQT target = user("BQT007", "quanly_thanh");
        when(repository.findById("BQT007")).thenReturn(Optional.of(target));

        service.setLocked("admin_dung", "BQT007", true);

        assertEquals(TrangThaiTaiKhoan.BI_KHOA, target.getTrangThai());
        verify(repository).save(target);
    }

    @Test
    void capLaiMatKhauDoiHashVaBatCo() {
        ThanhVienBQT target = user("BQT007", "quanly_thanh");
        when(repository.findById("BQT007")).thenReturn(Optional.of(target));

        PasswordResetResponse res = service.resetPassword("admin_dung", "BQT007");

        assertTrue(encoder.matches(res.matKhauTamThoi(), target.getMatKhauHash()));
        assertTrue(target.isBatBuocDoiMatKhau());
    }

    @Test
    void khongTimThayTaiKhoanThiBao404() {
        when(repository.findById("BQT999")).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.setLocked("admin_dung", "BQT999", true));
    }

    @Test
    void khongChoTaoTaiKhoanBQTVoiVaiTroCuDanHoacTrungUsernameCuDan() {
        CreateAccountRequest badRole = new CreateAccountRequest("cudan_moi", "Cu Dan", null, null, VaiTro.CU_DAN);
        assertThrows(BusinessException.class, () -> service.create(badRole));

        when(taiKhoanCuDanRepository.existsByTenDangNhap("nguoi_moi")).thenReturn(true);
        assertThrows(BusinessException.class, () -> service.create(requestMoi()));
    }
}