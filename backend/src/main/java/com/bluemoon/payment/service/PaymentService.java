package com.bluemoon.payment.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.payment.dto.*;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.payment.service.PaymentAllocator.Allocation;
import com.bluemoon.payment.service.PaymentAllocator.DebtLine;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.payment.entity.DongGop;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.resident.dto.HoInfoResponse;
import java.time.LocalDate;

/** #13: gạch nợ và ghi phiếu thu. */
@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Comparator<Integer> NULLS_LAST = Comparator.nullsLast(Comparator.naturalOrder());

    // Kỳ cũ nhất trước; cùng kỳ thì theo ThuTuGachNo (phí dịch vụ rồi phí quản lý)
    private static final Comparator<KhoanPhaiThu> THU_TU_GACH = Comparator
            .comparing((KhoanPhaiThu k) -> k.getThongBaoThu().getDotThu().getNam(), NULLS_LAST)
            .thenComparing(k -> k.getThongBaoThu().getDotThu().getThang(), NULLS_LAST)
            .thenComparing(k -> k.getLoaiKhoanThu().getThuTuGachNo(), NULLS_LAST)
            .thenComparing(KhoanPhaiThu::getMaKPT);

    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final ChiTietThanhToanRepository chiTietThanhToanRepository;
    private final DotThuRepository dotThuRepository;
    private final DongGopRepository dongGopRepository;
    private final CurrentUserService currentUserService;

    private record Plan(List<KhoanPhaiThu> dong, List<Allocation> allocs, BigDecimal tongNoTruoc) {}

    @Transactional(readOnly = true)
    public PaymentPreviewResponse preview(PreviewPaymentRequest req) {
        hoGiaDinhQueryService.findHoByMaHGD(req.maHGD());
        BigDecimal soTien = validateAmount(req.soTienPhi());
        Plan plan = plan(sortDebt(khoanPhaiThuRepository.findConNoByHo(req.maHGD())), soTien);
        return new PaymentPreviewResponse(req.maHGD(), soTien, plan.tongNoTruoc(),
                plan.tongNoTruoc().subtract(soTien), toLines(plan));
    }

        @Transactional
    public PaymentResponse collect(CollectPaymentRequest req) {
        HoInfoResponse ho = hoGiaDinhQueryService.findHoByMaHGD(req.maHGD());
        BigDecimal soTienPhi = validateTienPhi(req.soTienPhi());
        List<DongGopItem> items = req.dongGop() == null ? List.of() : req.dongGop();
        Map<String, DotThu> dots = validateDongGop(ho, items);
        BigDecimal tongGop = items.stream().map(DongGopItem::soTien).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (soTienPhi.add(tongGop).signum() <= 0) {
            throw new BusinessException("Tổng số tiền thu phải lớn hơn 0");
        }
        String maTV = currentUserService.getMaTV();

        // Khóa các dòng nợ của hộ ngay từ đầu transaction, rồi mới đọc số liệu
        Plan plan = plan(sortDebt(khoanPhaiThuRepository.findConNoByHoForUpdate(req.maHGD())), soTienPhi);
        List<PaymentLineResponse> cacDong = toLines(plan);

        // Gạch nợ
        Map<Long, KhoanPhaiThu> theoId = plan.dong().stream()
                .collect(Collectors.toMap(KhoanPhaiThu::getMaKPT, Function.identity()));
        Map<String, ThongBaoThu> thongBaoBiDong = new LinkedHashMap<>();
        for (Allocation a : plan.allocs()) {
            KhoanPhaiThu k = theoId.get(a.maKPT());
            k.setDaThanhToan(k.getDaThanhToan().add(a.soTien()));
            if (k.getDaThanhToan().compareTo(k.getThanhTien()) >= 0) {
                k.setTrangThai("DA_NOP");
            }
            thongBaoBiDong.putIfAbsent(k.getThongBaoThu().getMaTB(), k.getThongBaoThu());
        }
        for (ThongBaoThu tb : thongBaoBiDong.values()) {
            List<KhoanPhaiThu> dongCuaTB = khoanPhaiThuRepository.findByThongBaoThu_MaTBOrderByMaKPTAsc(tb.getMaTB());
            if (!dongCuaTB.isEmpty()) {
                tb.setTrangThai(tinhTrangThaiThongBao(dongCuaTB));
            }
        }

        // Phiếu thu: SoTien = phí + góp (bất biến: = SUM(ChiTiet) + SUM(DongGop))
        LocalDateTime now = LocalDateTime.now();
        ThanhToan tt = new ThanhToan();
        tt.setMaTT(sinhMaTT(now));
        tt.setMaHGD(req.maHGD());
        tt.setMaNguoiXacNhan(maTV);
        tt.setNgayNop(now);
        tt.setNgayXacNhan(now);
        tt.setSoTien(soTienPhi.add(tongGop));
        tt.setHinhThucTT(req.hinhThucTT());
        tt.setGhiChu(req.ghiChu() == null || req.ghiChu().isBlank() ? null : req.ghiChu().trim());
        tt.setTrangThai("HIEU_LUC");
        tt.setNoConLaiSauThu(plan.tongNoTruoc().subtract(soTienPhi));   // góp quỹ không làm giảm nợ
        thanhToanRepository.saveAndFlush(tt);

        chiTietThanhToanRepository.saveAll(plan.allocs().stream()
                .map(a -> new ChiTietThanhToan(tt.getMaTT(), a.maKPT(), a.soTien()))
                .toList());

        List<DongGop> dongGops = items.stream().map(i -> {
            DongGop g = new DongGop();
            g.setMaDT(i.maDT());
            g.setMaHGD(req.maHGD());
            g.setSoTien(i.soTien());
            g.setMaTT(tt.getMaTT());
            return g;
        }).toList();
        dongGopRepository.saveAll(dongGops);

        List<DongGopResponse> gopRes = items.stream()
                .map(i -> new DongGopResponse(i.maDT(), dots.get(i.maDT()).getTenDotThu(), i.soTien()))
                .toList();

        return new PaymentResponse(tt.getMaTT(), tt.getMaHGD(), tt.getSoTien(), soTienPhi, tongGop,
                tt.getHinhThucTT(), tt.getNgayNop(), tt.getNoConLaiSauThu(), cacDong, gopRes);
    }

    // ---------- helper ----------

    private static BigDecimal validateAmount(BigDecimal v) {
        if (v == null || v.signum() <= 0) {
            throw new BusinessException("Số tiền thu phải lớn hơn 0");
        }
        if (v.stripTrailingZeros().scale() > 0) {
            throw new BusinessException("Số tiền phải là số nguyên đồng");
        }
        return v;
    }

        /** Tiền phí cho phép 0 (hộ chỉ góp quỹ), không âm, phải là số nguyên đồng. */
    private static BigDecimal validateTienPhi(BigDecimal v) {
        if (v == null || v.signum() < 0) {
            throw new BusinessException("Số tiền phí không hợp lệ");
        }
        checkNguyenDong(v);
        return v;
    }

    private static void checkNguyenDong(BigDecimal v) {
        if (v.stripTrailingZeros().scale() > 0) {
            throw new BusinessException("Số tiền phải là số nguyên đồng");
        }
    }

    /** Quỹ phải là đợt DONG_GOP, chưa DA_KHOA, đã đến ngày bắt đầu; hộ phải đang ở; không góp trùng một đợt. */
    private Map<String, DotThu> validateDongGop(HoInfoResponse ho, List<DongGopItem> items) {
        Map<String, DotThu> dots = new LinkedHashMap<>();
        if (items.isEmpty()) return dots;
        if (!"DANG_O".equals(ho.trangThai())) {
            throw new BusinessException("Hộ đã chuyển đi, chỉ nhận thanh toán nợ, không nhận đóng góp");
        }
        LocalDate homNay = LocalDate.now();
        for (DongGopItem i : items) {
            if (dots.containsKey(i.maDT())) {
                throw new BusinessException("Đợt " + i.maDT() + " bị nhập trùng trong cùng một phiếu");
            }
            checkNguyenDong(i.soTien());
            DotThu d = dotThuRepository.findById(i.maDT())
                    .orElseThrow(() -> new com.bluemoon.common.exception.NotFoundException(
                            "Không tìm thấy đợt đóng góp " + i.maDT()));
            if (!"DONG_GOP".equals(d.getLoaiDot())) {
                throw new BusinessException("Đợt " + i.maDT() + " không phải đợt đóng góp tự nguyện");
            }
            if ("DA_KHOA".equals(d.getTrangThai())) {
                throw new BusinessException("Đợt \"" + d.getTenDotThu() + "\" đã khóa, không nhận thêm");
            }
            if (d.getNgayBatDau().isAfter(homNay)) {
                throw new BusinessException("Đợt \"" + d.getTenDotThu() + "\" chưa bắt đầu");
            }
            dots.put(i.maDT(), d);
        }
        return dots;
    }

    /** Chỉ lấy khoản BAT_BUOC còn nợ, theo đúng thứ tự gạch nợ. */
    private static List<KhoanPhaiThu> sortDebt(List<KhoanPhaiThu> raw) {
        return raw.stream()
                .filter(k -> "BAT_BUOC".equals(k.getLoaiKhoanThu().getLoaiThu()))
                .sorted(THU_TU_GACH)
                .toList();
    }

    private static Plan plan(List<KhoanPhaiThu> dong, BigDecimal soTien) {
        List<DebtLine> dongNo = dong.stream()
                .map(k -> new DebtLine(k.getMaKPT(), k.getThanhTien().subtract(k.getDaThanhToan())))
                .toList();
        BigDecimal tongNo = dongNo.stream().map(DebtLine::conNo).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Plan(dong, PaymentAllocator.allocate(dongNo, soTien), tongNo);
    }

    private static List<PaymentLineResponse> toLines(Plan plan) {
        Map<Long, KhoanPhaiThu> theoId = plan.dong().stream()
                .collect(Collectors.toMap(KhoanPhaiThu::getMaKPT, Function.identity()));
        return plan.allocs().stream().map(a -> {
            KhoanPhaiThu k = theoId.get(a.maKPT());
            BigDecimal truoc = k.getThanhTien().subtract(k.getDaThanhToan());
            return new PaymentLineResponse(k.getMaKPT(), k.getThongBaoThu().getMaTB(),
                    k.getThongBaoThu().getDotThu().getKyThu(), k.getLoaiKhoanThu().getTenLKT(),
                    k.getMoTa(), truoc, a.soTien(), truoc.subtract(a.soTien()));
        }).toList();
    }

    /** Theo các dòng của chính thông báo: đủ hết thì DA_THANH_TOAN, chưa đóng gì thì CHUA_THANH_TOAN, còn lại CON_THIEU. */
    static String tinhTrangThaiThongBao(List<KhoanPhaiThu> dong) {
        boolean duHet = dong.stream().allMatch(k -> k.getDaThanhToan().compareTo(k.getThanhTien()) >= 0);
        boolean chuaGi = dong.stream().allMatch(k -> k.getDaThanhToan().signum() == 0);
        if (duHet) return "DA_THANH_TOAN";
        if (chuaGi) return "CHUA_THANH_TOAN";
        return "CON_THIEU";
    }

    /** Dạng seed: TT + yyyyMMdd + _ + số thứ tự trong ngày (TT20261209_01). */
    private String sinhMaTT(LocalDateTime now) {
        String prefix = "TT" + now.format(DateTimeFormatter.BASIC_ISO_DATE) + "_";
        int n = (int) thanhToanRepository.countByMaTTStartingWith(prefix) + 1;
        String ma = String.format("%s%02d", prefix, n);
        while (thanhToanRepository.existsById(ma)) {
            n++;
            ma = String.format("%s%02d", prefix, n);
        }
        return ma;
    }
}