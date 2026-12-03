package com.bluemoon.account.controller;

import com.bluemoon.account.dto.ChangePasswordRequest;
import com.bluemoon.account.dto.MeResponse;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final ThanhVienBQTRepository repository;
    private final AccountService accountService;

    @GetMapping
    public MeResponse me(Authentication authentication) {
        ThanhVienBQT u = repository.findByTenDangNhap(authentication.getName()).orElseThrow();
        return new MeResponse(u.getMaTV(), u.getTenDangNhap(), u.getHoTen(), u.getEmail(),
                u.getSoDienThoai(), u.getVaiTro(), u.isBatBuocDoiMatKhau());
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(Authentication authentication,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(authentication.getName(), request);
        return ResponseEntity.noContent().build();   // 204: thành công, không có nội dung trả về
    }
}