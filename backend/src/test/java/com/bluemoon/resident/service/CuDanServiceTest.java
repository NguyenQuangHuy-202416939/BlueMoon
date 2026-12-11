package com.bluemoon.resident.service;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.resident.dto.BienDongRequest;
import com.bluemoon.resident.dto.BienDongResponse;
import com.bluemoon.resident.dto.NhanKhauRequest;
import com.bluemoon.resident.dto.NhanKhauResponse;
import com.bluemoon.resident.entity.*;
import com.bluemoon.resident.repository.*;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CuDanServiceTest {

    private NhanKhauRepository nhanKhauRepository;
    private HoGiaDinhRepository hoGiaDinhRepository;
    private NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private BienDongNhanKhauRepository bienDongRepository;
    private ThanhVienBQTRepository thanhVienBQTRepository;
    private CanHoService canHoService;
    private CanHoRepository canHoRepository;
    private PhuongTienRepository phuongTienRepository;
    private CuDanService service;

    private ThanhVienBQT canBo;
    private CanHo canHo;

    @BeforeEach
    void setUp() {
        nhanKhauRepository = mock(NhanKhauRepository.class);
        hoGiaDinhRepository = mock(HoGiaDinhRepository.class);
        nhanKhauHoGiaDinhRepository = mock(NhanKhauHoGiaDinhRepository.class);
        bienDongRepository = mock(BienDongNhanKhauRepository.class);
        thanhVienBQTRepository = mock(ThanhVienBQTRepository.class);
        canHoService = mock(CanHoService.class);
        canHoRepository = mock(CanHoRepository.class);
        phuongTienRepository = mock(PhuongTienRepository.class);
        when(phuongTienRepository.findByMaHGDAndTrangThai(any(), any())).thenReturn(List.of());

        service = new CuDanService(
                nhanKhauRepository,
                hoGiaDinhRepository,
                nhanKhauHoGiaDinhRepository,
                bienDongRepository,
                thanhVienBQTRepository,
                canHoService,
                canHoRepository,
                phuongTienRepository
        );

        canBo = new ThanhVienBQT();
        canBo.setMaTV("BQT003");
        canBo.setTenDangNhap("quanly_cu");
        canBo.setHoTen("Lê Quản Lý");
        when(thanhVienBQTRepository.findByTenDangNhap("quanly_cu")).thenReturn(Optional.of(canBo));

        canHo = new CanHo();
        canHo.setMaCanHo("CH0101");
        canHo.setSoCanHo("101");
        canHo.setTang(1);
        canHo.setDienTich(new BigDecimal("100.00"));
        canHo.setTrangThai("DANG_O");
        when(canHoService.findCanHoOrThrow("CH0101")).thenReturn(canHo);

        when(bienDongRepository.save(any(BienDongNhanKhau.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hoGiaDinhRepository.save(any(HoGiaDinh.class))).thenAnswer(inv -> inv.getArgument(0));
        when(nhanKhauHoGiaDinhRepository.save(any(NhanKhauHoGiaDinh.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void chuyenDenHoChuaCoChuHoLaChuHoTrueThiThanhCong() {
        NhanKhau nk = createNhanKhau("CD001", "Nguyễn Văn A");
        when(nhanKhauRepository.findById("CD001")).thenReturn(Optional.of(nk));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD001"))
                .thenReturn(Optional.empty());
        canHo.setTrangThai("TRONG");
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH0101", "DANG_O"))
                .thenReturn(Optional.empty());

        BienDongRequest req = new BienDongRequest(
                "CD001", "CHUYEN_DEN", LocalDate.of(2026, 12, 1),
                "CH0101", "Chủ hộ", "Hà Nội", null, "Chuyển đến nhận căn hộ"
        );

        BienDongResponse res = service.recordMovement("quanly_cu", req);

        assertEquals("CHUYEN_DEN", res.loaiBienDong());

        ArgumentCaptor<NhanKhauHoGiaDinh> linkCaptor = ArgumentCaptor.forClass(NhanKhauHoGiaDinh.class);
        verify(nhanKhauHoGiaDinhRepository).save(linkCaptor.capture());
        NhanKhauHoGiaDinh savedLink = linkCaptor.getValue();
        assertTrue(savedLink.getLaChuHo());
        assertEquals("Chủ hộ", savedLink.getQuanHeVoiChuHo());
        assertEquals("DANG_O", canHo.getTrangThai());
    }

    @Test
    void chuyenDenHoDaCoChuHoLaChuHoTrueThiNemBusinessExceptionVaKhongSaveGi() {
        NhanKhau nkMoi = createNhanKhau("CD002", "Trần Thị B");
        NhanKhau nkChuCu = createNhanKhau("CD001", "Nguyễn Văn A");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh chuCuLink = createLink(hgd, nkChuCu, "Chủ hộ", true, LocalDate.of(2025, 1, 1));

        when(nhanKhauRepository.findById("CD002")).thenReturn(Optional.of(nkMoi));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD002"))
                .thenReturn(Optional.empty());
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH0101", "DANG_O"))
                .thenReturn(Optional.of(hgd));
        when(nhanKhauHoGiaDinhRepository.findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(Optional.of(chuCuLink));

        BienDongRequest req = new BienDongRequest(
                "CD002", "CHUYEN_DEN", LocalDate.of(2026, 12, 1),
                "CH0101", "Chủ hộ", "Đà Nẵng", null, "Chuyển đến làm chủ hộ"
        );

        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.recordMovement("quanly_cu", req));

        assertEquals("Hộ đã có chủ hộ. Hãy chuyển đến với vai trò thành viên, sau đó ghi biến động Đổi chủ hộ",
                ex.getMessage());
        assertTrue(chuCuLink.getLaChuHo());
        assertEquals("Chủ hộ", chuCuLink.getQuanHeVoiChuHo());
        verify(nhanKhauHoGiaDinhRepository, never()).save(any());
        verify(hoGiaDinhRepository, never()).save(any());
        verify(canHoRepository, never()).save(any());
        verify(bienDongRepository, never()).save(any());
    }

    @Test
    void chuyenDenHoDaCoChuHoLaChuHoFalseThiThanhCongVaGiuNguyenChuCu() {
        NhanKhau nkMoi = createNhanKhau("CD002", "Trần Thị B");
        NhanKhau nkChuCu = createNhanKhau("CD001", "Nguyễn Văn A");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh chuCuLink = createLink(hgd, nkChuCu, "Chủ hộ", true, LocalDate.of(2025, 1, 1));

        when(nhanKhauRepository.findById("CD002")).thenReturn(Optional.of(nkMoi));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD002"))
                .thenReturn(Optional.empty());
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH0101", "DANG_O"))
                .thenReturn(Optional.of(hgd));
        when(nhanKhauHoGiaDinhRepository.findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(Optional.of(chuCuLink));

        BienDongRequest req = new BienDongRequest(
                "CD002", "CHUYEN_DEN", LocalDate.of(2026, 12, 1),
                "CH0101", "Vợ", "Đà Nẵng", null, "Chuyển đến ở cùng gia đình"
        );

        BienDongResponse res = service.recordMovement("quanly_cu", req);

        assertEquals("CHUYEN_DEN", res.loaiBienDong());
        assertTrue(chuCuLink.getLaChuHo());
        assertEquals("Chủ hộ", chuCuLink.getQuanHeVoiChuHo());

        ArgumentCaptor<NhanKhauHoGiaDinh> linkCaptor = ArgumentCaptor.forClass(NhanKhauHoGiaDinh.class);
        verify(nhanKhauHoGiaDinhRepository, times(1)).save(linkCaptor.capture());
        NhanKhauHoGiaDinh savedLink = linkCaptor.getValue();
        assertFalse(savedLink.getLaChuHo());
        assertEquals("Vợ", savedLink.getQuanHeVoiChuHo());
        assertEquals("CD002", savedLink.getNhanKhau().getMaCuDan());
    }

    @Test
    void chuyenDiKhiLaChuHoVaConThanhVienKhacThiNemBusinessException() {
        NhanKhau nkChuHo = createNhanKhau("CD001", "Nguyễn Văn A");
        NhanKhau nkCon = createNhanKhau("CD002", "Nguyễn Văn B");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh chuHoLink = createLink(hgd, nkChuHo, "Chủ hộ", true, LocalDate.of(2025, 1, 1));
        NhanKhauHoGiaDinh conLink = createLink(hgd, nkCon, "Con", false, LocalDate.of(2025, 1, 1));

        when(nhanKhauRepository.findById("CD001")).thenReturn(Optional.of(nkChuHo));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD001"))
                .thenReturn(Optional.of(chuHoLink));
        when(nhanKhauHoGiaDinhRepository.findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(List.of(chuHoLink, conLink));

        BienDongRequest req = new BienDongRequest(
                "CD001", "CHUYEN_DI", LocalDate.of(2026, 12, 1),
                null, null, null, "TP.HCM", "Chuyển công tác"
        );

        assertThrows(BusinessException.class, () -> service.recordMovement("quanly_cu", req));
        verify(nhanKhauHoGiaDinhRepository, never()).save(any());
        verify(hoGiaDinhRepository, never()).save(any());
        verify(bienDongRepository, never()).save(any());
    }

    @Test
    void chuyenDiNguoiCuoiCungThiHoThanhDaChuyenDiVaCanHoThanhTrong() {
        NhanKhau nk = createNhanKhau("CD001", "Nguyễn Văn A");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh activeLink = createLink(hgd, nk, "Chủ hộ", true, LocalDate.of(2025, 1, 1));
        LocalDate ngayDi = LocalDate.of(2026, 12, 1);

        when(nhanKhauRepository.findById("CD001")).thenReturn(Optional.of(nk));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD001"))
                .thenReturn(Optional.of(activeLink));
        // Lần gọi 1 (kiểm tra thành viên khác ngoài chủ hộ): chỉ có mình chủ hộ; lần gọi 2 (sau khi đóng): rỗng
        when(nhanKhauHoGiaDinhRepository.findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(List.of(activeLink))
                .thenReturn(List.of());

        BienDongRequest req = new BienDongRequest(
                "CD001", "CHUYEN_DI", ngayDi,
                null, null, null, "TP.HCM", "Chuyển đi nơi khác"
        );

        BienDongResponse res = service.recordMovement("quanly_cu", req);

        assertEquals("CHUYEN_DI", res.loaiBienDong());
        assertEquals(ngayDi, activeLink.getNgayRoiHo());
        assertEquals("DA_CHUYEN_DI", hgd.getTrangThai());
        assertEquals(ngayDi, hgd.getNgayRoiDi());
        assertEquals("TRONG", canHo.getTrangThai());
        verify(hoGiaDinhRepository).save(hgd);
        verify(canHoRepository).save(canHo);
        verify(bienDongRepository, times(1)).save(any(BienDongNhanKhau.class));
    }

    @Test
    void chuyenDiNguoiCuoiCungTuDongNgungGuiPhuongTienDangGui() {
        NhanKhau nk = createNhanKhau("CD001", "Nguyễn Văn A");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh activeLink = createLink(hgd, nk, "Chủ hộ", true, LocalDate.of(2025, 1, 1));
        LocalDate ngayDi = LocalDate.of(2026, 12, 5);

        PhuongTien xe = new PhuongTien();
        xe.setMaPhuongTien("PT001");
        xe.setMaHGD("HGD001");
        xe.setBienSoXe("30A-123.45");
        xe.setLoaiXe("O_TO");
        xe.setTrangThai("DANG_GUI");
        xe.setNgayBatDauGui(LocalDate.of(2025, 2, 1));

        when(nhanKhauRepository.findById("CD001")).thenReturn(Optional.of(nk));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD001"))
                .thenReturn(Optional.of(activeLink));
        when(nhanKhauHoGiaDinhRepository.findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(List.of(activeLink))
                .thenReturn(List.of());
        when(phuongTienRepository.findByMaHGDAndTrangThai("HGD001", "DANG_GUI"))
                .thenReturn(List.of(xe));

        BienDongRequest req = new BienDongRequest(
                "CD001", "CHUYEN_DI", ngayDi,
                null, null, null, "Đà Nẵng", "Chuyển đi cả hộ"
        );

        service.recordMovement("quanly_cu", req);

        assertEquals("NGUNG_GUI", xe.getTrangThai());
        assertEquals(ngayDi, xe.getNgayKetThucGui());
        verify(phuongTienRepository).saveAll(List.of(xe));
    }

    @Test
    void doiChuHoThanhCongGhiMotBienDongVaChiCoMotChuHoHienHanh() {
        NhanKhau nkChuCu = createNhanKhau("CD001", "Nguyễn Văn A");
        NhanKhau nkChuMoi = createNhanKhau("CD002", "Trần Thị B");
        HoGiaDinh hgd = createHoGiaDinh("HGD001", canHo, "Hộ ông/bà Nguyễn Văn A");
        NhanKhauHoGiaDinh chuCuLink = createLink(hgd, nkChuCu, "Chủ hộ", true, LocalDate.of(2025, 1, 1));
        NhanKhauHoGiaDinh chuMoiLink = createLink(hgd, nkChuMoi, "Vợ", false, LocalDate.of(2025, 1, 1));

        when(nhanKhauRepository.findById("CD002")).thenReturn(Optional.of(nkChuMoi));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD002"))
                .thenReturn(Optional.of(chuMoiLink));
        when(nhanKhauHoGiaDinhRepository.findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(Optional.of(chuCuLink));

        BienDongRequest req = new BienDongRequest(
                "CD002", "DOI_CHU_HO", LocalDate.of(2026, 12, 1),
                null, null, null, null, "Đổi chủ hộ sang vợ"
        );

        BienDongResponse res = service.recordMovement("quanly_cu", req);

        assertEquals("DOI_CHU_HO", res.loaiBienDong());
        assertFalse(chuCuLink.getLaChuHo());
        assertEquals("Thành viên", chuCuLink.getQuanHeVoiChuHo());
        assertNull(chuCuLink.getNgayRoiHo());

        assertTrue(chuMoiLink.getLaChuHo());
        assertEquals("Chủ hộ", chuMoiLink.getQuanHeVoiChuHo());
        assertNull(chuMoiLink.getNgayRoiHo());
        assertEquals("Hộ ông/bà Trần Thị B", hgd.getTenHo());

        long activeChuHoCount = Stream.of(chuCuLink, chuMoiLink)
                .filter(l -> Boolean.TRUE.equals(l.getLaChuHo()) && l.getNgayRoiHo() == null)
                .count();
        assertEquals(1, activeChuHoCount);
        verify(bienDongRepository, times(1)).save(any(BienDongNhanKhau.class));
    }

    @Test
    void nguoiDangCuTruOCanHoKhacMaChuyenDenThiNemBusinessException() {
        NhanKhau nk = createNhanKhau("CD001", "Nguyễn Văn A");
        HoGiaDinh hgdKhac = createHoGiaDinh("HGD099", canHo, "Hộ khác");
        NhanKhauHoGiaDinh linkKhac = createLink(hgdKhac, nk, "Thành viên", false, LocalDate.of(2025, 1, 1));

        when(nhanKhauRepository.findById("CD001")).thenReturn(Optional.of(nk));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull("CD001"))
                .thenReturn(Optional.of(linkKhac));

        BienDongRequest req = new BienDongRequest(
                "CD001", "CHUYEN_DEN", LocalDate.of(2026, 12, 1),
                "CH0101", "Thành viên", null, null, "Chuyển đến căn mới"
        );

        assertThrows(BusinessException.class, () -> service.recordMovement("quanly_cu", req));
        verify(nhanKhauHoGiaDinhRepository, never()).save(any());
        verify(bienDongRepository, never()).save(any());
    }

    @Test
    void taoNhanKhauVoiCCCDRongDuocChuanHoaThanhNull() {
        when(nhanKhauRepository.save(any(NhanKhau.class))).thenAnswer(inv -> inv.getArgument(0));
        when(nhanKhauHoGiaDinhRepository.findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(any()))
                .thenReturn(Optional.empty());

        NhanKhauRequest req = new NhanKhauRequest(
                "Nguyễn Văn A", LocalDate.of(1990, 1, 1), "Nam",
                "", "   ", null,
                null, null, null, null, null, null
        );

        NhanKhauResponse res = service.create("quanly_cu", req);

        assertNull(res.soCCCD());
        assertNull(res.soDienThoai());
        verify(nhanKhauRepository, never()).existsBySoCCCD(any());

        ArgumentCaptor<NhanKhau> captor = ArgumentCaptor.forClass(NhanKhau.class);
        verify(nhanKhauRepository).save(captor.capture());
        assertNull(captor.getValue().getSoCCCD());
        assertNull(captor.getValue().getSoDienThoai());
    }

    @Test
    void taoNhanKhauVoiCCCDTrungThiNemBusinessException() {
        when(nhanKhauRepository.existsBySoCCCD("001090001234")).thenReturn(true);

        NhanKhauRequest req = new NhanKhauRequest(
                "Nguyễn Văn A", LocalDate.of(1990, 1, 1), "Nam",
                "001090001234", "0912345678", null,
                null, null, null, null, null, null
        );

        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.create("quanly_cu", req));

        assertEquals("Số CCCD 001090001234 đã tồn tại trong hệ thống", ex.getMessage());
        verify(nhanKhauRepository, never()).save(any());
    }

    private NhanKhau createNhanKhau(String maCuDan, String hoTen) {
        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan(maCuDan);
        nk.setHoTen(hoTen);
        nk.setNgaySinh(LocalDate.of(1990, 1, 1));
        nk.setGioiTinh("Nam");
        return nk;
    }

    private HoGiaDinh createHoGiaDinh(String maHGD, CanHo canHo, String tenHo) {
        HoGiaDinh hgd = new HoGiaDinh();
        hgd.setMaHGD(maHGD);
        hgd.setCanHo(canHo);
        hgd.setTenHo(tenHo);
        hgd.setTrangThai("DANG_O");
        hgd.setNgayLapHo(LocalDate.of(2025, 1, 1));
        return hgd;
    }

    private NhanKhauHoGiaDinh createLink(HoGiaDinh hgd, NhanKhau nk, String quanHe, boolean laChuHo, LocalDate ngayVao) {
        NhanKhauHoGiaDinh link = new NhanKhauHoGiaDinh();
        link.setId(new NhanKhauHoGiaDinhId(hgd.getMaHGD(), nk.getMaCuDan(), ngayVao));
        link.setHoGiaDinh(hgd);
        link.setNhanKhau(nk);
        link.setQuanHeVoiChuHo(quanHe);
        link.setLaChuHo(laChuHo);
        return link;
    }
}
