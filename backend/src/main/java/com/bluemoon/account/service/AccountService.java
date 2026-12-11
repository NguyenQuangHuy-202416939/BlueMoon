package com.bluemoon.account.service;

import com.bluemoon.account.dto.ChangePasswordRequest;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final ThanhVienBQTRepository repository;
    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public void changePassword(String tenDangNhap, ChangePasswordRequest request) {
        Optional<ThanhVienBQT> bqtOpt = repository.findByTenDangNhap(tenDangNhap);
        if (bqtOpt.isPresent()) {
            ThanhVienBQT user = bqtOpt.get();
            validateNewPassword(request, user.getMatKhauHash());
            user.setMatKhauHash(passwordEncoder.encode(request.matKhauMoi()));
            user.setBatBuocDoiMatKhau(false);
            repository.save(user);
            return;
        }

        TaiKhoanCuDan tk = taiKhoanCuDanRepository.findByTenDangNhap(tenDangNhap)
                .orElseThrow(() -> new BusinessException("Không tìm thấy tài khoản"));

        validateNewPassword(request, tk.getMatKhauHash());
        tk.setMatKhauHash(passwordEncoder.encode(request.matKhauMoi()));
        tk.setBatBuocDoiMatKhau(false);
        taiKhoanCuDanRepository.save(tk);
    }

    private void validateNewPassword(ChangePasswordRequest request, String currentHash) {
        if (!passwordEncoder.matches(request.matKhauCu(), currentHash)) {
            throw new BusinessException("Mật khẩu cũ không đúng");
        }
        if (request.matKhauCu().equals(request.matKhauMoi())) {
            throw new BusinessException("Mật khẩu mới phải khác mật khẩu cũ");
        }
    }
}
