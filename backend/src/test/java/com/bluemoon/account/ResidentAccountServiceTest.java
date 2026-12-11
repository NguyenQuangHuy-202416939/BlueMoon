package com.bluemoon.account;

import com.bluemoon.account.dto.CreateResidentAccountRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.dto.ResidentAccountCreatedResponse;
import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.TrangThaiTaiKhoan;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.service.ResidentAccountService;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.fee.service.DebtQueryService;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ResidentAccountServiceTest {

    private TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private ThanhVienBQTRepository thanhVienBQTRepository;
    private HoGiaDinhRepository hoGiaDinhRepository;
    private NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private HoGiaDinhQueryService hoGiaDinhQueryService;
    private DebtQueryService debtQueryService;
    private PasswordEncoder encoder;
    private ResidentAccountService service;

    @BeforeEach
    void setUp() {
        taiKhoanCuDanRepository = mock(TaiKhoanCuDanRepository.class);
        thanhVienBQTRepository = mock(ThanhVienBQTRepository.class);
        hoGiaDinhRepository = mock(HoGiaDinhRepository.class);
        nhanKhauHoGiaDinhRepository = mock(NhanKhauHoGiaDinhRepository.class);
        hoGiaDinhQueryService = mock(HoGiaDinhQueryService.class);
        debtQueryService = mock(DebtQueryService.class);
        encoder = new BCryptPasswordEncoder();

        service = new ResidentAccountService(
                taiKhoanCuDanRepository,
                thanhVienBQTRepository,
                hoGiaDinhRepository,
                nhanKhauHoGiaDinhRepository,
                hoGiaDinhQueryService,
                debtQueryService,
                encoder
        );

        when(taiKhoanCuDanRepository.saveAndFlush(any(TaiKhoanCuDan.class))).thenAnswer(i -> i.getArgument(0));
        when(taiKhoanCuDanRepository.save(any(TaiKhoanCuDan.class))).thenAnswer(i -> i.getArgument(0));
        when(nhanKhauHoGiaDinhRepository.findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(any()))
                .thenReturn(Optional.empty());
        when(debtQueryService.noCuaHo(any())).thenReturn(BigDecimal.ZERO);
    }

    private HoGiaDinh household(String maHGD, String soCanHo, String trangThai) {
        CanHo ch = new CanHo();
        ch.setMaCanHo("CH" + soCanHo);
        ch.setSoCanHo(soCanHo);
        ch.setTang(5);
        HoGiaDinh h = new HoGiaDinh();
        h.setMaHGD(maHGD);
        h.setCanHo(ch);
        h.setTenHo("Hộ Phòng " + soCanHo);
        h.setTrangThai(trangThai);
        return h;
    }

    @Test
    void taoTaiKhoanTuSinhUsernameTheoSoPhongVaMatKhauTamThoi() {
        HoGiaDinh h = household("HGD010", "501", "DANG_O");
        when(hoGiaDinhRepository.findById("HGD010")).thenReturn(Optional.of(h));
        when(taiKhoanCuDanRepository.existsByMaHGD("HGD010")).thenReturn(false);
        when(taiKhoanCuDanRepository.existsByTenDangNhap("cudan_501")).thenReturn(true);
        when(taiKhoanCuDanRepository.existsByTenDangNhap("cudan_501_2")).thenReturn(false);
        when(thanhVienBQTRepository.existsByTenDangNhap(any())).thenReturn(false);

        ResidentAccountCreatedResponse res = service.create(new CreateResidentAccountRequest("HGD010", ""));

        assertEquals("TKCD001", res.account().maTKCuDan());
        assertEquals("cudan_501_2", res.account().tenDangNhap());
        assertEquals("HGD010", res.account().maHGD());
        assertEquals(TrangThaiTaiKhoan.HOAT_DONG, res.account().trangThai());
        assertTrue(res.account().batBuocDoiMatKhau());
        assertEquals(12, res.matKhauTamThoi().length());
    }

    @Test
    void khongChoCapTaiKhoanChoHoDaChuyenDiHoacDaCoTaiKhoan() {
        HoGiaDinh movedOut = household("HGD011", "502", "DA_CHUYEN_DI");
        when(hoGiaDinhRepository.findById("HGD011")).thenReturn(Optional.of(movedOut));

        assertThrows(BusinessException.class,
                () -> service.create(new CreateResidentAccountRequest("HGD011", null)));

        HoGiaDinh active = household("HGD012", "503", "DANG_O");
        when(hoGiaDinhRepository.findById("HGD012")).thenReturn(Optional.of(active));
        when(taiKhoanCuDanRepository.existsByMaHGD("HGD012")).thenReturn(true);

        assertThrows(BusinessException.class,
                () -> service.create(new CreateResidentAccountRequest("HGD012", null)));
    }

    @Test
    void khongChoTrungTenDangNhapVoiTaiKhoanBQT() {
        HoGiaDinh active = household("HGD013", "504", "DANG_O");
        when(hoGiaDinhRepository.findById("HGD013")).thenReturn(Optional.of(active));
        when(thanhVienBQTRepository.existsByTenDangNhap("admin_dung")).thenReturn(true);

        assertThrows(BusinessException.class,
                () -> service.create(new CreateResidentAccountRequest("HGD013", "admin_dung")));
    }

    @Test
    void khoaVaDatLaiMatKhauThanhCong() {
        TaiKhoanCuDan tk = new TaiKhoanCuDan();
        tk.setMaTKCuDan("TKCD001");
        tk.setMaHGD("HGD001");
        tk.setTenDangNhap("cudan_501");
        tk.setMatKhauHash(encoder.encode("cu123456"));
        tk.setTrangThai(TrangThaiTaiKhoan.HOAT_DONG);
        tk.setBatBuocDoiMatKhau(false);

        when(taiKhoanCuDanRepository.findById("TKCD001")).thenReturn(Optional.of(tk));
        when(hoGiaDinhRepository.findById("HGD001")).thenReturn(Optional.of(household("HGD001", "501", "DANG_O")));

        var locked = service.setLocked("TKCD001", true);
        assertEquals(TrangThaiTaiKhoan.BI_KHOA, locked.trangThai());

        PasswordResetResponse reset = service.resetPassword("TKCD001");
        assertTrue(encoder.matches(reset.matKhauTamThoi(), tk.getMatKhauHash()));
        assertTrue(tk.isBatBuocDoiMatKhau());
    }
}
