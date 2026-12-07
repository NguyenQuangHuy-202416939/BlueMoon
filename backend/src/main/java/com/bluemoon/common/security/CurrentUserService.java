package com.bluemoon.common.security;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lấy thông tin thành viên BQT đang đăng nhập từ {@link SecurityContextHolder}.
 * <p>
 * Các module khác dùng service này để điền {@code DotThu.MaNguoiTao},
 * {@code ThongBaoThu.MaNguoiLap}, {@code ThanhToan.MaNguoiXacNhan};
 * client không bao giờ được gửi "người thực hiện" lên.
 */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final ThanhVienBQTRepository thanhVienBQTRepository;

    /**
     * Lấy tên đăng nhập của người dùng hiện tại từ SecurityContextHolder.
     */
    public String getTenDangNhap() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null
                || !auth.isAuthenticated()
                || auth instanceof AnonymousAuthenticationToken
                || auth.getName() == null
                || auth.getName().isBlank()
                || "anonymousUser".equals(auth.getPrincipal())) {
            throw new BusinessException("Chưa đăng nhập");
        }
        return auth.getName();
    }

    /**
     * Tra {@link ThanhVienBQTRepository} theo tên đăng nhập hiện tại và trả về {@code MaTV}.
     */
    @Transactional(readOnly = true)
    public String getMaTV() {
        String tenDangNhap = getTenDangNhap();
        ThanhVienBQT tv = thanhVienBQTRepository.findByTenDangNhap(tenDangNhap)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản: " + tenDangNhap));
        return tv.getMaTV();
    }
}
