package com.bluemoon.statistics.service;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.statistics.dto.DebtorHouseholdResponse;
import com.bluemoon.statistics.dto.ParkingStatsResponse;
import com.bluemoon.statistics.dto.StatisticsDashboardResponse;
import com.bluemoon.statistics.repository.StatisticsQueryRepository;
import com.bluemoon.statistics.repository.StatisticsQueryRepository.*;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class StatisticsServiceTest {

    private final StatisticsQueryRepository queryRepo = mock(StatisticsQueryRepository.class);
    private final LoaiKhoanThuRepository lktRepo = mock(LoaiKhoanThuRepository.class);
    private final DotThuRepository dotRepo = mock(DotThuRepository.class);
    private final HoGiaDinhRepository hoRepo = mock(HoGiaDinhRepository.class);
    private final NhanKhauHoGiaDinhRepository nkhgdRepo = mock(NhanKhauHoGiaDinhRepository.class);
    private final ThanhVienBQTRepository tvRepo = mock(ThanhVienBQTRepository.class);
    private final PhuongTienRepository ptRepo = mock(PhuongTienRepository.class);

    private final StatisticsService service = new StatisticsService(
            queryRepo, lktRepo, dotRepo, hoRepo, nkhgdRepo, tvRepo, ptRepo);

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private static LoaiKhoanThu loai(String ma, String ten, String loaiThu, String cachTinh, String trangThai, Integer thuTu) {
        LoaiKhoanThu l = new LoaiKhoanThu();
        l.setMaLKT(ma);
        l.setTenLKT(ten);
        l.setLoaiThu(loaiThu);
        l.setCachTinh(cachTinh);
        l.setTrangThai(trangThai);
        l.setThuTuGachNo(thuTu);
        return l;
    }

    private static LoaiKhoanThu loai(String ma, String ten, String loaiThu, String trangThai, Integer thuTu) {
        return loai(ma, ten, loaiThu, "TU_NGUYEN".equals(loaiThu) ? "TU_NGUYEN" : "THEO_DIEN_TICH", trangThai, thuTu);
    }

    private static HouseholdPeriodDebtRow debtRow(String maHGD, String maDT, String kyThu,
                                                  int nam, int thang, LocalDate hanNop,
                                                  long soKhoan, String conNo) {
        return new HouseholdPeriodDebtRow() {
            @Override public String getMaHGD() { return maHGD; }
            @Override public String getMaDT() { return maDT; }
            @Override public String getKyThu() { return kyThu; }
            @Override public Integer getNam() { return nam; }
            @Override public Integer getThang() { return thang; }
            @Override public LocalDate getHanNop() { return hanNop; }
            @Override public long getSoKhoanConNo() { return soKhoan; }
            @Override public BigDecimal getConNo() { return bd(conNo); }
        };
    }

    @Test
    void dashboard_tongHopDungThuPhi_dongGop_congNo_vaAnKhoanNgungKhongSoLieu() {
        LoaiKhoanThu dv = loai("LKT_DV", "Phí dịch vụ", "BAT_BUOC", "HOAT_DONG", 1);
        LoaiKhoanThu ql = loai("LKT_QL", "Phí quản lý", "BAT_BUOC", "HOAT_DONG", 2);
        LoaiKhoanThu xe = loai("LKT_XEMAY", "Phí xe máy", "BAT_BUOC", "NGUNG", 3);
        LoaiKhoanThu dn = loai("LKT_DIENNUOC", "Điện nước", "BAT_BUOC", "NGUNG", 5);
        LoaiKhoanThu quy = loai("LKT_NGHEO", "Quỹ vì người nghèo", "TU_NGUYEN", "HOAT_DONG", null);
        when(lktRepo.findAllByOrderByMaLKTAsc()).thenReturn(List.of(dn, quy, ql, dv, xe));

        FeeReceivableRow recDv = new FeeReceivableRow() {
            @Override public String getMaLKT() { return "LKT_DV"; }
            @Override public BigDecimal getTongPhaiThu() { return bd("1000000"); }
            @Override public BigDecimal getTongConNo() { return bd("200000"); }
        };
        FeeReceivableRow recXe = new FeeReceivableRow() {
            @Override public String getMaLKT() { return "LKT_XEMAY"; }
            @Override public BigDecimal getTongPhaiThu() { return bd("140000"); }
            @Override public BigDecimal getTongConNo() { return bd("70000"); }
        };
        when(queryRepo.sumPhaiThuVaNoTheoKhoan()).thenReturn(List.of(recDv, recXe));

        FeeCollectedRow colDv = new FeeCollectedRow() {
            @Override public String getMaLKT() { return "LKT_DV"; }
            @Override public BigDecimal getTongDaThu() { return bd("800000"); }
        };
        FeeCollectedRow colXe = new FeeCollectedRow() {
            @Override public String getMaLKT() { return "LKT_XEMAY"; }
            @Override public BigDecimal getTongDaThu() { return bd("70000"); }
        };
        when(queryRepo.sumDaThuPhiTheoKhoan(any(), any())).thenReturn(List.of(colDv, colXe));

        DotThu dotQuy = new DotThu();
        dotQuy.setMaDT("DT_QUY_BAO25");
        dotQuy.setTenDotThu("Cứu trợ bão lũ");
        dotQuy.setLoaiDot("DONG_GOP");
        dotQuy.setKyThu("Đợt 1/2026");
        dotQuy.setMaLKT("LKT_NGHEO");
        dotQuy.setNgayBatDau(LocalDate.of(2026, 10, 5));
        dotQuy.setHanNop(LocalDate.of(2026, 10, 31));
        dotQuy.setTrangThai("DA_KHOA");
        when(dotRepo.findByLoaiDotOrderByNgayBatDauDesc("DONG_GOP")).thenReturn(List.of(dotQuy));

        CampaignCollectedRow campAgg = new CampaignCollectedRow() {
            @Override public String getMaDT() { return "DT_QUY_BAO25"; }
            @Override public long getSoLuotDongGop() { return 2L; }
            @Override public long getSoHoThamGia() { return 2L; }
            @Override public BigDecimal getTongThu() { return bd("150000"); }
        };
        when(queryRepo.sumDongGopTheoDot(any(), any())).thenReturn(List.of(campAgg));

        when(queryRepo.findNoTheoHoVaKy(null)).thenReturn(List.of(
                debtRow("HGD002", "DT202610", "10/2026", 2026, 10, LocalDate.of(2026, 10, 20), 2, "270000")
        ));

        DotThu kyRongDaKhoa = new DotThu();
        kyRongDaKhoa.setMaDT("DT202609");
        kyRongDaKhoa.setTenDotThu("Tháng 09/2026");
        kyRongDaKhoa.setKyThu("09/2026");
        kyRongDaKhoa.setTrangThai("DA_KHOA");

        DotThu ky10 = new DotThu();
        ky10.setMaDT("DT202610");
        ky10.setTenDotThu("Tháng 10/2026");
        ky10.setKyThu("10/2026");
        ky10.setThang(10);
        ky10.setNam(2026);
        ky10.setTrangThai("DA_KHOA");
        when(dotRepo.findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG"))
                .thenReturn(List.of(ky10, kyRongDaKhoa));

        PeriodReceivableRow ky10Agg = new PeriodReceivableRow() {
            @Override public String getMaDT() { return "DT202610"; }
            @Override public long getSoHoPhatHanh() { return 3L; }
            @Override public BigDecimal getTongPhaiThu() { return bd("1140000"); }
            @Override public BigDecimal getTongDaThu() { return bd("870000"); }
            @Override public BigDecimal getTongConNo() { return bd("270000"); }
        };
        when(queryRepo.sumTheoKyThuPhi()).thenReturn(List.of(ky10Agg));

        when(queryRepo.countPhieuThu(any(), any())).thenReturn(4L);
        when(hoRepo.findAllDangOWithCanHo()).thenReturn(List.of(new HoGiaDinh(), new HoGiaDinh()));

        ThanhToan tt = new ThanhToan();
        tt.setMaTT("TT20261010_01");
        tt.setMaHGD("HGD001");
        tt.setMaNguoiXacNhan("BQT004");
        tt.setNgayNop(LocalDateTime.of(2026, 10, 10, 9, 30));
        tt.setSoTien(bd("1020000"));
        tt.setHinhThucTT("CHUYEN_KHOAN");
        when(queryRepo.findRecentPayments(any(), any(), any())).thenReturn(List.of(tt));

        CanHo ch = new CanHo();
        ch.setMaCanHo("CH0501");
        ch.setSoCanHo("501");
        HoGiaDinh h1 = new HoGiaDinh();
        h1.setMaHGD("HGD001");
        h1.setTenHo("Hộ ông Hiếu");
        h1.setCanHo(ch);
        when(queryRepo.findHoWithCanHoByIds(any())).thenReturn(List.of(h1));

        ThanhVienBQT tv = new ThanhVienBQT();
        tv.setMaTV("BQT004");
        tv.setHoTen("Phạm Thu Hương");
        when(tvRepo.findAllById(any())).thenReturn(List.of(tv));

        StatisticsDashboardResponse res = service.getDashboard(null, null);

        assertEquals(0, bd("870000").compareTo(res.tongThuPhiBatBuoc()));
        assertEquals(0, bd("150000").compareTo(res.tongThuDongGop()));
        assertEquals(0, bd("1020000").compareTo(res.tongThu()));
        assertEquals(0, bd("1140000").compareTo(res.tongPhaiThu()));
        assertEquals(0, bd("270000").compareTo(res.tongNo()));
        assertEquals(1, res.soHoConNo());
        assertEquals(2, res.soHoDangO());
        assertEquals(4L, res.soPhieuThu());

        // LKT_DIENNUOC đã NGUNG và không có số liệu nên bị ẩn, còn LKT_XEMAY có số liệu nên vẫn giữ
        assertEquals(4, res.thuTheoKhoan().size());
        assertEquals("LKT_DV", res.thuTheoKhoan().get(0).maLKT());
        assertEquals("LKT_QL", res.thuTheoKhoan().get(1).maLKT());
        assertEquals("LKT_XEMAY", res.thuTheoKhoan().get(2).maLKT());
        assertEquals("LKT_NGHEO", res.thuTheoKhoan().get(3).maLKT());
        assertEquals(0, bd("150000").compareTo(res.thuTheoKhoan().get(3).tongDaThu()));

        // Kỳ 09/2026 đã khóa và không có thông báo được lọc bỏ
        assertEquals(1, res.theoKy().size());
        assertEquals("DT202610", res.theoKy().get(0).maDT());
        assertEquals(1L, res.theoKy().get(0).soHoConNo());

        assertEquals(1, res.phieuThuGanDay().size());
        assertEquals("Phạm Thu Hương", res.phieuThuGanDay().get(0).tenNguoiThu());
        assertEquals("501", res.phieuThuGanDay().get(0).soCanHo());
    }

    @Test
    void dashboard_denNgayNhoHonTuNgay_nemBusinessException() {
        assertThrows(BusinessException.class, () ->
                service.getDashboard(LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 1)));
    }

    @Test
    void debtors_gopNhieuKy_locKhongDau_vaXuatExcelDungCotSo() throws IOException {
        when(queryRepo.findNoTheoHoVaKy(null)).thenReturn(List.of(
                debtRow("HGD002", "DT202610", "10/2026", 2026, 10, LocalDate.of(2026, 10, 20), 2, "430000"),
                debtRow("HGD002", "DT202611", "11/2026", 2026, 11, LocalDate.of(2026, 11, 20), 3, "1430000"),
                debtRow("HGD004", "DT202611", "11/2026", 2026, 11, LocalDate.of(2026, 11, 20), 4, "2800000")
        ));
        when(queryRepo.findNoTheoHoVaKhoan(null)).thenReturn(List.of(
                new HouseholdFeeDebtRow() {
                    @Override public String getMaHGD() { return "HGD002"; }
                    @Override public String getMaLKT() { return "LKT_XEMAY"; }
                    @Override public String getTenLKT() { return "Phí gửi xe máy"; }
                    @Override public String getCachTinh() { return "THEO_PHUONG_TIEN"; }
                    @Override public Integer getThuTuGachNo() { return 3; }
                    @Override public BigDecimal getConNo() { return bd("140000"); }
                },
                new HouseholdFeeDebtRow() {
                    @Override public String getMaHGD() { return "HGD002"; }
                    @Override public String getMaLKT() { return "LKT_DIEN"; }
                    @Override public String getTenLKT() { return "Tiền điện thu hộ"; }
                    @Override public String getCachTinh() { return "THU_HO"; }
                    @Override public Integer getThuTuGachNo() { return 5; }
                    @Override public BigDecimal getConNo() { return bd("350000"); }
                }
        ));

        CanHo ch502 = new CanHo();
        ch502.setMaCanHo("CH0502");
        ch502.setSoCanHo("502");
        ch502.setTang(5);
        HoGiaDinh h2 = new HoGiaDinh();
        h2.setMaHGD("HGD002");
        h2.setTenHo("Hộ bà Vũ Kim Thư");
        h2.setTrangThai("DANG_O");
        h2.setCanHo(ch502);

        CanHo ch1202 = new CanHo();
        ch1202.setMaCanHo("CH1202");
        ch1202.setSoCanHo("1202");
        ch1202.setTang(12);
        HoGiaDinh h4 = new HoGiaDinh();
        h4.setMaHGD("HGD004");
        h4.setTenHo("Hộ bà Hoàng Thúy Hạnh");
        h4.setTrangThai("DA_CHUYEN_DI");
        h4.setCanHo(ch1202);

        when(queryRepo.findHoWithCanHoByIds(any())).thenReturn(List.of(h4, h2));

        NhanKhau nk2 = new NhanKhau();
        nk2.setHoTen("Vũ Kim Thư");
        nk2.setSoDienThoai("0988776651");
        nk2.setEmail("kimthu_vu@yahoo.com");
        NhanKhauHoGiaDinh chuHo2 = new NhanKhauHoGiaDinh();
        chuHo2.setHoGiaDinh(h2);
        chuHo2.setNhanKhau(nk2);
        when(nkhgdRepo.findChuHoByMaHGDs(any())).thenReturn(List.of(chuHo2));

        List<DebtorHouseholdResponse> all = service.findDebtors(null, null);
        assertEquals(2, all.size());
        assertEquals("HGD002", all.get(0).maHGD());
        assertEquals(2, all.get(0).soKyNo());
        assertEquals("10/2026, 11/2026", all.get(0).cacKyNo());
        assertEquals(5, all.get(0).soKhoanConNo());
        assertEquals(LocalDate.of(2026, 10, 20), all.get(0).hanNopCuNhat());
        assertEquals(0, bd("1860000").compareTo(all.get(0).tongNo()));
        assertEquals("kimthu_vu@yahoo.com", all.get(0).emailChuHo());
        assertEquals(2, all.get(0).chiTietKhoanNo().size());
        assertTrue(all.get(0).cacKhoanNo().contains("Phí gửi xe máy"));
        assertTrue(all.get(0).cacKhoanNo().contains("Tiền điện thu hộ"));

        // Tìm không dấu "kim thu" chỉ khớp HGD002
        List<DebtorHouseholdResponse> filtered = service.findDebtors(null, "kim thu");
        assertEquals(1, filtered.size());
        assertEquals("HGD002", filtered.get(0).maHGD());

        // Tìm theo tên khoản nợ "dien thu ho" -> khớp HGD002
        List<DebtorHouseholdResponse> byFee = service.findDebtors(null, "dien thu ho");
        assertEquals(1, byFee.size());
        assertEquals("HGD002", byFee.get(0).maHGD());

        byte[] excel = service.exportDebtorsExcel(null, null);
        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(excel))) {
            Sheet sheet = wb.getSheetAt(0);
            assertEquals("Hộ còn nợ", sheet.getSheetName());
            assertEquals("Email", sheet.getRow(0).getCell(7).getStringCellValue());
            assertEquals("Các khoản còn nợ", sheet.getRow(0).getCell(12).getStringCellValue());
            assertEquals("Tổng tiền còn nợ (VNĐ)", sheet.getRow(0).getCell(14).getStringCellValue());
            assertEquals(2, sheet.getLastRowNum());
            assertEquals("HGD002", sheet.getRow(1).getCell(1).getStringCellValue());
            assertEquals("kimthu_vu@yahoo.com", sheet.getRow(1).getCell(7).getStringCellValue());
            assertEquals("Đang ở", sheet.getRow(1).getCell(8).getStringCellValue());
            assertTrue(sheet.getRow(1).getCell(12).getStringCellValue().contains("Tiền điện thu hộ"));
            assertEquals("20/10/2026", sheet.getRow(1).getCell(13).getStringCellValue());
            assertEquals(1860000.0, sheet.getRow(1).getCell(14).getNumericCellValue(), 0.01);
            assertEquals("Đã chuyển đi", sheet.getRow(2).getCell(8).getStringCellValue());
            assertEquals(2800000.0, sheet.getRow(2).getCell(14).getNumericCellValue(), 0.01);
        }
    }

    @Test
    void campaignDonations_locTheoQuyVaTuKhoaKhongDau() {
        CampaignDonationRow row = new CampaignDonationRow() {
            @Override public Long getMaDG() { return 1L; }
            @Override public String getMaDT() { return "DT_QUY_BAO25"; }
            @Override public String getMaHGD() { return "HGD001"; }
            @Override public BigDecimal getSoTien() { return bd("100000"); }
            @Override public String getMaTT() { return "TT20261010_01"; }
            @Override public LocalDateTime getNgayNop() { return LocalDateTime.of(2026, 10, 10, 9, 30); }
            @Override public String getHinhThucTT() { return "Chuyển khoản"; }
            @Override public String getGhiChu() { return "Ủng hộ bão lũ"; }
        };
        when(queryRepo.findDonations(null)).thenReturn(List.of(row));

        DotThu dot = new DotThu();
        dot.setMaDT("DT_QUY_BAO25");
        dot.setTenDotThu("Vận động cứu trợ bão lũ");
        dot.setMaLKT("LKT_NGHEO");
        when(dotRepo.findAllById(any())).thenReturn(List.of(dot));

        LoaiKhoanThu quy = loai("LKT_NGHEO", "Quỹ vì người nghèo", "TU_NGUYEN", "HOAT_DONG", null);
        when(lktRepo.findAllById(any())).thenReturn(List.of(quy));

        CanHo ch = new CanHo();
        ch.setMaCanHo("CH0501");
        ch.setSoCanHo("501");
        HoGiaDinh h1 = new HoGiaDinh();
        h1.setMaHGD("HGD001");
        h1.setTenHo("Hộ ông Phạm Tuấn Hiếu");
        h1.setCanHo(ch);
        when(queryRepo.findHoWithCanHoByIds(any())).thenReturn(List.of(h1));

        NhanKhau nk = new NhanKhau();
        nk.setHoTen("Phạm Tuấn Hiếu");
        nk.setSoDienThoai("0912345671");
        NhanKhauHoGiaDinh chuHo = new NhanKhauHoGiaDinh();
        chuHo.setHoGiaDinh(h1);
        chuHo.setNhanKhau(nk);
        when(nkhgdRepo.findChuHoByMaHGDs(any())).thenReturn(List.of(chuHo));

        var list = service.findCampaignDonations(null, "LKT_NGHEO", "tuan hieu");
        assertEquals(1, list.size());
        assertEquals("Phạm Tuấn Hiếu", list.get(0).tenChuHo());
        assertEquals("501", list.get(0).soCanHo());
        assertEquals("Quỹ vì người nghèo", list.get(0).tenLKT());
        assertEquals(0, bd("100000").compareTo(list.get(0).soTien()));

        var wrongFund = service.findCampaignDonations(null, "LKT_BIENDAO", null);
        assertTrue(wrongFund.isEmpty());
    }

    @Test
    void dashboard_locTheoNgayCapNhatDungTongNoVaPhaiThu() {
        LoaiKhoanThu dv = loai("LKT_DV", "Phí dịch vụ", "BAT_BUOC", "HOAT_DONG", 1);
        when(lktRepo.findAllByOrderByMaLKTAsc()).thenReturn(List.of(dv));
        when(dotRepo.findByLoaiDotOrderByNgayBatDauDesc("DONG_GOP")).thenReturn(List.of());
        when(queryRepo.sumDongGopTheoDot(any(), any())).thenReturn(List.of());

        FeeCollectedRow colOct = new FeeCollectedRow() {
            @Override public String getMaLKT() { return "LKT_DV"; }
            @Override public BigDecimal getTongDaThu() { return bd("500000"); }
        };
        when(queryRepo.sumDaThuPhiTheoKhoan(any(), any())).thenReturn(List.of(colOct));

        ReceivableLineRow line1 = new ReceivableLineRow() {
            @Override public Long getMaKPT() { return 1L; }
            @Override public String getMaHGD() { return "HGD002"; }
            @Override public String getMaDT() { return "DT202610"; }
            @Override public String getKyThu() { return "10/2026"; }
            @Override public Integer getNam() { return 2026; }
            @Override public Integer getThang() { return 10; }
            @Override public LocalDate getHanNop() { return LocalDate.of(2026, 10, 20); }
            @Override public String getMaLKT() { return "LKT_DV"; }
            @Override public BigDecimal getThanhTien() { return bd("800000"); }
            @Override public BigDecimal getDaThanhToan() { return bd("800000"); }
        };
        when(queryRepo.findReceivableLinesInPeriodRange(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 15), null))
                .thenReturn(List.of(line1));

        PaidByKptRow paidBefore15 = new PaidByKptRow() {
            @Override public Long getMaKPT() { return 1L; }
            @Override public BigDecimal getTongDaTra() { return bd("500000"); }
        };
        when(queryRepo.sumPaidByKptBefore(
                eq(LocalDate.of(2026, 10, 1)), eq(LocalDate.of(2026, 10, 15)), isNull(), any()))
                .thenReturn(List.of(paidBefore15));

        DotThu ky10 = new DotThu();
        ky10.setMaDT("DT202610");
        ky10.setTenDotThu("Tháng 10/2026");
        ky10.setKyThu("10/2026");
        ky10.setThang(10);
        ky10.setNam(2026);
        ky10.setNgayBatDau(LocalDate.of(2026, 10, 1));
        ky10.setHanNop(LocalDate.of(2026, 10, 20));
        ky10.setTrangThai("DANG_MO");

        DotThu ky11 = new DotThu();
        ky11.setMaDT("DT202611");
        ky11.setTenDotThu("Tháng 11/2026");
        ky11.setKyThu("11/2026");
        ky11.setThang(11);
        ky11.setNam(2026);
        ky11.setNgayBatDau(LocalDate.of(2026, 11, 1));
        ky11.setHanNop(LocalDate.of(2026, 11, 20));
        ky11.setTrangThai("DANG_MO");
        when(dotRepo.findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG")).thenReturn(List.of(ky11, ky10));

        when(queryRepo.countPhieuThu(any(), any())).thenReturn(1L);
        when(hoRepo.findAllDangOWithCanHo()).thenReturn(List.of(new HoGiaDinh()));
        when(queryRepo.findRecentPayments(any(), any(), any())).thenReturn(List.of());

        StatisticsDashboardResponse res = service.getDashboard(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 15));

        assertEquals(0, bd("800000").compareTo(res.tongPhaiThu()));
        assertEquals(0, bd("500000").compareTo(res.tongThu()));
        assertEquals(0, bd("300000").compareTo(res.tongNo()));
        assertEquals(1, res.soHoConNo());
        assertEquals(1, res.theoKy().size());
        assertEquals("DT202610", res.theoKy().get(0).maDT());
        assertEquals(0, bd("300000").compareTo(res.theoKy().get(0).tongConNo()));
    }

    @Test
    void dashboard_tachRiengDoanhThuBqtVaTienThuHo() {
        LoaiKhoanThu dv = loai("LKT_DV", "Phí dịch vụ", "BAT_BUOC", "THEO_DIEN_TICH", "HOAT_DONG", 1);
        LoaiKhoanThu xm = loai("LKT_XEMAY", "Phí gửi xe máy", "BAT_BUOC", "THEO_PHUONG_TIEN", "HOAT_DONG", 3);
        LoaiKhoanThu dien = loai("LKT_DIEN", "Tiền điện thu hộ", "BAT_BUOC", "THU_HO", "HOAT_DONG", 5);
        when(lktRepo.findAllByOrderByMaLKTAsc()).thenReturn(List.of(dv, xm, dien));

        when(queryRepo.sumPhaiThuVaNoTheoKhoan()).thenReturn(List.of(
                new FeeReceivableRow() {
                    @Override public String getMaLKT() { return "LKT_DV"; }
                    @Override public BigDecimal getTongPhaiThu() { return bd("655000"); }
                    @Override public BigDecimal getTongConNo() { return BigDecimal.ZERO; }
                },
                new FeeReceivableRow() {
                    @Override public String getMaLKT() { return "LKT_XEMAY"; }
                    @Override public BigDecimal getTongPhaiThu() { return bd("70000"); }
                    @Override public BigDecimal getTongConNo() { return BigDecimal.ZERO; }
                },
                new FeeReceivableRow() {
                    @Override public String getMaLKT() { return "LKT_DIEN"; }
                    @Override public BigDecimal getTongPhaiThu() { return bd("350000"); }
                    @Override public BigDecimal getTongConNo() { return bd("150000"); }
                }
        ));
        when(queryRepo.sumDaThuPhiTheoKhoan(any(), any())).thenReturn(List.of(
                new FeeCollectedRow() {
                    @Override public String getMaLKT() { return "LKT_DV"; }
                    @Override public BigDecimal getTongDaThu() { return bd("655000"); }
                },
                new FeeCollectedRow() {
                    @Override public String getMaLKT() { return "LKT_XEMAY"; }
                    @Override public BigDecimal getTongDaThu() { return bd("70000"); }
                },
                new FeeCollectedRow() {
                    @Override public String getMaLKT() { return "LKT_DIEN"; }
                    @Override public BigDecimal getTongDaThu() { return bd("200000"); }
                }
        ));
        when(dotRepo.findByLoaiDotOrderByNgayBatDauDesc("DONG_GOP")).thenReturn(List.of());
        when(queryRepo.sumDongGopTheoDot(any(), any())).thenReturn(List.of());
        when(queryRepo.findNoTheoHoVaKy(null)).thenReturn(List.of());
        when(dotRepo.findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG")).thenReturn(List.of());
        when(queryRepo.sumTheoKyThuPhi()).thenReturn(List.of());
        when(queryRepo.countPhieuThu(any(), any())).thenReturn(1L);
        when(hoRepo.findAllDangOWithCanHo()).thenReturn(List.of(new HoGiaDinh()));
        when(queryRepo.findRecentPayments(any(), any(), any())).thenReturn(List.of());

        StatisticsDashboardResponse res = service.getDashboard(null, null);

        // Doanh thu BQT = 655.000 + 70.000 = 725.000 (tách khỏi tiền điện thu hộ 200.000)
        assertEquals(0, bd("725000").compareTo(res.tongDoanhThuBQT()));
        assertEquals(0, bd("200000").compareTo(res.tongThuHo()));
        assertEquals(0, bd("925000").compareTo(res.tongThuPhiBatBuoc()));
        assertEquals(0, bd("725000").compareTo(res.tongPhaiThuBQT()));
        assertEquals(0, BigDecimal.ZERO.compareTo(res.tongNoBQT()));
        assertEquals(0, bd("350000").compareTo(res.tongPhaiThuHo()));
        assertEquals(0, bd("150000").compareTo(res.tongNoThuHo()));
        assertEquals("THU_HO", res.thuTheoKhoan().get(2).nhomKhoanThu());
    }

    @Test
    void parkingStats_demSoXeDangGuiVaDoanhThuGuiXeTheoThang() {
        PhuongTien xm = new PhuongTien();
        xm.setMaPhuongTien("PT001");
        xm.setMaHGD("HGD001");
        xm.setLoaiXe("XE_MAY");
        xm.setTrangThai("DANG_GUI");

        PhuongTien oto = new PhuongTien();
        oto.setMaPhuongTien("PT002");
        oto.setMaHGD("HGD001");
        oto.setLoaiXe("O_TO");
        oto.setTrangThai("DANG_GUI");

        PhuongTien stopped = new PhuongTien();
        stopped.setMaPhuongTien("PT003");
        stopped.setMaHGD("HGD002");
        stopped.setLoaiXe("XE_MAY");
        stopped.setTrangThai("NGUNG_GUI");

        when(ptRepo.findAll()).thenReturn(List.of(xm, oto, stopped));
        when(queryRepo.findParkingLinesInPeriodRange(null, null)).thenReturn(List.of(
                new ParkingLineRow() {
                    @Override public Long getMaKPT() { return 1L; }
                    @Override public String getMaDT() { return "DT202612"; }
                    @Override public String getKyThu() { return "12/2026"; }
                    @Override public Integer getNam() { return 2026; }
                    @Override public Integer getThang() { return 12; }
                    @Override public String getMaLKT() { return "LKT_XEMAY"; }
                    @Override public BigDecimal getThanhTien() { return bd("70000"); }
                    @Override public BigDecimal getDaThanhToan() { return bd("70000"); }
                },
                new ParkingLineRow() {
                    @Override public Long getMaKPT() { return 2L; }
                    @Override public String getMaDT() { return "DT202612"; }
                    @Override public String getKyThu() { return "12/2026"; }
                    @Override public Integer getNam() { return 2026; }
                    @Override public Integer getThang() { return 12; }
                    @Override public String getMaLKT() { return "LKT_OTO"; }
                    @Override public BigDecimal getThanhTien() { return bd("1200000"); }
                    @Override public BigDecimal getDaThanhToan() { return bd("600000"); }
                }
        ));

        ParkingStatsResponse stats = service.getParkingStats(null, null);

        assertEquals(2L, stats.tongXeDangGui());
        assertEquals(1L, stats.soXeMayDangGui());
        assertEquals(1L, stats.soOToDangGui());
        assertEquals(1L, stats.soXeNgungGui());
        assertEquals(1L, stats.soHoCoXeDangGui());
        assertEquals(0, bd("1270000").compareTo(stats.tongPhaiThuGuiXe()));
        assertEquals(0, bd("670000").compareTo(stats.tongDoanhThuGuiXe()));
        assertEquals(0, bd("600000").compareTo(stats.tongConNoGuiXe()));
        assertEquals(1, stats.theoThang().size());
        assertEquals(1L, stats.theoThang().get(0).soXeMayTinhPhi());
        assertEquals(1L, stats.theoThang().get(0).soOToTinhPhi());
        assertEquals(0, bd("70000").compareTo(stats.theoThang().get(0).doanhThuXeMay()));
        assertEquals(0, bd("600000").compareTo(stats.theoThang().get(0).doanhThuOTo()));
    }
}
