package com.bluemoon.portal.service;

import com.bluemoon.account.entity.TaiKhoanCuDan;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.TaiKhoanCuDanRepository;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.fee.dto.NoticeSummaryResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.NoticeRow;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.service.NoticeService;
import com.bluemoon.payment.dto.DebtDetailResponse;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.DongGop;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.payment.service.DebtLookupService;
import com.bluemoon.payment.service.ReceiptService;
import com.bluemoon.portal.dto.PortalBillsResponse;
import com.bluemoon.portal.dto.PortalHouseholdResponse;
import com.bluemoon.portal.dto.PortalOverviewResponse;
import com.bluemoon.portal.dto.PortalPaymentsResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Cổng thông tin Cư dân (chỉ đọc).
 * Mọi phương thức đều lấy MaHGD trực tiếp từ tài khoản đang đăng nhập để chống truy cập chéo hộ (IDOR).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ResidentPortalService {

    private final TaiKhoanCuDanRepository taiKhoanCuDanRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private final PhuongTienRepository phuongTienRepository;
    private final TamTruTamVangRepository tamTruTamVangRepository;
    private final ThongBaoThuRepository thongBaoThuRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final ChiTietThanhToanRepository chiTietThanhToanRepository;
    private final DongGopRepository dongGopRepository;
    private final DotThuRepository dotThuRepository;
    private final ThanhVienBQTRepository thanhVienBQTRepository;
    private final DebtLookupService debtLookupService;
    private final NoticeService noticeService;
    private final ReceiptService receiptService;

    public PortalOverviewResponse getOverview(String username) {
        HoGiaDinh hgd = resolveHousehold(username);
        String maHGD = hgd.getMaHGD();

        List<NhanKhauHoGiaDinh> members = nhanKhauHoGiaDinhRepository
                .findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(maHGD);
        NhanKhau chuHo = findChuHo(members);

        int activeVehicles = phuongTienRepository.findByMaHGDAndTrangThai(maHGD, "DANG_GUI").size();
        DebtDetailResponse debtDetail = debtLookupService.getDebtDetail(maHGD);
        List<NoticeRow> notices = thongBaoThuRepository.findRowsByMaHGD(maHGD);

        int unpaidNotices = 0;
        LocalDate earliestDue = null;
        for (NoticeRow n : notices) {
            if (!"DA_THANH_TOAN".equals(n.getTrangThai())) {
                unpaidNotices++;
                if (n.getHanNop() != null && (earliestDue == null || n.getHanNop().isBefore(earliestDue))) {
                    earliestDue = n.getHanNop();
                }
            }
        }

        List<ThanhToan> payments = thanhToanRepository
                .findByMaHGDAndTrangThaiOrderByNgayNopDescMaTTDesc(maHGD, "HIEU_LUC");
        BigDecimal totalPaid = payments.stream()
                .map(ThanhToan::getSoTien)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<String> maTTs = payments.stream().map(ThanhToan::getMaTT).toList();
        BigDecimal totalDonations = maTTs.isEmpty()
                ? BigDecimal.ZERO
                : dongGopRepository.findByMaTTIn(maTTs).stream()
                        .map(DongGop::getSoTien)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new PortalOverviewResponse(
                toApartmentInfo(hgd.getCanHo()),
                toHouseholdInfo(hgd, chuHo),
                members.size(),
                activeVehicles,
                debtDetail.tongNo(),
                debtDetail.cacDong().size(),
                unpaidNotices,
                totalPaid,
                totalDonations,
                earliestDue,
                debtDetail.quyDangMo()
        );
    }

    public PortalHouseholdResponse getHousehold(String username) {
        HoGiaDinh hgd = resolveHousehold(username);
        String maHGD = hgd.getMaHGD();

        List<NhanKhauHoGiaDinh> links = nhanKhauHoGiaDinhRepository
                .findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(maHGD);
        NhanKhau chuHo = findChuHo(links);

        List<PortalHouseholdResponse.MemberItem> members = links.stream()
                .sorted(Comparator
                        .comparing((NhanKhauHoGiaDinh l) -> !Boolean.TRUE.equals(l.getLaChuHo()))
                        .thenComparing(l -> l.getId().getNgayThamGia(), Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(l -> l.getNhanKhau().getMaCuDan()))
                .map(l -> {
                    NhanKhau nk = l.getNhanKhau();
                    return new PortalHouseholdResponse.MemberItem(
                            nk.getMaCuDan(),
                            nk.getHoTen(),
                            nk.getNgaySinh(),
                            nk.getGioiTinh(),
                            nk.getSoCCCD(),
                            nk.getSoDienThoai(),
                            nk.getEmail(),
                            l.getQuanHeVoiChuHo(),
                            Boolean.TRUE.equals(l.getLaChuHo()),
                            l.getId().getNgayThamGia()
                    );
                })
                .toList();

        List<PortalHouseholdResponse.VehicleItem> vehicles = phuongTienRepository
                .findByMaHGDOrderByNgayBatDauGuiDescMaPhuongTienDesc(maHGD).stream()
                .sorted(Comparator
                        .comparing((PhuongTien pt) -> !"DANG_GUI".equals(pt.getTrangThai()))
                        .thenComparing(PhuongTien::getNgayBatDauGui, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(pt -> new PortalHouseholdResponse.VehicleItem(
                        pt.getMaPhuongTien(),
                        pt.getBienSoXe(),
                        pt.getLoaiXe(),
                        pt.getNgayDangKy(),
                        pt.getNgayBatDauGui(),
                        pt.getNgayKetThucGui(),
                        pt.getTrangThai()
                ))
                .toList();

        List<String> memberIds = members.stream()
                .map(PortalHouseholdResponse.MemberItem::maCuDan)
                .toList();
        LocalDate homNay = LocalDate.now();
        List<PortalHouseholdResponse.TemporaryResidenceItem> tempList = memberIds.isEmpty()
                ? List.of()
                : tamTruTamVangRepository
                        .findByNhanKhau_MaCuDanInOrderByNgayBatDauDescMaKhaiBaoDesc(memberIds).stream()
                        .map(t -> new PortalHouseholdResponse.TemporaryResidenceItem(
                                t.getMaKhaiBao(),
                                t.getNhanKhau().getMaCuDan(),
                                t.getNhanKhau().getHoTen(),
                                t.getLoaiKhaiBao(),
                                t.getNgayBatDau(),
                                t.getNgayKetThuc(),
                                t.getDiaChiLienQuan(),
                                t.getLyDo(),
                                t.tinhTrangThai(homNay)
                        ))
                        .toList();

        return new PortalHouseholdResponse(
                toApartmentInfo(hgd.getCanHo()),
                toHouseholdInfo(hgd, chuHo),
                members,
                vehicles,
                tempList
        );
    }

    public PortalBillsResponse getBills(String username) {
        String maHGD = resolveMaHGD(username);
        DebtDetailResponse debtDetail = debtLookupService.getDebtDetail(maHGD);
        List<NoticeSummaryResponse> notices = thongBaoThuRepository.findRowsByMaHGD(maHGD).stream()
                .map(NoticeSummaryResponse::from)
                .toList();
        return new PortalBillsResponse(
                debtDetail.tongNo(),
                debtDetail.cacDong(),
                debtDetail.quyDangMo(),
                notices
        );
    }

    public NoticeDetailResponse getBillDetail(String username, String maTB) {
        String maHGD = resolveMaHGD(username);
        NoticeRow row = thongBaoThuRepository.findRowByMaTB(maTB)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy thông báo phí " + maTB));
        if (!maHGD.equals(row.getMaHGD())) {
            throw new NotFoundException("Không tìm thấy thông báo phí " + maTB);
        }
        return noticeService.getDetail(maTB);
    }

    public PortalPaymentsResponse getPayments(String username) {
        String maHGD = resolveMaHGD(username);
        List<ThanhToan> payments = thanhToanRepository
                .findByMaHGDAndTrangThaiOrderByNgayNopDescMaTTDesc(maHGD, "HIEU_LUC");

        if (payments.isEmpty()) {
            return new PortalPaymentsResponse(List.of(), List.of());
        }

        List<String> maTTs = payments.stream().map(ThanhToan::getMaTT).toList();
        Map<String, ThanhToan> ttMap = payments.stream()
                .collect(Collectors.toMap(ThanhToan::getMaTT, Function.identity()));

        List<ChiTietThanhToan> feeDetails = chiTietThanhToanRepository.findById_MaTTIn(maTTs);
        Map<String, List<ChiTietThanhToan>> feeByTT = feeDetails.stream()
                .collect(Collectors.groupingBy(c -> c.getId().getMaTT()));

        List<Long> kptIds = feeDetails.stream()
                .map(c -> c.getId().getMaKPT())
                .distinct()
                .toList();
        Map<Long, KhoanPhaiThu> kptMap = kptIds.isEmpty()
                ? Map.of()
                : khoanPhaiThuRepository.findByMaKPTInWithNoticeAndPeriod(kptIds).stream()
                        .collect(Collectors.toMap(KhoanPhaiThu::getMaKPT, Function.identity()));

        Set<String> touchedMaTBs = kptMap.values().stream()
                .map(k -> k.getThongBaoThu().getMaTB())
                .collect(Collectors.toSet());
        Map<String, BigDecimal> totalBilledByTB = new HashMap<>();
        if (!touchedMaTBs.isEmpty()) {
            for (KhoanPhaiThu k : khoanPhaiThuRepository.findByMaTBInWithType(touchedMaTBs)) {
                if (k.getLoaiKhoanThu() != null && "BAT_BUOC".equals(k.getLoaiKhoanThu().getLoaiThu())) {
                    BigDecimal amount = k.getThanhTien() != null ? k.getThanhTien() : BigDecimal.ZERO;
                    totalBilledByTB.merge(k.getThongBaoThu().getMaTB(), amount, BigDecimal::add);
                }
            }
        }

        List<DongGop> donations = dongGopRepository.findByMaTTIn(maTTs);
        Map<String, List<DongGop>> donationByTT = donations.stream()
                .collect(Collectors.groupingBy(DongGop::getMaTT));

        List<String> dotIds = donations.stream().map(DongGop::getMaDT).distinct().toList();
        Map<String, DotThu> dotMap = dotIds.isEmpty()
                ? Map.of()
                : dotThuRepository.findAllById(dotIds).stream()
                        .collect(Collectors.toMap(DotThu::getMaDT, Function.identity()));

        // Duyệt xuôi theo thời gian để tính chính xác nợ còn lại của ĐỢT ĐANG THU ngay sau mỗi phiếu thu
        // (khắc phục cả dữ liệu seed cũ có NoConLaiSauThu = NULL và không cộng nhầm đợt chưa thu tới)
        Comparator<ThongBaoThu> noticeOrder = Comparator
                .comparing((ThongBaoThu tb) -> tb.getDotThu().getNam(), Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(tb -> tb.getDotThu().getThang(), Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(ThongBaoThu::getMaTB);

        List<ThanhToan> chronological = new ArrayList<>(payments);
        chronological.sort(Comparator
                .comparing(ThanhToan::getNgayNop, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(ThanhToan::getMaTT, Comparator.nullsLast(Comparator.naturalOrder())));

        Map<String, BigDecimal> cumulativePaidByTB = new HashMap<>();
        Map<String, BigDecimal> periodDebtAfterByTT = new HashMap<>();
        Map<String, String> dotThuLabelByTT = new HashMap<>();
        Map<String, String> chiTietDotByTT = new HashMap<>();

        for (ThanhToan tt : chronological) {
            List<ChiTietThanhToan> lines = feeByTT.getOrDefault(tt.getMaTT(), List.of());
            List<DongGop> ttDonations = donationByTT.getOrDefault(tt.getMaTT(), List.of());

            Map<String, ThongBaoThu> noticesInReceipt = new LinkedHashMap<>();
            for (ChiTietThanhToan line : lines) {
                KhoanPhaiThu k = kptMap.get(line.getId().getMaKPT());
                if (k == null || k.getThongBaoThu() == null) continue;
                ThongBaoThu tb = k.getThongBaoThu();
                noticesInReceipt.putIfAbsent(tb.getMaTB(), tb);
                BigDecimal paid = line.getSoTienTra() != null ? line.getSoTienTra() : BigDecimal.ZERO;
                cumulativePaidByTB.merge(tb.getMaTB(), paid, BigDecimal::add);
            }

            if (!noticesInReceipt.isEmpty()) {
                List<ThongBaoThu> sortedNotices = noticesInReceipt.values().stream()
                        .sorted(noticeOrder)
                        .toList();
                ThongBaoThu targetNotice = sortedNotices.get(sortedNotices.size() - 1);
                BigDecimal totalTarget = totalBilledByTB.getOrDefault(targetNotice.getMaTB(), BigDecimal.ZERO);
                BigDecimal paidSoFar = cumulativePaidByTB.getOrDefault(targetNotice.getMaTB(), BigDecimal.ZERO);
                BigDecimal remaining = totalTarget.subtract(paidSoFar);
                periodDebtAfterByTT.put(tt.getMaTT(), remaining.signum() > 0 ? remaining : BigDecimal.ZERO);

                String mainPeriod = "Kỳ " + targetNotice.getDotThu().getKyThu();
                dotThuLabelByTT.put(tt.getMaTT(), mainPeriod);

                List<String> extraParts = new ArrayList<>();
                if (sortedNotices.size() > 1) {
                    String olderPeriods = sortedNotices.subList(0, sortedNotices.size() - 1).stream()
                            .map(tb -> tb.getDotThu().getKyThu())
                            .distinct()
                            .collect(Collectors.joining(", "));
                    extraParts.add("Gồm nợ cũ: " + olderPeriods);
                }
                if (!ttDonations.isEmpty()) {
                    extraParts.add("Kèm đóng góp quỹ");
                }
                if (!extraParts.isEmpty()) {
                    chiTietDotByTT.put(tt.getMaTT(), String.join(" · ", extraParts));
                }
            } else if (!ttDonations.isEmpty()) {
                String fundNames = ttDonations.stream()
                        .map(g -> {
                            DotThu dt = dotMap.get(g.getMaDT());
                            return dt != null ? dt.getTenDotThu() : g.getMaDT();
                        })
                        .distinct()
                        .collect(Collectors.joining(", "));
                dotThuLabelByTT.put(tt.getMaTT(), "Quỹ: " + fundNames);
                periodDebtAfterByTT.put(tt.getMaTT(), null);
            } else {
                dotThuLabelByTT.put(tt.getMaTT(), "—");
                periodDebtAfterByTT.put(tt.getMaTT(), tt.getNoConLaiSauThu());
            }
        }

        List<String> collectorIds = payments.stream()
                .map(ThanhToan::getMaNguoiXacNhan)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<String, String> collectorNames = collectorIds.isEmpty()
                ? Map.of()
                : thanhVienBQTRepository.findAllById(collectorIds).stream()
                        .collect(Collectors.toMap(ThanhVienBQT::getMaTV, ThanhVienBQT::getHoTen));

        List<PortalPaymentsResponse.PaymentItem> paymentItems = payments.stream()
                .map(tt -> {
                    List<ChiTietThanhToan> lines = feeByTT.getOrDefault(tt.getMaTT(), List.of());
                    BigDecimal tongPhi = lines.stream()
                            .map(ChiTietThanhToan::getSoTienTra)
                            .filter(Objects::nonNull)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal tongGop = donationByTT.getOrDefault(tt.getMaTT(), List.of()).stream()
                            .map(DongGop::getSoTien)
                            .filter(Objects::nonNull)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new PortalPaymentsResponse.PaymentItem(
                            tt.getMaTT(),
                            dotThuLabelByTT.getOrDefault(tt.getMaTT(), "—"),
                            chiTietDotByTT.get(tt.getMaTT()),
                            tt.getNgayNop(),
                            tt.getSoTien(),
                            tt.getHinhThucTT(),
                            tt.getGhiChu(),
                            periodDebtAfterByTT.get(tt.getMaTT()),
                            tt.getMaNguoiXacNhan() != null
                                    ? collectorNames.getOrDefault(tt.getMaNguoiXacNhan(), tt.getMaNguoiXacNhan())
                                    : null,
                            lines.size(),
                            tongPhi,
                            tongGop
                    );
                })
                .toList();

        List<PortalPaymentsResponse.DonationItem> donationItems = donations.stream()
                .sorted(Comparator
                        .comparing((DongGop g) -> {
                            ThanhToan tt = ttMap.get(g.getMaTT());
                            return tt != null ? tt.getNgayNop() : null;
                        }, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(DongGop::getMaDG, Comparator.reverseOrder()))
                .map(g -> {
                    DotThu dt = dotMap.get(g.getMaDT());
                    ThanhToan tt = ttMap.get(g.getMaTT());
                    return new PortalPaymentsResponse.DonationItem(
                            g.getMaDG(),
                            g.getMaDT(),
                            dt != null ? dt.getTenDotThu() : g.getMaDT(),
                            dt != null ? dt.getKyThu() : null,
                            g.getSoTien(),
                            g.getMaTT(),
                            tt != null ? tt.getNgayNop() : null,
                            tt != null ? tt.getHinhThucTT() : null
                    );
                })
                .toList();

        return new PortalPaymentsResponse(paymentItems, donationItems);
    }

    public byte[] generateReceiptPdf(String username, String maTT) {
        String maHGD = resolveMaHGD(username);
        ThanhToan tt = thanhToanRepository.findById(maTT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu thu " + maTT));
        if (!maHGD.equals(tt.getMaHGD()) || !"HIEU_LUC".equals(tt.getTrangThai())) {
            throw new NotFoundException("Không tìm thấy phiếu thu " + maTT);
        }
        return receiptService.generatePdf(maTT);
    }

    private String resolveMaHGD(String username) {
        TaiKhoanCuDan tk = taiKhoanCuDanRepository.findByTenDangNhap(username)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản cư dân"));
        return tk.getMaHGD();
    }

    private HoGiaDinh resolveHousehold(String username) {
        String maHGD = resolveMaHGD(username);
        return hoGiaDinhRepository.findById(maHGD)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy thông tin hộ gia đình " + maHGD));
    }

    private static NhanKhau findChuHo(List<NhanKhauHoGiaDinh> links) {
        return links.stream()
                .filter(l -> Boolean.TRUE.equals(l.getLaChuHo()))
                .map(NhanKhauHoGiaDinh::getNhanKhau)
                .findFirst()
                .orElse(null);
    }

    private static PortalOverviewResponse.ApartmentInfo toApartmentInfo(CanHo c) {
        if (c == null) {
            return new PortalOverviewResponse.ApartmentInfo(null, null, null, null, null, null);
        }
        return new PortalOverviewResponse.ApartmentInfo(
                c.getMaCanHo(),
                c.getSoCanHo(),
                c.getTang(),
                c.getDienTich(),
                c.getLoaiCanHo(),
                c.getTrangThai()
        );
    }

    private static PortalOverviewResponse.HouseholdInfo toHouseholdInfo(HoGiaDinh hgd, NhanKhau chuHo) {
        return new PortalOverviewResponse.HouseholdInfo(
                hgd.getMaHGD(),
                hgd.getTenHo(),
                hgd.getNgayLapHo(),
                hgd.getNgayRoiDi(),
                hgd.getHanMucNo(),
                hgd.getTrangThai(),
                hgd.getGhiChu(),
                chuHo != null ? chuHo.getHoTen() : null,
                chuHo != null ? chuHo.getSoDienThoai() : null,
                chuHo != null ? chuHo.getEmail() : null
        );
    }
}
