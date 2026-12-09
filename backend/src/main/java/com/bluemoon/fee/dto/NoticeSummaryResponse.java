package com.bluemoon.fee.dto;

import com.bluemoon.fee.repository.NoticeRow;
import java.math.BigDecimal;
import java.time.LocalDate;

public record NoticeSummaryResponse(String maTB, String maDT, String kyThu, String maHGD, String tenHo,
                                    String maCanHo, String soCanHo, LocalDate ngayLap, LocalDate hanNop,
                                    BigDecimal tienPhatSinhKyNay, BigDecimal noCuTonDong,
                                    BigDecimal tongSoTien, String trangThai) {
    public static NoticeSummaryResponse from(NoticeRow r) {
        return new NoticeSummaryResponse(r.getMaTB(), r.getMaDT(), r.getKyThu(), r.getMaHGD(), r.getTenHo(),
                r.getMaCanHo(), r.getSoCanHo(), r.getNgayLap(), r.getHanNop(),
                r.getTienPhatSinhKyNay(), r.getNoCuTonDong(), r.getTongSoTien(), r.getTrangThai());
    }
}