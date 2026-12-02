package com.bluemoon.account;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class ThanhVienBQTRepositoryTest {

    @Autowired
    private ThanhVienBQTRepository repository;

    @Test
    void timDuocKeToanLanVoiDungVaiTro() {
        ThanhVienBQT user = repository.findByTenDangNhap("ketoan_lan").orElseThrow();

        assertEquals(VaiTro.KE_TOAN, user.getVaiTro());
        assertEquals(TrangThaiTaiKhoan.HOAT_DONG, user.getTrangThai());
        assertFalse(user.isBatBuocDoiMatKhau());
        assertTrue(user.getMatKhauHash().startsWith("$2"));
        assertNotNull(user.getNgayTao());
    }

    @Test
    void khongTimThayUserKhongTonTai() {
        assertTrue(repository.findByTenDangNhap("khong_ton_tai").isEmpty());
    }
}