package com.bluemoon.account.controller;

import com.bluemoon.account.dto.ChangePasswordRequest;
import com.bluemoon.account.dto.MeResponse;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.entity.VaiTro;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.service.AccountService;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final ThanhVienBQTRepository repository;
    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private final AccountService accountService;

    @GetMapping
    @Transactional(readOnly = true)
    public MeResponse me(Authentication authentication) {
        Optional<ThanhVienBQT> bqtOpt = repository.findByTenDangNhap(authentication.getName());
        if (bqtOpt.isPresent()) {
            ThanhVienBQT u = bqtOpt.get();
            return new MeResponse(u.getMaTV(), u.getTenDangNhap(), u.getHoTen(), u.getEmail(),
                    u.getSoDienThoai(), u.getVaiTro(), u.isBatBuocDoiMatKhau());
        }

        TaiKhoanCuDan tk = taiKhoanCuDanRepository.findByTenDangNhap(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));

        HoGiaDinh hgd = hoGiaDinhRepository.findById(tk.getMaHGD()).orElse(null);
        NhanKhau chuHo = nhanKhauHoGiaDinhRepository
                .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(tk.getMaHGD())
                .map(NhanKhauHoGiaDinh::getNhanKhau)
                .orElse(null);

        String tenHo = hgd != null ? hgd.getTenHo() : null;
        String soCanHo = (hgd != null && hgd.getCanHo() != null) ? hgd.getCanHo().getSoCanHo() : null;
        String hoTen = (chuHo != null && chuHo.getHoTen() != null && !chuHo.getHoTen().isBlank())
                ? chuHo.getHoTen()
                : (tenHo != null && !tenHo.isBlank() ? tenHo : tk.getTenDangNhap());
        String email = chuHo != null ? chuHo.getEmail() : null;
        String sdt = chuHo != null ? chuHo.getSoDienThoai() : null;

        return new MeResponse(
                tk.getMaTKCuDan(),
                tk.getTenDangNhap(),
                hoTen,
                email,
                sdt,
                VaiTro.CU_DAN,
                tk.isBatBuocDoiMatKhau(),
                tk.getMaHGD(),
                soCanHo,
                tenHo
        );
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(Authentication authentication,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(authentication.getName(), request);
        return ResponseEntity.noContent().build();   // 204: thành công, không có nội dung trả về
    }
}
