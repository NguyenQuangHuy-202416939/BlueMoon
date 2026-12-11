package com.bluemoon.common.security;

import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final ThanhVienBQTRepository repository;
    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Optional<ThanhVienBQT> bqtOpt = repository.findByTenDangNhap(username);
        if (bqtOpt.isPresent()) {
            ThanhVienBQT tv = bqtOpt.get();
            return User.withUsername(tv.getTenDangNhap())
                    .password(tv.getMatKhauHash())
                    .roles(tv.getVaiTro().name())   // tự thêm tiền tố ROLE_
                    .disabled(tv.getTrangThai() == TrangThaiTaiKhoan.BI_KHOA)
                    .build();
        }

        TaiKhoanCuDan tk = taiKhoanCuDanRepository.findByTenDangNhap(username)
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản"));

        return User.withUsername(tk.getTenDangNhap())
                .password(tk.getMatKhauHash())
                .roles(VaiTro.CU_DAN.name())
                .disabled(tk.getTrangThai() == TrangThaiTaiKhoan.BI_KHOA)
                .build();
    }
}
