package com.bluemoon.account;

import com.bluemoon.account.dto.ChangePasswordRequest;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.service.AccountService;
import com.bluemoon.common.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AccountServiceTest {

    private ThanhVienBQTRepository repository;
    private TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private PasswordEncoder encoder;
    private AccountService service;
    private ThanhVienBQT user;

    @BeforeEach
    void setUp() {
        repository = mock(ThanhVienBQTRepository.class);
        taiKhoanCuDanRepository = mock(TaiKhoanCuDanRepository.class);
        encoder = new BCryptPasswordEncoder();
        service = new AccountService(repository, taiKhoanCuDanRepository, encoder);

        user = new ThanhVienBQT();
        user.setTenDangNhap("ketoan_lan");
        user.setMatKhauHash(encoder.encode("matkhaucu123"));
        user.setBatBuocDoiMatKhau(true);
        when(repository.findByTenDangNhap("ketoan_lan")).thenReturn(Optional.of(user));
    }

    @Test
    void doiThanhCongThiCapNhatHashVaTatCo() {
        service.changePassword("ketoan_lan", new ChangePasswordRequest("matkhaucu123", "matkhaumoi456"));

        assertTrue(encoder.matches("matkhaumoi456", user.getMatKhauHash()));
        assertFalse(user.isBatBuocDoiMatKhau());
        verify(repository).save(user);
    }

    @Test
    void saiMatKhauCuThiBaoLoiVaKhongLuu() {
        assertThrows(BusinessException.class, () ->
                service.changePassword("ketoan_lan", new ChangePasswordRequest("sai-roi", "matkhaumoi456")));

        verify(repository, never()).save(any());
    }

    @Test
    void matKhauMoiTrungMatKhauCuThiBaoLoi() {
        assertThrows(BusinessException.class, () ->
                service.changePassword("ketoan_lan", new ChangePasswordRequest("matkhaucu123", "matkhaucu123")));

        verify(repository, never()).save(any());
    }

    @Test
    void taiKhoanCuDanDoiMatKhauThanhCong() {
        TaiKhoanCuDan tk = new TaiKhoanCuDan();
        tk.setMaTKCuDan("TKCD001");
        tk.setTenDangNhap("cudan_501");
        tk.setMatKhauHash(encoder.encode("matkhaucu123"));
        tk.setBatBuocDoiMatKhau(true);
        when(repository.findByTenDangNhap("cudan_501")).thenReturn(Optional.empty());
        when(taiKhoanCuDanRepository.findByTenDangNhap("cudan_501")).thenReturn(Optional.of(tk));

        service.changePassword("cudan_501", new ChangePasswordRequest("matkhaucu123", "matkhaumoi789"));

        assertTrue(encoder.matches("matkhaumoi789", tk.getMatKhauHash()));
        assertFalse(tk.isBatBuocDoiMatKhau());
        verify(taiKhoanCuDanRepository).save(tk);
    }
}