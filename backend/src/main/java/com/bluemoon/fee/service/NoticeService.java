package com.bluemoon.fee.service;

import com.bluemoon.common.dto.PageResponse;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.*;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.NoticeRow;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoticeService {

    private static final int MAX_SIZE = 100;

    private final ThongBaoThuRepository thongBaoThuRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;

    public PageResponse<NoticeSummaryResponse> search(String maDT, String trangThai, String keyword,
                                                      int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_SIZE);
        var result = thongBaoThuRepository.searchNotices(
                blankToNull(maDT), blankToNull(trangThai), blankToNull(keyword),
                PageRequest.of(safePage, safeSize));
        return PageResponse.from(result.map(NoticeSummaryResponse::from));
    }

    public NoticeDetailResponse getDetail(String maTB) {
        NoticeRow row = thongBaoThuRepository.findRowByMaTB(maTB)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy thông báo: " + maTB));

        List<NoticeLineResponse> lines = new ArrayList<>();
        BigDecimal daNopKyNay = BigDecimal.ZERO;
        BigDecimal conNoKyNay = BigDecimal.ZERO;
        List<KhoanPhaiThu> items = new ArrayList<>(
                khoanPhaiThuRepository.findByThongBaoThu_MaTBOrderByMaKPTAsc(maTB));
        items.sort(Comparator
                .comparing((KhoanPhaiThu k) -> k.getLoaiKhoanThu() != null ? k.getLoaiKhoanThu().getThuTuGachNo() : null,
                        Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(KhoanPhaiThu::getMaKPT, Comparator.nullsLast(Comparator.naturalOrder())));

        for (KhoanPhaiThu k : items) {
            BigDecimal thanhTien = k.getThanhTien() != null ? k.getThanhTien() : BigDecimal.ZERO;
            BigDecimal daThanhToan = k.getDaThanhToan() != null ? k.getDaThanhToan() : BigDecimal.ZERO;
            daNopKyNay = daNopKyNay.add(daThanhToan);
            BigDecimal conNo = thanhTien.subtract(daThanhToan);
            if (conNo.signum() > 0) {
                conNoKyNay = conNoKyNay.add(conNo);
            }
            String donVi = k.getLoaiKhoanThu() != null ? donViTheoCachTinh(k.getLoaiKhoanThu().getCachTinh()) : null;
            lines.add(new NoticeLineResponse("PHI", k.getMoTa(), k.getSoLuong(), donVi, k.getDonGia(),
                    thanhTien, daThanhToan));
        }
        BigDecimal tongNoHienTai = row.getMaHGD() != null
                ? khoanPhaiThuRepository.tongNoCuaHo(row.getMaHGD())
                : BigDecimal.ZERO;
        if (tongNoHienTai == null) {
            tongNoHienTai = BigDecimal.ZERO;
        }

        List<NoticePaymentItemResponse> lichSuThu = new ArrayList<>();
        List<KhoanPhaiThuRepository.NoticePaymentRow> kyNayPayments = khoanPhaiThuRepository.findPaymentsByMaTB(maTB);
        if (kyNayPayments != null) {
            for (var p : kyNayPayments) {
                BigDecimal amount = p.getSoTienGach() != null ? p.getSoTienGach() : BigDecimal.ZERO;
                if (amount.signum() > 0) {
                    lichSuThu.add(new NoticePaymentItemResponse(
                            p.getMaTT(), p.getNgayNop(), p.getHinhThucTT(), amount,
                            p.getKyThu(), "KY_NAY", p.getGhiChu()));
                }
            }
        }

        BigDecimal daTraNoCuSauLap = BigDecimal.ZERO;
        BigDecimal noCuConLaiHienTai = BigDecimal.ZERO;
        boolean hasPriorLookup = row.getMaHGD() != null && row.getNam() != null && row.getThang() != null;
        boolean hasPriorDebtOnNotice = row.getNoCuTonDong() != null && row.getNoCuTonDong().signum() > 0;
        if (hasPriorLookup) {
            BigDecimal priorRemain = khoanPhaiThuRepository.tongNoTruocKyCuaHo(
                    row.getMaHGD(), row.getNam(), row.getThang());
            noCuConLaiHienTai = priorRemain != null ? priorRemain : BigDecimal.ZERO;

            if (hasPriorDebtOnNotice && row.getNgayLap() != null) {
                List<KhoanPhaiThuRepository.NoticePaymentRow> priorAfter =
                        khoanPhaiThuRepository.findPriorDebtPaymentsAfter(
                                row.getMaHGD(), row.getNam(), row.getThang(), row.getNgayLap().atStartOfDay());
                if (priorAfter != null) {
                    for (var p : priorAfter) {
                        BigDecimal amount = p.getSoTienGach() != null ? p.getSoTienGach() : BigDecimal.ZERO;
                        if (amount.signum() > 0) {
                            daTraNoCuSauLap = daTraNoCuSauLap.add(amount);
                            lichSuThu.add(new NoticePaymentItemResponse(
                                    p.getMaTT(), p.getNgayNop(), p.getHinhThucTT(), amount,
                                    p.getKyThu(), "NO_KY_TRUOC", p.getGhiChu()));
                        }
                    }
                }
            }
        }

        if (hasPriorDebtOnNotice) {
            BigDecimal daTraNoCuChoTB = null;
            if (hasPriorLookup) {
                BigDecimal noCuConLaiChoTB = noCuConLaiHienTai.min(row.getNoCuTonDong()).max(BigDecimal.ZERO);
                daTraNoCuChoTB = row.getNoCuTonDong().subtract(noCuConLaiChoTB);
            }
            lines.add(new NoticeLineResponse("NO_KY_TRUOC", "Nợ kỳ trước (tại thời điểm lập thông báo)",
                    null, null, null, row.getNoCuTonDong(), daTraNoCuChoTB));
        }

        lichSuThu.sort(Comparator
                .comparing(NoticePaymentItemResponse::ngayNop, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(NoticePaymentItemResponse::maTT, Comparator.nullsLast(Comparator.naturalOrder())));

        return new NoticeDetailResponse(
                NoticeSummaryResponse.from(row), lines, daNopKyNay, conNoKyNay,
                tongNoHienTai, daTraNoCuSauLap, noCuConLaiHienTai, lichSuThu);
    }

    private static String donViTheoCachTinh(String cachTinh) {
        if (cachTinh == null) return null;
        return switch (cachTinh) {
            case "THEO_DIEN_TICH" -> "m²";
            case "THEO_PHUONG_TIEN" -> "chiếc";
            case "THU_HO" -> "kỳ";
            case "THEO_CHI_SO", "CHI_SO_DONG_HO" -> "chỉ số";
            case "CO_DINH" -> "hộ";
            default -> null;
        };
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}