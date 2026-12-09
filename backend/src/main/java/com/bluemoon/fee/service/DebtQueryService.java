package com.bluemoon.fee.service;

import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.NoHoProjection;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.stream.Collectors;

import com.bluemoon.fee.dto.DebtLineView;
import java.util.List;

/** Nguồn duy nhất tính công nợ. Nợ = tổng (ThanhTien - DaThanhToan) các dòng BAT_BUOC. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DebtQueryService {

    private final KhoanPhaiThuRepository khoanPhaiThuRepository;

    /** Map maHGD -> nợ, chỉ chứa hộ còn nợ. Hộ không có trong map = không nợ. */
    public Map<String, BigDecimal> noTheoHo(String maDTLoaiTru) {
        return khoanPhaiThuRepository.tongNoTheoHo(maDTLoaiTru).stream()
                .collect(Collectors.toMap(NoHoProjection::getMaHGD, NoHoProjection::getTongNo));
    }

    /** Map maHGD -> nợ của các kỳ TRƯỚC (nam, thang). Không bao giờ cộng nhầm kỳ tương lai. */
    public Map<String, BigDecimal> noTheoHoTruocKy(int nam, int thang) {
        return khoanPhaiThuRepository.tongNoTheoHoTruocKy(nam, thang).stream()
                .collect(Collectors.toMap(NoHoProjection::getMaHGD, NoHoProjection::getTongNo));
    }

    public BigDecimal noCuaHo(String maHGD) {
        return khoanPhaiThuRepository.tongNoCuaHo(maHGD);
    }

        /** Các dòng còn nợ của hộ, đã sắp theo thứ tự gạch nợ (kỳ cũ nhất trước). */
    public List<DebtLineView> dongConNo(String maHGD) {
        return khoanPhaiThuRepository.findDongConNo(maHGD).stream()
                .map(k -> new DebtLineView(
                        k.getMaKPT(),
                        k.getThongBaoThu().getMaTB(),
                        k.getThongBaoThu().getDotThu().getMaDT(),
                        k.getThongBaoThu().getDotThu().getKyThu(),
                        k.getLoaiKhoanThu().getTenLKT(),
                        k.getMoTa(),
                        k.getThanhTien(),
                        k.getDaThanhToan()))
                .toList();
    }
}