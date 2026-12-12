package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.calculator.FeeCalculator.FeeLine;
import com.bluemoon.fee.calculator.FeeCalculatorRegistry;
import com.bluemoon.fee.dto.CreatePeriodRequest;
import com.bluemoon.fee.dto.DotThuResponse;
import com.bluemoon.fee.dto.GenerateResultResponse;
import com.bluemoon.fee.entity.*;
import com.bluemoon.fee.repository.*;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PeriodService {

    private final DotThuRepository dotThuRepository;
    private final ThongBaoThuRepository thongBaoThuRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;
    private final LoaiKhoanThuRepository loaiKhoanThuRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final DebtQueryService debtQueryService;
    private final PriceService priceService;
    private final FeeCalculatorRegistry calculatorRegistry;
    private final CurrentUserService currentUserService;

    private record Line(LoaiKhoanThu loai, FeeLine fee) {}
    private record HoPlan(HoDangOResponse ho, List<Line> lines, BigDecimal phatSinh, BigDecimal noCu) {}
    private record Plans(List<HoPlan> items, int boQua) {}

    @Transactional(readOnly = true)
    public List<DotThuResponse> list() {
        Set<String> paidMaDTs = khoanPhaiThuRepository.findMaDTWithPayments();
        return dotThuRepository.findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG").stream()
                .map(d -> DotThuResponse.from(d, paidMaDTs.contains(d.getMaDT())))
                .toList();
    }

    @Transactional
    public DotThuResponse create(CreatePeriodRequest req) {
        if (req.hanNop().isBefore(req.ngayBatDau())) {
            throw new BusinessException("Hạn nộp phải sau hoặc bằng ngày bắt đầu");
        }
        if (dotThuRepository.existsByLoaiDotAndNamAndThang("THU_PHI_THANG", req.nam(), req.thang())) {
            throw new BusinessException("Đã có đợt thu phí tháng " + req.thang() + "/" + req.nam());
        }
        DotThu d = new DotThu();
        d.setMaDT(String.format("DT%d%02d", req.nam(), req.thang()));
        d.setTenDotThu(String.format("Đợt thu phí tháng %02d/%d", req.thang(), req.nam()));
        d.setLoaiDot("THU_PHI_THANG");
        d.setKyThu(String.format("%02d/%d", req.thang(), req.nam()));
        d.setThang(req.thang());
        d.setNam(req.nam());
        d.setNgayBatDau(req.ngayBatDau());
        d.setHanNop(req.hanNop());
        d.setTrangThai("DANG_MO");
        d.setMaNguoiTao(currentUserService.getMaTV());
        return DotThuResponse.from(dotThuRepository.save(d));
    }

    @Transactional(readOnly = true)
    public GenerateResultResponse preview(String maDT) {
        return summarize(maDT, plan(loadDot(maDT)));
    }

    @Transactional
    public GenerateResultResponse generate(String maDT) {
        DotThu dot = loadDot(maDT);
        Plans plans = plan(dot);
        String maTV = currentUserService.getMaTV();
        LocalDate homNay = LocalDate.now();

        for (HoPlan p : plans.items()) {
            ThongBaoThu tb = new ThongBaoThu();
            tb.setMaTB("TB_" + dot.getMaDT() + "_" + p.ho().maHGD());
            tb.setDotThu(dot);
            tb.setMaHGD(p.ho().maHGD());
            tb.setNgayLap(homNay);
            tb.setHanNop(dot.getHanNop());
            tb.setTienPhatSinhKyNay(p.phatSinh());
            tb.setNoCuTonDong(p.noCu());
            tb.setTongSoTien(p.phatSinh().add(p.noCu()));
            tb.setTrangThai("CHUA_THANH_TOAN");
            tb.setMaNguoiLap(maTV);
            thongBaoThuRepository.save(tb);

            List<KhoanPhaiThu> rows = new ArrayList<>();
            for (Line l : p.lines()) {
                KhoanPhaiThu k = new KhoanPhaiThu();
                k.setThongBaoThu(tb);
                k.setLoaiKhoanThu(l.loai());
                k.setMaPhuongTien(l.fee().maPhuongTien());
                k.setSoLuong(l.fee().soLuong());
                k.setDonGia(l.fee().donGia());          // chụp đơn giá lúc tạo
                k.setThanhTien(l.fee().thanhTien());
                k.setDaThanhToan(BigDecimal.ZERO);
                k.setTrangThai("CHUA_NOP");
                k.setMoTa(buildLineDescription(l.loai(), l.fee(), dot));
                rows.add(k);
            }
            khoanPhaiThuRepository.saveAll(rows);
        }
        if (!plans.items().isEmpty() && "CHUA_MO".equals(dot.getTrangThai())) {
            dot.setTrangThai("DANG_MO");
            dotThuRepository.save(dot);
        }
        return summarize(maDT, plans);
    }

    @Transactional
    public DotThuResponse setLocked(String maDT, boolean khoa) {
        DotThu dot = dotThuRepository.findById(maDT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đợt thu: " + maDT));
        if (!"THU_PHI_THANG".equals(dot.getLoaiDot())) {
            throw new BusinessException("Chỉ có thể khóa hoặc mở khóa kỳ thu phí tháng");
        }
        if (khoa) {
            dot.setTrangThai("DA_KHOA");
        } else {
            boolean hasNotices = !thongBaoThuRepository.findMaHGDByDotThu(maDT).isEmpty();
            boolean started = dot.getNgayBatDau() == null || !dot.getNgayBatDau().isAfter(LocalDate.now());
            dot.setTrangThai((hasNotices || started) ? "DANG_MO" : "CHUA_MO");
        }
        DotThu saved = dotThuRepository.save(dot);
        return DotThuResponse.from(saved, hasPayments(maDT));
    }

    @Transactional
    public void delete(String maDT) {
        DotThu dot = dotThuRepository.findById(maDT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đợt thu: " + maDT));
        if (!"THU_PHI_THANG".equals(dot.getLoaiDot())) {
            throw new BusinessException("Chỉ có thể xóa kỳ thu phí tháng");
        }
        if ("DA_KHOA".equals(dot.getTrangThai())) {
            throw new BusinessException("Kỳ thu đã khóa, không thể xóa");
        }
        if (hasPayments(maDT)) {
            throw new BusinessException("Kỳ thu " + dot.getKyThu() + " đã có phát sinh thanh toán, không thể xóa");
        }
        khoanPhaiThuRepository.deleteByDotThu(maDT);
        thongBaoThuRepository.deleteByDotThu(maDT);
        dotThuRepository.delete(dot);
    }

    private boolean hasPayments(String maDT) {
        return khoanPhaiThuRepository.existsByThongBaoThu_DotThu_MaDTAndDaThanhToanGreaterThan(maDT, BigDecimal.ZERO)
                || khoanPhaiThuRepository.existsPaymentDetailByDotThu(maDT);
    }

    private DotThu loadDot(String maDT) {
        DotThu dot = dotThuRepository.findById(maDT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đợt thu: " + maDT));
        if (!"THU_PHI_THANG".equals(dot.getLoaiDot())) {
            throw new BusinessException("Chỉ đợt thu phí tháng mới tạo thông báo cho cả tòa");
        }
        if ("DA_KHOA".equals(dot.getTrangThai())) {
            throw new BusinessException("Đợt thu đã khóa, không thể tạo thông báo");
        }
        return dot;
    }

    /** Hàm tính dùng chung cho preview và generate, không ghi DB */
    private Plans plan(DotThu dot) {
        List<LoaiKhoanThu> loais = loaiKhoanThuRepository
                .findByTrangThaiAndLoaiThuAndChuKyThu("HOAT_DONG", "BAT_BUOC", "HANG_THANG");
        Set<String> daCo = thongBaoThuRepository.findMaHGDByDotThu(dot.getMaDT());
        Map<String, BigDecimal> noCu = (dot.getNam() != null && dot.getThang() != null)
                ? debtQueryService.noTheoHoTruocKy(dot.getNam(), dot.getThang())
                : debtQueryService.noTheoHo(dot.getMaDT());

        List<HoPlan> items = new ArrayList<>();
        int boQua = 0;
        for (HoDangOResponse ho : hoGiaDinhQueryService.findAllHoDangO()) {
            if (daCo.contains(ho.maHGD())) { boQua++; continue; }

            List<Line> lines = new ArrayList<>();
            for (LoaiKhoanThu l : loais) {
                calculatorRegistry.find(l.getCachTinh()).ifPresent(calc -> {
                    BigDecimal donGia = priceService.getDonGia(l, null);
                    for (FeeLine fee : calc.tinhNhieu(ho, l, donGia, dot)) {
                        if (fee.thanhTien() != null && fee.thanhTien().signum() > 0) {
                            lines.add(new Line(l, fee));
                        }
                    }
                });
            }
            BigDecimal phatSinh = lines.stream().map(x -> x.fee().thanhTien())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal no = noCu.getOrDefault(ho.maHGD(), BigDecimal.ZERO);
            if (phatSinh.add(no).signum() == 0) { boQua++; continue; }
            items.add(new HoPlan(ho, lines, phatSinh, no));
        }
        return new Plans(items, boQua);
    }

    private static String buildLineDescription(LoaiKhoanThu loai, FeeLine fee, DotThu dot) {
        if (fee.moTaTuyChinh() != null && !fee.moTaTuyChinh().isBlank()) {
            return fee.moTaTuyChinh().trim();
        }
        String base = loai.getTenLKT();
        if (fee.moTaBoSung() != null && !fee.moTaBoSung().isBlank()) {
            base = base + " (" + fee.moTaBoSung().trim() + ")";
        }
        return base + " tháng " + dot.getKyThu();
    }

    private GenerateResultResponse summarize(String maDT, Plans plans) {
        BigDecimal ps = plans.items().stream().map(HoPlan::phatSinh).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal no = plans.items().stream().map(HoPlan::noCu).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new GenerateResultResponse(maDT, plans.items().size(), plans.boQua(), ps, no, ps.add(no));
    }
}