package com.bluemoon.common.security;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final ThanhVienBQTRepository repository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        ThanhVienBQT tv = repository.findByTenDangNhap(username)
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản"));

        return User.withUsername(tv.getTenDangNhap())
                .password(tv.getMatKhauHash())
                .roles(tv.getVaiTro().name())   // tự thêm tiền tố ROLE_
                .disabled(tv.getTrangThai() == TrangThaiTaiKhoan.BI_KHOA)
                .build();
    }
}