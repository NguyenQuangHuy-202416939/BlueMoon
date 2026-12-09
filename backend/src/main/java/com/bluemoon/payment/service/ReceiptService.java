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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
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

        // Các dòng phí đã gạch, sắp theo kỳ cũ trước
        List<ChiTietThanhToan> chiTiet = chiTietThanhToanRepository.findById_MaTT(maTT);
        Map<Long, KhoanPhaiThu> kptTheoId = khoanPhaiThuRepository
                .findAllById(chiTiet.stream().map(c -> c.getId().getMaKPT()).toList())
                .stream().collect(Collectors.toMap(KhoanPhaiThu::getMaKPT, Function.identity()));

        List<ReceiptData.Line> cacDong = chiTiet.stream()
                .sorted(Comparator
                        .comparing((ChiTietThanhToan c) -> kptTheoId.get(c.getId().getMaKPT())
                                .getThongBaoThu().getDotThu().getNam(), NULLS_LAST)
                        .thenComparing(c -> kptTheoId.get(c.getId().getMaKPT())
                                .getThongBaoThu().getDotThu().getThang(), NULLS_LAST)
                        .thenComparing(c -> c.getId().getMaKPT()))
                .map(c -> {
                    KhoanPhaiThu k = kptTheoId.get(c.getId().getMaKPT());
                    return new ReceiptData.Line(k.getThongBaoThu().getDotThu().getKyThu(),
                            k.getLoaiKhoanThu().getTenLKT(), c.getSoTienTra());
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
}