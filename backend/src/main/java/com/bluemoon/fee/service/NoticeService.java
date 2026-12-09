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

import java.util.ArrayList;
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
        for (KhoanPhaiThu k : khoanPhaiThuRepository.findByThongBaoThu_MaTBOrderByMaKPTAsc(maTB)) {
            lines.add(new NoticeLineResponse("PHI", k.getMoTa(), k.getSoLuong(), k.getDonGia(),
                    k.getThanhTien(), k.getDaThanhToan()));
        }
        if (row.getNoCuTonDong() != null && row.getNoCuTonDong().signum() > 0) {
            lines.add(new NoticeLineResponse("NO_KY_TRUOC", "Nợ kỳ trước", null, null,
                    row.getNoCuTonDong(), null));
        }
        return new NoticeDetailResponse(NoticeSummaryResponse.from(row), lines);
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}