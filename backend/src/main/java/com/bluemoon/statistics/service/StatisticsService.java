package com.bluemoon.statistics.service;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.util.ExcelExporter;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import com.bluemoon.statistics.dto.*;
import com.bluemoon.statistics.repository.StatisticsQueryRepository;
import com.bluemoon.statistics.repository.StatisticsQueryRepository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * #16 & #17: Thống kê tổng thu, tổng nợ, thu theo khoản và xuất danh sách hộ còn nợ ra Excel.
 * Chỉ đọc dữ liệu, tuân thủ nguồn công nợ duy nhất từ KhoanPhaiThu (BAT_BUOC) và thực thu từ
 * ChiTietThanhToan + DongGop của các phiếu thu HIEU_LUC.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatisticsService {

    private static final LocalDateTime MIN_DATETIME = LocalDateTime.of(1970, 1, 1, 0, 0, 0);
    private static final LocalDateTime MAX_DATETIME = LocalDateTime.of(9999, 12, 31, 23, 59, 59);
    private static final int RECENT_PAYMENT_LIMIT = 15;
    private static final Comparator<Integer> NULLS_LAST = Comparator.nullsLast(Comparator.naturalOrder());

    private final StatisticsQueryRepository queryRepository;
    private final LoaiKhoanThuRepository loaiKhoanThuRepository;
    private final DotThuRepository dotThuRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private final ThanhVienBQTRepository thanhVienBQTRepository;

    public StatisticsDashboardResponse getDashboard(LocalDate tuNgay, LocalDate denNgay) {
        validateDateRange(tuNgay, denNgay);
        boolean hasDateFilter = tuNgay != null || denNgay != null;
        LocalDateTime tuLuc = toStartDateTime(tuNgay);
        LocalDateTime denLuc = toExclusiveEndDateTime(denNgay);

        List<LoaiKhoanThu> allTypes = loaiKhoanThuRepository.findAllByOrderByMaLKTAsc();
        Map<String, LoaiKhoanThu> typeById = allTypes.stream()
                .collect(Collectors.toMap(LoaiKhoanThu::getMaLKT, Function.identity()));

        Map<String, BigDecimal> mandatoryCollectedByType = queryRepository.sumDaThuPhiTheoKhoan(tuLuc, denLuc).stream()
                .collect(Collectors.toMap(FeeCollectedRow::getMaLKT, r -> nz(r.getTongDaThu())));

        List<DotThu> campaigns = dotThuRepository.findByLoaiDotOrderByNgayBatDauDesc("DONG_GOP");
        Map<String, DotThu> campaignById = campaigns.stream()
                .collect(Collectors.toMap(DotThu::getMaDT, Function.identity()));
        List<CampaignCollectedRow> campaignCollectedRows = queryRepository.sumDongGopTheoDot(tuLuc, denLuc);
        Map<String, CampaignCollectedRow> campaignAggById = campaignCollectedRows.stream()
                .collect(Collectors.toMap(CampaignCollectedRow::getMaDT, Function.identity()));

        // Gom tiền đóng góp tự nguyện theo loại quỹ (DotThu.maLKT)
        Map<String, BigDecimal> voluntaryCollectedByType = new LinkedHashMap<>();
        BigDecimal orphanVoluntary = BigDecimal.ZERO;
        for (CampaignCollectedRow row : campaignCollectedRows) {
            BigDecimal amount = nz(row.getTongThu());
            DotThu dot = campaignById.get(row.getMaDT());
            String maLKT = dot != null ? dot.getMaLKT() : null;
            if (maLKT != null && typeById.containsKey(maLKT)) {
                voluntaryCollectedByType.merge(maLKT, amount, BigDecimal::add);
            } else {
                orphanVoluntary = orphanVoluntary.add(amount);
            }
        }

        Map<String, BigDecimal[]> receivableTotalsByType = new LinkedHashMap<>();
        BigDecimal tongPhaiThu;
        BigDecimal tongNo;
        int soHoConNo;
        Map<String, Long> debtorCountByPeriod;
        Map<String, PeriodTotals> periodTotalsById = new LinkedHashMap<>();

        if (!hasDateFilter) {
            Map<String, FeeReceivableRow> receivableByType = queryRepository.sumPhaiThuVaNoTheoKhoan().stream()
                    .collect(Collectors.toMap(FeeReceivableRow::getMaLKT, Function.identity()));
            for (Map.Entry<String, FeeReceivableRow> e : receivableByType.entrySet()) {
                receivableTotalsByType.put(e.getKey(), new BigDecimal[]{
                        nz(e.getValue().getTongPhaiThu()),
                        nz(e.getValue().getTongConNo())
                });
            }
            tongPhaiThu = receivableByType.values().stream()
                    .map(r -> nz(r.getTongPhaiThu()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            List<HouseholdPeriodDebtRow> debtRows = queryRepository.findNoTheoHoVaKy(null);
            tongNo = debtRows.stream()
                    .map(r -> nz(r.getConNo()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            soHoConNo = (int) debtRows.stream().map(HouseholdPeriodDebtRow::getMaHGD).distinct().count();
            debtorCountByPeriod = debtRows.stream()
                    .collect(Collectors.groupingBy(
                            HouseholdPeriodDebtRow::getMaDT,
                            Collectors.mapping(HouseholdPeriodDebtRow::getMaHGD,
                                    Collectors.collectingAndThen(Collectors.toSet(), s -> (long) s.size()))));

            for (PeriodReceivableRow agg : queryRepository.sumTheoKyThuPhi()) {
                periodTotalsById.put(agg.getMaDT(), new PeriodTotals(
                        agg.getSoHoPhatHanh(),
                        nz(agg.getTongPhaiThu()),
                        nz(agg.getTongDaThu()),
                        nz(agg.getTongConNo())));
            }
        } else {
            List<ReceivableLineRow> lines = queryRepository.findReceivableLinesInPeriodRange(tuNgay, denNgay, null);
            Map<Long, BigDecimal> paidByKpt = denNgay != null
                    ? queryRepository.sumPaidByKptBefore(tuNgay, denNgay, null, denLuc).stream()
                            .collect(Collectors.toMap(PaidByKptRow::getMaKPT, r -> nz(r.getTongDaTra())))
                    : Map.of();

            BigDecimal sumPhaiThu = BigDecimal.ZERO;
            BigDecimal sumNo = BigDecimal.ZERO;
            Set<String> debtorHouseholds = new HashSet<>();
            Map<String, Set<String>> debtorsByPeriod = new LinkedHashMap<>();
            Map<String, Set<String>> issuedHouseholdsByPeriod = new LinkedHashMap<>();
            Map<String, BigDecimal[]> periodAmounts = new LinkedHashMap<>();

            for (ReceivableLineRow line : lines) {
                BigDecimal thanhTien = nz(line.getThanhTien());
                BigDecimal daThu = denNgay != null
                        ? paidByKpt.getOrDefault(line.getMaKPT(), BigDecimal.ZERO)
                        : nz(line.getDaThanhToan());
                if (daThu.compareTo(thanhTien) > 0) {
                    daThu = thanhTien;
                }
                BigDecimal conNo = thanhTien.subtract(daThu).max(BigDecimal.ZERO);

                sumPhaiThu = sumPhaiThu.add(thanhTien);
                sumNo = sumNo.add(conNo);

                BigDecimal[] typePair = receivableTotalsByType.computeIfAbsent(
                        line.getMaLKT(), k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                typePair[0] = typePair[0].add(thanhTien);
                typePair[1] = typePair[1].add(conNo);

                issuedHouseholdsByPeriod.computeIfAbsent(line.getMaDT(), k -> new HashSet<>())
                        .add(line.getMaHGD());
                BigDecimal[] pAmt = periodAmounts.computeIfAbsent(
                        line.getMaDT(), k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO});
                pAmt[0] = pAmt[0].add(thanhTien);
                pAmt[1] = pAmt[1].add(daThu);
                pAmt[2] = pAmt[2].add(conNo);

                if (conNo.signum() > 0) {
                    debtorHouseholds.add(line.getMaHGD());
                    debtorsByPeriod.computeIfAbsent(line.getMaDT(), k -> new HashSet<>())
                            .add(line.getMaHGD());
                }
            }

            tongPhaiThu = sumPhaiThu;
            tongNo = sumNo;
            soHoConNo = debtorHouseholds.size();
            debtorCountByPeriod = new LinkedHashMap<>();
            for (Map.Entry<String, Set<String>> e : debtorsByPeriod.entrySet()) {
                debtorCountByPeriod.put(e.getKey(), (long) e.getValue().size());
            }
            for (Map.Entry<String, BigDecimal[]> e : periodAmounts.entrySet()) {
                BigDecimal[] vals = e.getValue();
                long soHoPhatHanh = issuedHouseholdsByPeriod.getOrDefault(e.getKey(), Set.of()).size();
                periodTotalsById.put(e.getKey(), new PeriodTotals(soHoPhatHanh, vals[0], vals[1], vals[2]));
            }
        }

        // Sắp xếp khoản bắt buộc trước (theo ThuTuGachNo), khoản tự nguyện sau
        List<LoaiKhoanThu> sortedTypes = allTypes.stream()
                .sorted(Comparator
                        .comparing((LoaiKhoanThu l) -> !"BAT_BUOC".equals(l.getLoaiThu()))
                        .thenComparing(LoaiKhoanThu::getThuTuGachNo, NULLS_LAST)
                        .thenComparing(LoaiKhoanThu::getMaLKT))
                .toList();

        List<FeeTypeStatResponse> thuTheoKhoan = new ArrayList<>();
        for (LoaiKhoanThu l : sortedTypes) {
            boolean batBuoc = "BAT_BUOC".equals(l.getLoaiThu());
            BigDecimal[] rec = receivableTotalsByType.get(l.getMaLKT());
            BigDecimal phaiThu = batBuoc && rec != null ? rec[0] : BigDecimal.ZERO;
            BigDecimal conNo = batBuoc && rec != null ? rec[1] : BigDecimal.ZERO;
            BigDecimal daThu = batBuoc
                    ? mandatoryCollectedByType.getOrDefault(l.getMaLKT(), BigDecimal.ZERO)
                    : voluntaryCollectedByType.getOrDefault(l.getMaLKT(), BigDecimal.ZERO);

            if ("HOAT_DONG".equals(l.getTrangThai())
                    || phaiThu.signum() > 0 || daThu.signum() > 0 || conNo.signum() > 0) {
                thuTheoKhoan.add(new FeeTypeStatResponse(
                        l.getMaLKT(), l.getTenLKT(), l.getLoaiThu(), l.getTrangThai(),
                        phaiThu, daThu, conNo));
            }
        }
        if (orphanVoluntary.signum() > 0) {
            thuTheoKhoan.add(new FeeTypeStatResponse(
                    "QUY_KHAC", "Đóng góp tự nguyện khác", "TU_NGUYEN", "HOAT_DONG",
                    BigDecimal.ZERO, orphanVoluntary, BigDecimal.ZERO));
        }

        BigDecimal tongThuPhiBatBuoc = mandatoryCollectedByType.values().stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tongThuDongGop = campaignCollectedRows.stream()
                .map(r -> nz(r.getTongThu()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tongThu = tongThuPhiBatBuoc.add(tongThuDongGop);

        // Thống kê theo kỳ thu phí tháng
        List<PeriodStatResponse> theoKy = dotThuRepository
                .findByLoaiDotOrderByNamDescThangDesc("THU_PHI_THANG")
                .stream()
                .filter(d -> !hasDateFilter || overlapsDateRange(d, tuNgay, denNgay))
                .map(d -> {
                    PeriodTotals agg = periodTotalsById.get(d.getMaDT());
                    long soHoPhatHanh = agg != null ? agg.soHoPhatHanh() : 0L;
                    long hoNo = debtorCountByPeriod.getOrDefault(d.getMaDT(), 0L);
                    BigDecimal ps = agg != null ? agg.tongPhaiThu() : BigDecimal.ZERO;
                    BigDecimal dt = agg != null ? agg.tongDaThu() : BigDecimal.ZERO;
                    BigDecimal cn = agg != null ? agg.tongConNo() : BigDecimal.ZERO;
                    return new PeriodStatResponse(d.getMaDT(), d.getTenDotThu(), d.getKyThu(),
                            d.getThang(), d.getNam(), d.getTrangThai(),
                            soHoPhatHanh, hoNo, ps, dt, cn);
                })
                .filter(p -> p.soHoPhatHanh() > 0 || !"DA_KHOA".equals(p.trangThai()))
                .toList();

        // Thống kê theo đợt đóng góp tự nguyện
        List<CampaignStatResponse> theoDotDongGop = campaigns.stream()
                .map(d -> {
                    CampaignCollectedRow agg = campaignAggById.get(d.getMaDT());
                    LoaiKhoanThu quy = d.getMaLKT() != null ? typeById.get(d.getMaLKT()) : null;
                    return new CampaignStatResponse(
                            d.getMaDT(),
                            d.getTenDotThu(),
                            d.getKyThu(),
                            d.getMaLKT(),
                            quy != null ? quy.getTenLKT() : null,
                            d.getNgayBatDau(),
                            d.getHanNop(),
                            d.getTrangThai(),
                            agg != null ? agg.getSoLuotDongGop() : 0L,
                            agg != null ? agg.getSoHoThamGia() : 0L,
                            agg != null ? nz(agg.getTongThu()) : BigDecimal.ZERO);
                })
                .toList();

        long soPhieuThu = queryRepository.countPhieuThu(tuLuc, denLuc);
        int soHoDangO = hoGiaDinhRepository.findAllDangOWithCanHo().size();
        List<RecentPaymentResponse> phieuThuGanDay = buildRecentPayments(
                queryRepository.findRecentPayments(tuLuc, denLuc, PageRequest.of(0, RECENT_PAYMENT_LIMIT)));

        return new StatisticsDashboardResponse(
                tuNgay, denNgay,
                tongThu, tongThuPhiBatBuoc, tongThuDongGop,
                tongPhaiThu, tongNo,
                soPhieuThu, soHoDangO, soHoConNo,
                thuTheoKhoan, theoKy, theoDotDongGop, phieuThuGanDay);
    }

    /**
     * Danh sách toàn bộ hộ còn nợ (kể cả hộ đã chuyển đi), có thể lọc theo kỳ thu maDT và từ khóa.
     */
    public List<DebtorHouseholdResponse> findDebtors(String maDT, String keyword) {
        return findDebtors(maDT, keyword, null, null);
    }

    /**
     * Danh sách hộ còn nợ có hỗ trợ lọc theo khoảng ngày (lọc theo kỳ thu trong khoảng và tính dư nợ tại mốc đến ngày).
     */
    public List<DebtorHouseholdResponse> findDebtors(String maDT, String keyword,
                                                     LocalDate tuNgay, LocalDate denNgay) {
        validateDateRange(tuNgay, denNgay);
        String cleanMaDT = blankToNull(maDT);
        List<HouseholdPeriodDebtRow> rows = (tuNgay == null && denNgay == null)
                ? queryRepository.findNoTheoHoVaKy(cleanMaDT)
                : buildFilteredDebtRows(cleanMaDT, tuNgay, denNgay);
        if (rows.isEmpty()) {
            return List.of();
        }

        Map<String, List<HouseholdPeriodDebtRow>> byHo = new LinkedHashMap<>();
        for (HouseholdPeriodDebtRow r : rows) {
            byHo.computeIfAbsent(r.getMaHGD(), k -> new ArrayList<>()).add(r);
        }

        List<String> maHGDs = new ArrayList<>(byHo.keySet());
        Map<String, HoGiaDinh> hoById = queryRepository.findHoWithCanHoByIds(maHGDs).stream()
                .collect(Collectors.toMap(HoGiaDinh::getMaHGD, Function.identity()));
        Map<String, NhanKhauHoGiaDinh> chuHoById = nhanKhauHoGiaDinhRepository.findChuHoByMaHGDs(maHGDs).stream()
                .collect(Collectors.toMap(
                        n -> n.getHoGiaDinh().getMaHGD(),
                        Function.identity(),
                        (first, second) -> first));

        String kw = (keyword == null || keyword.isBlank()) ? null : normalize(keyword);

        List<DebtorHouseholdResponse> result = new ArrayList<>();
        for (Map.Entry<String, List<HouseholdPeriodDebtRow>> entry : byHo.entrySet()) {
            String maHGD = entry.getKey();
            List<HouseholdPeriodDebtRow> list = entry.getValue();
            HoGiaDinh hgd = hoById.get(maHGD);
            CanHo canHo = hgd != null ? hgd.getCanHo() : null;
            NhanKhauHoGiaDinh chuHo = chuHoById.get(maHGD);

            String tenHo = hgd != null ? hgd.getTenHo() : maHGD;
            String trangThaiHo = hgd != null ? hgd.getTrangThai() : null;
            String maCanHo = canHo != null ? canHo.getMaCanHo() : "";
            String soCanHo = canHo != null ? canHo.getSoCanHo() : "";
            int tang = canHo != null ? canHo.getTang() : 0;
            String tenChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                    ? chuHo.getNhanKhau().getHoTen() : null;
            String sdtChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                    ? chuHo.getNhanKhau().getSoDienThoai() : null;
            String emailChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                    ? chuHo.getNhanKhau().getEmail() : null;

            int soKyNo = (int) list.stream().map(HouseholdPeriodDebtRow::getMaDT).distinct().count();
            String cacKyNo = list.stream()
                    .map(HouseholdPeriodDebtRow::getKyThu)
                    .filter(Objects::nonNull)
                    .distinct()
                    .collect(Collectors.joining(", "));
            int soKhoanConNo = list.stream().mapToInt(r -> (int) r.getSoKhoanConNo()).sum();
            LocalDate hanNopCuNhat = list.stream()
                    .map(HouseholdPeriodDebtRow::getHanNop)
                    .filter(Objects::nonNull)
                    .min(Comparator.naturalOrder())
                    .orElse(null);
            BigDecimal tongNo = list.stream()
                    .map(r -> nz(r.getConNo()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            if (kw != null && !matchesKeyword(kw, maHGD, tenHo, maCanHo, soCanHo, tenChuHo, sdtChuHo, emailChuHo, cacKyNo)) {
                continue;
            }

            result.add(new DebtorHouseholdResponse(
                    maHGD, tenHo, trangThaiHo, maCanHo, soCanHo, tang,
                    tenChuHo, sdtChuHo, emailChuHo, soKyNo, cacKyNo, soKhoanConNo, hanNopCuNhat, tongNo));
        }

        result.sort(Comparator
                .comparingInt(DebtorHouseholdResponse::tang)
                .thenComparing(DebtorHouseholdResponse::soCanHo)
                .thenComparing(DebtorHouseholdResponse::maHGD));
        return result;
    }

    /**
     * #17: Xuất danh sách hộ còn nợ ra file Excel (.xlsx), dùng cùng bộ lọc với findDebtors().
     */
    public byte[] exportDebtorsExcel(String maDT, String keyword) {
        return exportDebtorsExcel(maDT, keyword, null, null);
    }

    public byte[] exportDebtorsExcel(String maDT, String keyword, LocalDate tuNgay, LocalDate denNgay) {
        List<DebtorHouseholdResponse> debtors = findDebtors(maDT, keyword, tuNgay, denNgay);

        List<String> headers = List.of(
                "STT", "Mã hộ", "Số căn hộ", "Tầng", "Tên hộ gia đình",
                "Chủ hộ", "Số điện thoại", "Email", "Trạng thái hộ",
                "Số kỳ nợ", "Các kỳ còn nợ", "Số khoản chưa nộp đủ",
                "Hạn nộp cũ nhất", "Tổng tiền còn nợ (VNĐ)");

        List<List<Object>> rows = new ArrayList<>();
        int stt = 1;
        for (DebtorHouseholdResponse d : debtors) {
            rows.add(Arrays.asList(
                    stt++,
                    d.maHGD(),
                    d.soCanHo(),
                    d.tang(),
                    d.tenHo(),
                    d.tenChuHo(),
                    d.soDienThoaiChuHo(),
                    d.emailChuHo(),
                    nhanTrangThaiHo(d.trangThaiHo()),
                    d.soKyNo(),
                    d.cacKyNo(),
                    d.soKhoanConNo(),
                    d.hanNopCuNhat(),
                    d.tongNo()));
        }
        return ExcelExporter.export("Hộ còn nợ", headers, rows);
    }

    /**
     * Danh sách người / hộ đã quyên góp quỹ tự nguyện, lọc theo đợt đóng góp (maDT), loại quỹ (maLKT) hoặc từ khóa.
     */
    public List<CampaignDonationResponse> findCampaignDonations(String maDT, String maLKT, String keyword) {
        return findCampaignDonations(maDT, maLKT, keyword, null, null);
    }

    public List<CampaignDonationResponse> findCampaignDonations(String maDT, String maLKT, String keyword,
                                                                LocalDate tuNgay, LocalDate denNgay) {
        validateDateRange(tuNgay, denNgay);
        String cleanMaDT = blankToNull(maDT);
        String cleanMaLKT = blankToNull(maLKT);
        String kw = (keyword == null || keyword.isBlank()) ? null : normalize(keyword);

        List<CampaignDonationRow> rows = (tuNgay == null && denNgay == null)
                ? queryRepository.findDonations(cleanMaDT)
                : queryRepository.findDonationsInRange(cleanMaDT, toStartDateTime(tuNgay), toExclusiveEndDateTime(denNgay));
        if (rows.isEmpty()) {
            return List.of();
        }

        Set<String> dotIds = rows.stream().map(CampaignDonationRow::getMaDT).collect(Collectors.toSet());
        Map<String, DotThu> dotById = dotThuRepository.findAllById(dotIds).stream()
                .collect(Collectors.toMap(DotThu::getMaDT, Function.identity()));

        Set<String> lktIds = dotById.values().stream()
                .map(DotThu::getMaLKT)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, LoaiKhoanThu> lktById = lktIds.isEmpty()
                ? Map.of()
                : loaiKhoanThuRepository.findAllById(lktIds).stream()
                        .collect(Collectors.toMap(LoaiKhoanThu::getMaLKT, Function.identity()));

        List<String> maHGDs = rows.stream().map(CampaignDonationRow::getMaHGD).distinct().toList();
        Map<String, HoGiaDinh> hoById = queryRepository.findHoWithCanHoByIds(maHGDs).stream()
                .collect(Collectors.toMap(HoGiaDinh::getMaHGD, Function.identity()));
        Map<String, NhanKhauHoGiaDinh> chuHoById = nhanKhauHoGiaDinhRepository.findChuHoByMaHGDs(maHGDs).stream()
                .collect(Collectors.toMap(
                        n -> n.getHoGiaDinh().getMaHGD(),
                        Function.identity(),
                        (first, second) -> first));

        List<CampaignDonationResponse> result = new ArrayList<>();
        for (CampaignDonationRow r : rows) {
            DotThu dot = dotById.get(r.getMaDT());
            String dotMaLKT = dot != null ? dot.getMaLKT() : null;
            if (cleanMaLKT != null && !cleanMaLKT.equals(dotMaLKT)) {
                continue;
            }
            LoaiKhoanThu lkt = dotMaLKT != null ? lktById.get(dotMaLKT) : null;
            HoGiaDinh hgd = hoById.get(r.getMaHGD());
            NhanKhauHoGiaDinh chuHo = chuHoById.get(r.getMaHGD());

            String tenDot = dot != null ? dot.getTenDotThu() : r.getMaDT();
            String tenLKT = lkt != null ? lkt.getTenLKT() : null;
            String tenHo = hgd != null ? hgd.getTenHo() : r.getMaHGD();
            String soCanHo = (hgd != null && hgd.getCanHo() != null) ? hgd.getCanHo().getSoCanHo() : "";
            String tenChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                    ? chuHo.getNhanKhau().getHoTen() : null;
            String sdtChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                    ? chuHo.getNhanKhau().getSoDienThoai() : null;

            if (kw != null && !matchesKeyword(kw, r.getMaHGD(), tenHo, soCanHo, tenChuHo, sdtChuHo,
                    r.getMaTT(), r.getMaDT(), tenDot, tenLKT)) {
                continue;
            }

            result.add(new CampaignDonationResponse(
                    r.getMaDG(), r.getMaDT(), tenDot, dotMaLKT, tenLKT,
                    r.getMaHGD(), tenHo, soCanHo, tenChuHo, sdtChuHo,
                    nz(r.getSoTien()), r.getMaTT(), r.getNgayNop(), r.getHinhThucTT(), r.getGhiChu()));
        }
        return result;
    }

    private List<RecentPaymentResponse> buildRecentPayments(List<ThanhToan> payments) {
        if (payments.isEmpty()) {
            return List.of();
        }
        Set<String> maHGDs = payments.stream().map(ThanhToan::getMaHGD).collect(Collectors.toSet());
        Set<String> maTVs = payments.stream().map(ThanhToan::getMaNguoiXacNhan).collect(Collectors.toSet());

        Map<String, HoGiaDinh> hoById = queryRepository.findHoWithCanHoByIds(maHGDs).stream()
                .collect(Collectors.toMap(HoGiaDinh::getMaHGD, Function.identity()));
        Map<String, String> nguoiThuById = thanhVienBQTRepository.findAllById(maTVs).stream()
                .collect(Collectors.toMap(ThanhVienBQT::getMaTV, ThanhVienBQT::getHoTen));

        return payments.stream()
                .map(tt -> {
                    HoGiaDinh hgd = hoById.get(tt.getMaHGD());
                    String tenHo = hgd != null ? hgd.getTenHo() : tt.getMaHGD();
                    String soCanHo = (hgd != null && hgd.getCanHo() != null) ? hgd.getCanHo().getSoCanHo() : "";
                    String tenNguoiThu = nguoiThuById.getOrDefault(tt.getMaNguoiXacNhan(), tt.getMaNguoiXacNhan());
                    return new RecentPaymentResponse(
                            tt.getMaTT(), tt.getMaHGD(), tenHo, soCanHo,
                            tt.getNgayNop(), tt.getHinhThucTT(), tt.getSoTien(),
                            tenNguoiThu, tt.getGhiChu());
                })
                .toList();
    }

    private record PeriodTotals(long soHoPhatHanh, BigDecimal tongPhaiThu, BigDecimal tongDaThu, BigDecimal tongConNo) {}

    private List<HouseholdPeriodDebtRow> buildFilteredDebtRows(String maDT, LocalDate tuNgay, LocalDate denNgay) {
        List<ReceivableLineRow> lines = queryRepository.findReceivableLinesInPeriodRange(tuNgay, denNgay, maDT);
        if (lines.isEmpty()) {
            return List.of();
        }
        LocalDateTime denLuc = toExclusiveEndDateTime(denNgay);
        Map<Long, BigDecimal> paidByKpt = denNgay != null
                ? queryRepository.sumPaidByKptBefore(tuNgay, denNgay, maDT, denLuc).stream()
                        .collect(Collectors.toMap(PaidByKptRow::getMaKPT, r -> nz(r.getTongDaTra())))
                : Map.of();

        record GroupKey(String maHGD, String maDT) {}
        class Acc {
            String maHGD;
            String maDT;
            String kyThu;
            Integer nam;
            Integer thang;
            LocalDate hanNop;
            long soKhoanConNo;
            BigDecimal conNo = BigDecimal.ZERO;
        }

        Map<GroupKey, Acc> grouped = new LinkedHashMap<>();
        for (ReceivableLineRow line : lines) {
            BigDecimal thanhTien = nz(line.getThanhTien());
            BigDecimal daThu = denNgay != null
                    ? paidByKpt.getOrDefault(line.getMaKPT(), BigDecimal.ZERO)
                    : nz(line.getDaThanhToan());
            BigDecimal conNo = thanhTien.subtract(daThu).max(BigDecimal.ZERO);
            if (conNo.signum() <= 0) {
                continue;
            }
            Acc acc = grouped.computeIfAbsent(new GroupKey(line.getMaHGD(), line.getMaDT()), k -> {
                Acc a = new Acc();
                a.maHGD = line.getMaHGD();
                a.maDT = line.getMaDT();
                a.kyThu = line.getKyThu();
                a.nam = line.getNam();
                a.thang = line.getThang();
                a.hanNop = line.getHanNop();
                return a;
            });
            acc.soKhoanConNo++;
            acc.conNo = acc.conNo.add(conNo);
            if (line.getHanNop() != null && (acc.hanNop == null || line.getHanNop().isBefore(acc.hanNop))) {
                acc.hanNop = line.getHanNop();
            }
        }

        List<HouseholdPeriodDebtRow> result = new ArrayList<>();
        for (Acc acc : grouped.values()) {
            if (acc.conNo.signum() <= 0) {
                continue;
            }
            result.add(new HouseholdPeriodDebtRow() {
                @Override public String getMaHGD() { return acc.maHGD; }
                @Override public String getMaDT() { return acc.maDT; }
                @Override public String getKyThu() { return acc.kyThu; }
                @Override public Integer getNam() { return acc.nam; }
                @Override public Integer getThang() { return acc.thang; }
                @Override public LocalDate getHanNop() { return acc.hanNop; }
                @Override public long getSoKhoanConNo() { return acc.soKhoanConNo; }
                @Override public BigDecimal getConNo() { return acc.conNo; }
            });
        }
        return result;
    }

    private static void validateDateRange(LocalDate tuNgay, LocalDate denNgay) {
        if (tuNgay != null && denNgay != null && denNgay.isBefore(tuNgay)) {
            throw new BusinessException("Đến ngày phải sau hoặc bằng từ ngày");
        }
    }

    private static LocalDateTime toStartDateTime(LocalDate tuNgay) {
        return tuNgay != null ? tuNgay.atStartOfDay() : MIN_DATETIME;
    }

    private static LocalDateTime toExclusiveEndDateTime(LocalDate denNgay) {
        return (denNgay != null && denNgay.getYear() < 9999)
                ? denNgay.plusDays(1).atStartOfDay()
                : MAX_DATETIME;
    }

    private static boolean overlapsDateRange(DotThu d, LocalDate tuNgay, LocalDate denNgay) {
        if (tuNgay != null && d.getHanNop() != null && d.getHanNop().isBefore(tuNgay)) {
            return false;
        }
        if (denNgay != null && d.getNgayBatDau() != null && d.getNgayBatDau().isAfter(denNgay)) {
            return false;
        }
        return true;
    }

    private static String nhanTrangThaiHo(String trangThai) {
        if (trangThai == null) return "";
        return switch (trangThai) {
            case "DANG_O" -> "Đang ở";
            case "DA_CHUYEN_DI" -> "Đã chuyển đi";
            default -> trangThai;
        };
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private static boolean matchesKeyword(String normalizedKeyword, String... values) {
        for (String v : values) {
            if (v != null && normalize(v).contains(normalizedKeyword)) {
                return true;
            }
        }
        return false;
    }

    private static String normalize(String s) {
        String t = Normalizer.normalize(s.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return t.toLowerCase(Locale.ROOT);
    }
}
