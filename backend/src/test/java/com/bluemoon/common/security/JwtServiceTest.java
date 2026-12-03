package com.bluemoon.common.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = "khoa-bi-mat-chi-dung-trong-test-dai-hon-32-ky-tu";

    @Test
    void taoTokenRoiDocLaiDuocUsername() {
        JwtService service = new JwtService(SECRET, 3600000);

        String token = service.generateToken("ketoan_lan");

        assertEquals("ketoan_lan", service.extractUsername(token).orElseThrow());
    }

    @Test
    void tokenHetHanThiBiTuChoi() {
        JwtService service = new JwtService(SECRET, -1000); // đã hết hạn từ trước

        String token = service.generateToken("ketoan_lan");

        assertTrue(service.extractUsername(token).isEmpty());
    }

    @Test
    void tokenBiSuaThiBiTuChoi() {
        JwtService service = new JwtService(SECRET, 3600000);
        String token = service.generateToken("ketoan_lan");

        String biSua = token.substring(0, token.length() - 3) + "abc";

        assertTrue(service.extractUsername(biSua).isEmpty());
    }

    @Test
    void tokenKyBangKhoaKhacThiBiTuChoi() {
        JwtService nguoiTao = new JwtService("khoa-cua-ke-xau-cung-dai-hon-32-ky-tu-nhe", 3600000);
        JwtService server = new JwtService(SECRET, 3600000);

        String tokenGia = nguoiTao.generateToken("admin_dung");

        assertTrue(server.extractUsername(tokenGia).isEmpty());
    }
}
