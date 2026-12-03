package com.bluemoon.account.controller;

import com.bluemoon.account.dto.MeResponse;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final ThanhVienBQTRepository repository;

    @GetMapping
    public MeResponse me(Authentication authentication) {
        ThanhVienBQT u = repository.findByTenDangNhap(authentication.getName()).orElseThrow();
        return new MeResponse(u.getMaTV(), u.getTenDangNhap(), u.getHoTen(), u.getEmail(),
                u.getSoDienThoai(), u.getVaiTro(), u.isBatBuocDoiMatKhau());
    }
}