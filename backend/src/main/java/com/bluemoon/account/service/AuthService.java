package com.bluemoon.account.service;

import com.bluemoon.account.dto.LoginRequest;
import com.bluemoon.account.dto.LoginResponse;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String LOI_CHUNG = "Sai tên đăng nhập hoặc mật khẩu";

    private final AuthenticationManager authenticationManager;
    private final ThanhVienBQTRepository repository;
    private final JwtService jwtService;

    public LoginResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.tenDangNhap(), request.matKhau()));
        } catch (AuthenticationException e) {
            // sai user, sai mật khẩu, tài khoản bị khóa: đều trả MỘT thông báo chung
            throw new BadCredentialsException(LOI_CHUNG);
        }

        ThanhVienBQT user = repository.findByTenDangNhap(request.tenDangNhap())
                .orElseThrow(() -> new BadCredentialsException(LOI_CHUNG));

        String token = jwtService.generateToken(user.getTenDangNhap());
        return new LoginResponse(token, "Bearer", user.getHoTen(), user.getVaiTro(), user.isBatBuocDoiMatKhau());
    }
}