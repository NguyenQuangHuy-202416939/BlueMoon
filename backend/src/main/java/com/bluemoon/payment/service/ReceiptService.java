package com.bluemoon.payment.service;

import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.payment.dto.ReceiptData;
import com.bluemoon.payment.entity.ChiTietThanhToan;
import com.bluemoon.payment.entity.DongGop;
import com.bluemoon.payment.entity.ThanhToan;
import com.bluemoon.payment.receipt.ReceiptPdfGenerator;
import com.bluemoon.payment.repository.ChiTietThanhToanRepository;
import com.bluemoon.payment.repository.DongGopRepository;
import com.bluemoon.payment.repository.ThanhToanRepository;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/** #15: dựng dữ liệu và xuất phiếu thu PDF. Chỉ đọc. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReceiptService {

    private static final Comparator<Integer> NULLS_LAST = Comparator.nullsLast(Comparator.naturalOrder());

    private final ThanhToanRepository thanhToanRepository;
    private final ChiTietThanhToanRepository chiTietThanhToanRepository;
    private final DongGopRepository dongGopRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;
    private final DotThuRepository dotThuRepository;
    private final ThanhVienBQTRepository thanhVienBQTRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final PhuongTienRepository phuongTienRepository;

    public byte[] generatePdf(String maTT) {
        return ReceiptPdfGenerator.generate(getReceiptData(maTT));
    }

    public ReceiptData getReceiptData(String maTT) {
        ThanhToan tt = thanhToanRepository.findById(maTT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu thu " + maTT));
        HoInfoResponse ho = hoGiaDinhQueryService.findHoByMaHGD(tt.getMaHGD());

        String tenNguoiThu = thanhVienBQTRepository.findById(tt.getMaNguoiXacNhan())
                .map(ThanhVienBQT::getHoTen)
                .orElse(tt.getMaNguoiXacNhan());

        // Các dòng phí đã gạch, sắp theo kỳ cũ trước, cùng kỳ theo ThuTuGachNo (#26, #27)
        List<ChiTietThanhToan> chiTiet = chiTietThanhToanRepository.findById_MaTT(maTT);
        Map<Long, KhoanPhaiThu> kptTheoId = khoanPhaiThuRepository
                .findAllById(chiTiet.stream().map(c -> c.getId().getMaKPT()).toList())
                .stream().collect(Collectors.toMap(KhoanPhaiThu::getMaKPT, Function.identity()));

        List<String> maPTs = kptTheoId.values().stream()
                .map(KhoanPhaiThu::getMaPhuongTien)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<String, String> bienSoTheoMaPT = maPTs.isEmpty()
                ? Map.of()
                : phuongTienRepository.findAllById(maPTs).stream()
                        .collect(Collectors.toMap(PhuongTien::getMaPhuongTien, PhuongTien::getBienSoXe));

        List<ReceiptData.Line> cacDong = chiTiet.stream()
                .sorted(Comparator
                        .comparing((ChiTietThanhToan c) -> kptTheoId.get(c.getId().getMaKPT())
                                .getThongBaoThu().getDotThu().getNam(), NULLS_LAST)
                        .thenComparing(c -> kptTheoId.get(c.getId().getMaKPT())
                                .getThongBaoThu().getDotThu().getThang(), NULLS_LAST)
                        .thenComparing(c -> kptTheoId.get(c.getId().getMaKPT())
                                .getLoaiKhoanThu().getThuTuGachNo(), NULLS_LAST)
                        .thenComparing(c -> c.getId().getMaKPT()))
                .map(c -> {
                    KhoanPhaiThu k = kptTheoId.get(c.getId().getMaKPT());
                    String cachTinh = k.getLoaiKhoanThu().getCachTinh();
                    boolean laThuHo = "THU_HO".equals(cachTinh) || "THEO_CHI_SO".equals(cachTinh);
                    String bienSo = k.getMaPhuongTien() != null
                            ? bienSoTheoMaPT.get(k.getMaPhuongTien())
                            : null;
                    String chiTietDong = resolveLineDetail(k, bienSo, laThuHo);
                    return new ReceiptData.Line(
                            k.getThongBaoThu().getDotThu().getKyThu(),
                            k.getLoaiKhoanThu().getTenLKT(),
                            bienSo,
                            chiTietDong,
                            laThuHo,
                            c.getSoTienTra());
                })
                .toList();

        // Các khoản đóng góp tự nguyện
        List<DongGop> gops = dongGopRepository.findByMaTT(maTT);
        Map<String, DotThu> dotTheoMa = dotThuRepository
                .findAllById(gops.stream().map(DongGop::getMaDT).distinct().toList())
                .stream().collect(Collectors.toMap(DotThu::getMaDT, Function.identity()));
        List<ReceiptData.Gop> dongGop = gops.stream()
                .map(g -> new ReceiptData.Gop(
                        dotTheoMa.containsKey(g.getMaDT()) ? dotTheoMa.get(g.getMaDT()).getTenDotThu() : g.getMaDT(),
                        g.getSoTien()))
                .toList();

        BigDecimal tongPhi = cacDong.stream().map(ReceiptData.Line::soTien).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tongGop = dongGop.stream().map(ReceiptData.Gop::soTien).reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ReceiptData(tt.getMaTT(), tt.getNgayNop(), tt.getHinhThucTT(), tt.getGhiChu(), tenNguoiThu,
                ho.maHGD(), ho.tenHo(), ho.soCanHo(), ho.tenChuHo(), ho.soDienThoaiChuHo(),
                cacDong, dongGop, tongPhi, tongGop, tt.getSoTien(), tt.getNoConLaiSauThu());
    }

    /** Trích chi tiết ngắn gọn cho dòng thu hộ hoặc dòng truy thu phí gửi xe để in trên phiếu thu A5. */
    private static String resolveLineDetail(KhoanPhaiThu k, String bienSo, boolean laThuHo) {
        String moTa = k.getMoTa();
        if (bienSo != null && !bienSo.isBlank()) {
            if (moTa != null && moTa.trim().toLowerCase().startsWith("truy thu")) {
                String trimmed = moTa.trim();
                int idx = trimmed.toLowerCase().lastIndexOf("tháng ");
                if (idx >= 0) {
                    return "Truy thu " + trimmed.substring(idx + "tháng ".length()).trim();
                }
                return "Truy thu kỳ trước";
            }
            return null; // Biển số đã được hiển thị riêng
        }
        if (moTa == null || moTa.isBlank()) {
            return null;
        }
        if (laThuHo) {
            int open = moTa.indexOf('(');
            int close = moTa.lastIndexOf(')');
            if (open >= 0 && close > open + 1) {
                return moTa.substring(open + 1, close).trim();
            }
            String trimmed = moTa.trim();
            String tenLKT = k.getLoaiKhoanThu() != null && k.getLoaiKhoanThu().getTenLKT() != null
                    ? k.getLoaiKhoanThu().getTenLKT().trim()
                    : "";
            if (!tenLKT.isEmpty() && trimmed.toLowerCase().startsWith(tenLKT.toLowerCase())) {
                return null; // Mô tả mặc định dạng "<TenLKT> tháng MM/YYYY", tránh lặp lại tên khoản thu
            }
            return trimmed;
        }
        return null;
    }
}