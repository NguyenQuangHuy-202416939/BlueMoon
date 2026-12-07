package com.bluemoon.resident.service;

import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HoGiaDinhQueryServiceTest {

    private HoGiaDinhRepository hoGiaDinhRepository;
    private NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private HoGiaDinhQueryService service;

    @BeforeEach
    void setUp() {
        hoGiaDinhRepository = mock(HoGiaDinhRepository.class);
        nhanKhauHoGiaDinhRepository = mock(NhanKhauHoGiaDinhRepository.class);
        service = new HoGiaDinhQueryService(hoGiaDinhRepository, nhanKhauHoGiaDinhRepository);
    }

    @Test
    void danhSachRongThiTraListRong() {
        when(hoGiaDinhRepository.findAllDangOWithCanHo()).thenReturn(List.of());

        List<HoDangOResponse> result = service.findAllHoDangO();

        assertTrue(result.isEmpty());
        verifyNoInteractions(nhanKhauHoGiaDinhRepository);
    }

    @Test
    void haiHoDangOCoChuHoThiMapDungThongTin() {
        // Căn 100.00 m² để đối chiếu nghiệp vụ thu phí (100 * 2.500 + 100 * 7.000 = 950.000 đ ở module Thu phí)
        HoGiaDinh hgd1 = createHoGiaDinh("HGD001", "Hộ ông An", "CH0101", "101", 1, new BigDecimal("100.00"));
        HoGiaDinh hgd2 = createHoGiaDinh("HGD002", "Hộ bà Bình", "CH0202", "202", 2, new BigDecimal("75.50"));

        NhanKhauHoGiaDinh chuHo1 = createChuHo(hgd1, "Nguyễn Văn An", "0901111111");
        NhanKhauHoGiaDinh chuHo2 = createChuHo(hgd2, "Trần Thị Bình", "0902222222");

        when(hoGiaDinhRepository.findAllDangOWithCanHo()).thenReturn(List.of(hgd1, hgd2));
        when(nhanKhauHoGiaDinhRepository.findChuHoByMaHGDs(List.of("HGD001", "HGD002")))
                .thenReturn(List.of(chuHo1, chuHo2));

        List<HoDangOResponse> result = service.findAllHoDangO();

        assertEquals(2, result.size());

        HoDangOResponse r1 = result.get(0);
        assertEquals("HGD001", r1.maHGD());
        assertEquals("Hộ ông An", r1.tenHo());
        assertEquals("CH0101", r1.maCanHo());
        assertEquals("101", r1.soCanHo());
        assertEquals(1, r1.tang());
        assertEquals(0, new BigDecimal("100.00").compareTo(r1.dienTich()));
        assertEquals("Nguyễn Văn An", r1.tenChuHo());
        assertEquals("0901111111", r1.soDienThoaiChuHo());

        HoDangOResponse r2 = result.get(1);
        assertEquals("HGD002", r2.maHGD());
        assertEquals("202", r2.soCanHo());
        assertEquals(0, new BigDecimal("75.50").compareTo(r2.dienTich()));
        assertEquals("Trần Thị Bình", r2.tenChuHo());
        assertEquals("0902222222", r2.soDienThoaiChuHo());
    }

    @Test
    void hoKhongCoChuHoVanCoTrongListVoiTenChuHoNull() {
        HoGiaDinh hgdCoChuHo = createHoGiaDinh("HGD001", "Hộ ông An", "CH0101", "101", 1, new BigDecimal("100.00"));
        HoGiaDinh hgdKhongChuHo = createHoGiaDinh("HGD003", "Hộ chưa gán chủ", "CH0301", "301", 3, new BigDecimal("68.00"));

        NhanKhauHoGiaDinh chuHo1 = createChuHo(hgdCoChuHo, "Nguyễn Văn An", "0901111111");

        when(hoGiaDinhRepository.findAllDangOWithCanHo()).thenReturn(List.of(hgdCoChuHo, hgdKhongChuHo));
        when(nhanKhauHoGiaDinhRepository.findChuHoByMaHGDs(List.of("HGD001", "HGD003")))
                .thenReturn(List.of(chuHo1));

        List<HoDangOResponse> result = service.findAllHoDangO();

        assertEquals(2, result.size());
        HoDangOResponse khongChuHo = result.get(1);
        assertEquals("HGD003", khongChuHo.maHGD());
        assertEquals("301", khongChuHo.soCanHo());
        assertEquals(0, new BigDecimal("68.00").compareTo(khongChuHo.dienTich()));
        assertNull(khongChuHo.tenChuHo());
        assertNull(khongChuHo.soDienThoaiChuHo());
    }

    @Test
    void findHoDangOByMaCanHoKhongCoHoThiNemNotFoundException() {
        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH9999", "DANG_O"))
                .thenReturn(Optional.empty());

        NotFoundException ex = assertThrows(NotFoundException.class,
                () -> service.findHoDangOByMaCanHo("CH9999"));
        assertEquals("Căn hộ CH9999 hiện không có hộ đang ở", ex.getMessage());
    }

    @Test
    void findHoDangOByMaCanHoCoHoThiTraDung() {
        HoGiaDinh hgd = createHoGiaDinh("HGD001", "Hộ ông An", "CH0101", "101", 1, new BigDecimal("100.00"));
        NhanKhauHoGiaDinh chuHo = createChuHo(hgd, "Nguyễn Văn An", "0901111111");

        when(hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai("CH0101", "DANG_O"))
                .thenReturn(Optional.of(hgd));
        when(nhanKhauHoGiaDinhRepository.findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull("HGD001"))
                .thenReturn(Optional.of(chuHo));

        HoDangOResponse result = service.findHoDangOByMaCanHo("CH0101");

        assertEquals("HGD001", result.maHGD());
        assertEquals("Hộ ông An", result.tenHo());
        assertEquals("CH0101", result.maCanHo());
        assertEquals("101", result.soCanHo());
        assertEquals(1, result.tang());
        assertEquals(0, new BigDecimal("100.00").compareTo(result.dienTich()));
        assertEquals("Nguyễn Văn An", result.tenChuHo());
        assertEquals("0901111111", result.soDienThoaiChuHo());
    }

    private HoGiaDinh createHoGiaDinh(String maHGD, String tenHo, String maCanHo,
                                      String soCanHo, Integer tang, BigDecimal dienTich) {
        CanHo canHo = new CanHo();
        canHo.setMaCanHo(maCanHo);
        canHo.setSoCanHo(soCanHo);
        canHo.setTang(tang);
        canHo.setDienTich(dienTich);
        canHo.setTrangThai("CHO_THUE");

        HoGiaDinh hgd = new HoGiaDinh();
        hgd.setMaHGD(maHGD);
        hgd.setTenHo(tenHo);
        hgd.setCanHo(canHo);
        hgd.setTrangThai("DANG_O");
        return hgd;
    }

    private NhanKhauHoGiaDinh createChuHo(HoGiaDinh hgd, String hoTen, String soDienThoai) {
        NhanKhau nk = new NhanKhau();
        nk.setHoTen(hoTen);
        nk.setSoDienThoai(soDienThoai);

        NhanKhauHoGiaDinh nkh = new NhanKhauHoGiaDinh();
        nkh.setHoGiaDinh(hgd);
        nkh.setNhanKhau(nk);
        nkh.setLaChuHo(true);
        return nkh;
    }
}
