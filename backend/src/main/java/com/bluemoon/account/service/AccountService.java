package com.bluemoon.account.service;

import com.bluemoon.account.dto.ChangePasswordRequest;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final ThanhVienBQTRepository repository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public void changePassword(String tenDangNhap, ChangePasswordRequest request) {
        ThanhVienBQT user = repository.findByTenDangNhap(tenDangNhap)
                .orElseThrow(() -> new BusinessException("Không tìm thấy tài khoản"));

        if (!passwordEncoder.matches(request.matKhauCu(), user.getMatKhauHash())) {
            throw new BusinessException("Mật khẩu cũ không đúng");
        }
        if (request.matKhauCu().equals(request.matKhauMoi())) {
            throw new BusinessException("Mật khẩu mới phải khác mật khẩu cũ");
        }

        user.setMatKhauHash(passwordEncoder.encode(request.matKhauMoi()));
        user.setBatBuocDoiMatKhau(false);
        repository.save(user);
    }
}