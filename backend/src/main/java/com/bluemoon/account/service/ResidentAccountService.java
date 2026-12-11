package com.bluemoon.account.service;

import com.bluemoon.account.dto.CreateResidentAccountRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.dto.ResidentAccountCreatedResponse;
import com.bluemoon.account.dto.ResidentAccountResponse;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.service.DebtQueryService;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ResidentAccountService {

    private static final String KY_TU = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private static final int DO_DAI_MAT_KHAU = 12;

    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final ThanhVienBQTRepository thanhVienBQTRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final DebtQueryService debtQueryService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    @Transactional(readOnly = true)
    public List<ResidentAccountResponse> list() {
        List<TaiKhoanCuDan> accounts = taiKhoanCuDanRepository.findAll(Sort.by("maTKCuDan"));
        if (accounts.isEmpty()) {
            return List.of();
        }

        List<String> maHGDs = accounts.stream().map(TaiKhoanCuDan::getMaHGD).distinct().toList();
        Map<String, HoGiaDinh> hgdMap = hoGiaDinhRepository.findAllById(maHGDs).stream()
                .collect(Collectors.toMap(HoGiaDinh::getMaHGD, Function.identity()));
        Map<String, NhanKhau> chuHoMap = nhanKhauHoGiaDinhRepository.findChuHoByMaHGDs(maHGDs).stream()
                .collect(Collectors.toMap(
                        n -> n.getHoGiaDinh().getMaHGD(),
                        NhanKhauHoGiaDinh::getNhanKhau,
                        (a, b) -> a));
        Map<String, BigDecimal> debtMap = debtQueryService.noTheoHo(null);

        return accounts.stream()
                .map(tk -> toResponse(tk, hgdMap.get(tk.getMaHGD()), chuHoMap.get(tk.getMaHGD()),
                        debtMap.getOrDefault(tk.getMaHGD(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HoDangOResponse> listHouseholdsWithoutAccount() {
        Set<String> hasAccount = taiKhoanCuDanRepository.findAll().stream()
                .map(TaiKhoanCuDan::getMaHGD)
                .collect(Collectors.toSet());
        return hoGiaDinhQueryService.findAllHoDangO().stream()
                .filter(h -> !hasAccount.contains(h.maHGD()))
                .toList();
    }

    @Transactional
    public ResidentAccountCreatedResponse create(CreateResidentAccountRequest request) {
        String maHGD = request.maHGD().trim();
        HoGiaDinh hgd = hoGiaDinhRepository.findById(maHGD)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hộ gia đình " + maHGD));

        if (!"DANG_O".equals(hgd.getTrangThai())) {
            throw new BusinessException("Chỉ có thể cấp tài khoản mới cho hộ đang sinh sống");
        }
        if (taiKhoanCuDanRepository.existsByMaHGD(maHGD)) {
            throw new BusinessException("Hộ gia đình " + maHGD + " đã được cấp tài khoản cư dân");
        }

        String username = resolveUsername(request.tenDangNhap(), hgd);
        if (usernameExists(username)) {
            throw new BusinessException("Tên đăng nhập '" + username + "' đã tồn tại trong hệ thống");
        }

        String matKhauTamThoi = sinhMatKhau();

        TaiKhoanCuDan tk = new TaiKhoanCuDan();
        tk.setMaTKCuDan(sinhMaTK());
        tk.setMaHGD(maHGD);
        tk.setTenDangNhap(username);
        tk.setMatKhauHash(passwordEncoder.encode(matKhauTamThoi));
        tk.setTrangThai(TrangThaiTaiKhoan.HOAT_DONG);
        tk.setBatBuocDoiMatKhau(true);

        TaiKhoanCuDan saved = taiKhoanCuDanRepository.saveAndFlush(tk);
        return new ResidentAccountCreatedResponse(buildSingleResponse(saved, hgd), matKhauTamThoi);
    }

    @Transactional
    public ResidentAccountResponse setLocked(String maTKCuDan, boolean khoa) {
        TaiKhoanCuDan tk = timTheoMa(maTKCuDan);
        tk.setTrangThai(khoa ? TrangThaiTaiKhoan.BI_KHOA : TrangThaiTaiKhoan.HOAT_DONG);
        TaiKhoanCuDan saved = taiKhoanCuDanRepository.save(tk);
        HoGiaDinh hgd = hoGiaDinhRepository.findById(saved.getMaHGD()).orElse(null);
        return buildSingleResponse(saved, hgd);
    }

    @Transactional
    public PasswordResetResponse resetPassword(String maTKCuDan) {
        TaiKhoanCuDan tk = timTheoMa(maTKCuDan);
        String matKhauTamThoi = sinhMatKhau();
        tk.setMatKhauHash(passwordEncoder.encode(matKhauTamThoi));
        tk.setBatBuocDoiMatKhau(true);
        taiKhoanCuDanRepository.save(tk);
        return new PasswordResetResponse(matKhauTamThoi);
    }

    private ResidentAccountResponse buildSingleResponse(TaiKhoanCuDan tk, HoGiaDinh hgd) {
        NhanKhau chuHo = nhanKhauHoGiaDinhRepository
                .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(tk.getMaHGD())
                .map(NhanKhauHoGiaDinh::getNhanKhau)
                .orElse(null);
        BigDecimal tongNo = debtQueryService.noCuaHo(tk.getMaHGD());
        return toResponse(tk, hgd, chuHo, tongNo != null ? tongNo : BigDecimal.ZERO);
    }

    private ResidentAccountResponse toResponse(TaiKhoanCuDan tk, HoGiaDinh hgd, NhanKhau chuHo, BigDecimal tongNo) {
        CanHo canHo = hgd != null ? hgd.getCanHo() : null;
        return new ResidentAccountResponse(
                tk.getMaTKCuDan(),
                tk.getTenDangNhap(),
                tk.getMaHGD(),
                hgd != null ? hgd.getTenHo() : tk.getMaHGD(),
                hgd != null ? hgd.getTrangThai() : null,
                canHo != null ? canHo.getMaCanHo() : null,
                canHo != null ? canHo.getSoCanHo() : null,
                canHo != null ? canHo.getTang() : null,
                chuHo != null ? chuHo.getHoTen() : null,
                chuHo != null ? chuHo.getSoDienThoai() : null,
                chuHo != null ? chuHo.getEmail() : null,
                tk.getTrangThai(),
                tk.isBatBuocDoiMatKhau(),
                tk.getNgayTao(),
                tongNo
        );
    }

    private TaiKhoanCuDan timTheoMa(String maTKCuDan) {
        return taiKhoanCuDanRepository.findById(maTKCuDan)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản cư dân " + maTKCuDan));
    }

    private boolean usernameExists(String username) {
        return thanhVienBQTRepository.existsByTenDangNhap(username)
                || taiKhoanCuDanRepository.existsByTenDangNhap(username);
    }

    private String resolveUsername(String requested, HoGiaDinh hgd) {
        if (requested != null && !requested.isBlank()) {
            return requested.trim().toLowerCase(Locale.ROOT);
        }
        String rawRoom = (hgd.getCanHo() != null && hgd.getCanHo().getSoCanHo() != null)
                ? hgd.getCanHo().getSoCanHo()
                : hgd.getMaHGD();
        String slug = Normalizer.normalize(rawRoom, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
        if (slug.isBlank()) {
            slug = hgd.getMaHGD().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        }
        String base = "cudan_" + slug;
        if (!usernameExists(base)) {
            return base;
        }
        int suffix = 2;
        while (usernameExists(base + "_" + suffix)) {
            suffix++;
        }
        return base + "_" + suffix;
    }

    private String sinhMaTK() {
        int next = taiKhoanCuDanRepository.findTopByOrderByMaTKCuDanDesc()
                .map(tk -> {
                    String num = tk.getMaTKCuDan().replaceAll("\\D+", "");
                    return num.isEmpty() ? 1 : Integer.parseInt(num) + 1;
                })
                .orElse(1);
        String code = String.format("TKCD%03d", next);
        while (taiKhoanCuDanRepository.existsById(code)) {
            next++;
            code = String.format("TKCD%03d", next);
        }
        return code;
    }

    private String sinhMatKhau() {
        StringBuilder sb = new StringBuilder(DO_DAI_MAT_KHAU);
        for (int i = 0; i < DO_DAI_MAT_KHAU; i++) {
            sb.append(KY_TU.charAt(random.nextInt(KY_TU.length())));
        }
        return sb.toString();
    }
}
