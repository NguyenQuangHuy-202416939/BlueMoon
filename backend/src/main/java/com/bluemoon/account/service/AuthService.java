package com.bluemoon.account.service;

import com.bluemoon.account.dto.LoginRequest;
import com.bluemoon.account.dto.LoginResponse;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.security.JwtService;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String LOI_CHUNG = "Sai tên đăng nhập hoặc mật khẩu";

    private final AuthenticationManager authenticationManager;
    private final ThanhVienBQTRepository repository;
    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final JwtService jwtService;

    public LoginResponse login(LoginRequest request) {
        String username = request.tenDangNhap().trim();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, request.matKhau()));
        } catch (AuthenticationException e) {
            // sai user, sai mật khẩu, tài khoản bị khóa: đều trả MỘT thông báo chung
            throw new BadCredentialsException(LOI_CHUNG);
        }

        Optional<ThanhVienBQT> bqtOpt = repository.findByTenDangNhap(username);
        if (bqtOpt.isPresent()) {
            ThanhVienBQT user = bqtOpt.get();
            String token = jwtService.generateToken(user.getTenDangNhap());
            return new LoginResponse(token, "Bearer", user.getHoTen(), user.getVaiTro(), user.isBatBuocDoiMatKhau());
        }

        TaiKhoanCuDan tk = taiKhoanCuDanRepository.findByTenDangNhap(username)
                .orElseThrow(() -> new BadCredentialsException(LOI_CHUNG));

        String displayName = tk.getTenDangNhap();
        try {
            HoInfoResponse ho = hoGiaDinhQueryService.findHoByMaHGD(tk.getMaHGD());
            displayName = (ho.tenChuHo() != null && !ho.tenChuHo().isBlank())
                    ? ho.tenChuHo()
                    : (ho.tenHo() != null && !ho.tenHo().isBlank() ? ho.tenHo() : tk.getTenDangNhap());
        } catch (Exception ignored) {
            // fallback tên đăng nhập nếu dữ liệu hộ chưa đầy đủ
        }

        String token = jwtService.generateToken(tk.getTenDangNhap());
        return new LoginResponse(token, "Bearer", displayName, VaiTro.CU_DAN, tk.isBatBuocDoiMatKhau());
    }
}
