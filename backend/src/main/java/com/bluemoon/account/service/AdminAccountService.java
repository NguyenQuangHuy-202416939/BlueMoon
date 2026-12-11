package com.bluemoon.account.service;

import com.bluemoon.account.dto.AccountCreatedResponse;
import com.bluemoon.account.dto.AccountResponse;
import com.bluemoon.account.dto.CreateAccountRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminAccountService {

    // bỏ các ký tự dễ nhầm (0/O, 1/l/I) để Admin đọc mật khẩu cho người dùng không bị sai
    private static final String KY_TU = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private static final int DO_DAI_MAT_KHAU = 12;

    private final ThanhVienBQTRepository repository;
    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    @Transactional(readOnly = true)
    public List<AccountResponse> list() {
        return repository.findAll(Sort.by("maTV")).stream()
                .map(AccountResponse::from)
                .toList();
    }

    @Transactional
    public AccountCreatedResponse create(CreateAccountRequest request) {
        if (request.vaiTro() == VaiTro.CU_DAN) {
            throw new BusinessException("Vui lòng dùng chức năng cấp tài khoản Cư dân cho hộ gia đình");
        }
        if (repository.existsByTenDangNhap(request.tenDangNhap())
                || taiKhoanCuDanRepository.existsByTenDangNhap(request.tenDangNhap())) {
            throw new BusinessException("Tên đăng nhập đã tồn tại");
        }

        String matKhauTamThoi = sinhMatKhau();

        ThanhVienBQT u = new ThanhVienBQT();
        u.setMaTV(sinhMaTV());
        u.setTenDangNhap(request.tenDangNhap());
        u.setMatKhauHash(passwordEncoder.encode(matKhauTamThoi));
        u.setHoTen(request.hoTen());
        u.setEmail(request.email());
        u.setSoDienThoai(request.soDienThoai());
        u.setVaiTro(request.vaiTro());
        u.setTrangThai(TrangThaiTaiKhoan.HOAT_DONG);
        u.setBatBuocDoiMatKhau(true);

        ThanhVienBQT saved = repository.save(u);
        return new AccountCreatedResponse(AccountResponse.from(saved), matKhauTamThoi);
    }

    @Transactional
    public AccountResponse setLocked(String nguoiThucHien, String maTV, boolean khoa) {
        ThanhVienBQT u = timTheoMa(maTV);

        if (khoa && u.getTenDangNhap().equals(nguoiThucHien)) {
            throw new BusinessException("Không thể tự khóa chính tài khoản của mình");
        }

        u.setTrangThai(khoa ? TrangThaiTaiKhoan.BI_KHOA : TrangThaiTaiKhoan.HOAT_DONG);
        return AccountResponse.from(repository.save(u));
    }

    @Transactional
    public PasswordResetResponse resetPassword(String nguoiThucHien, String maTV) {
        ThanhVienBQT u = timTheoMa(maTV);

        if (u.getTenDangNhap().equals(nguoiThucHien)) {
            throw new BusinessException("Hãy dùng chức năng đổi mật khẩu cho tài khoản của chính mình");
        }

        String matKhauTamThoi = sinhMatKhau();
        u.setMatKhauHash(passwordEncoder.encode(matKhauTamThoi));
        u.setBatBuocDoiMatKhau(true);
        repository.save(u);
        return new PasswordResetResponse(matKhauTamThoi);
    }

    private ThanhVienBQT timTheoMa(String maTV) {
        return repository.findById(maTV)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
    }

    /** BQT007 -> BQT008. Bảng rỗng thì bắt đầu từ BQT001. */
    private String sinhMaTV() {
        int soTiepTheo = repository.findTopByOrderByMaTVDesc()
                .map(u -> Integer.parseInt(u.getMaTV().substring(3)) + 1)
                .orElse(1);
        return String.format("BQT%03d", soTiepTheo);
    }

    private String sinhMatKhau() {
        StringBuilder sb = new StringBuilder(DO_DAI_MAT_KHAU);
        for (int i = 0; i < DO_DAI_MAT_KHAU; i++) {
            sb.append(KY_TU.charAt(random.nextInt(KY_TU.length())));
        }
        return sb.toString();
    }
}