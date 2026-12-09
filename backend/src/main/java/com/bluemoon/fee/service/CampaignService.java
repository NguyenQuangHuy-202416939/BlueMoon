package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.fee.dto.CreateCampaignRequest;
import com.bluemoon.fee.dto.DotThuResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CampaignService {

    private static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final DotThuRepository dotThuRepository;
    private final LoaiKhoanThuRepository loaiKhoanThuRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public DotThuResponse create(CreateCampaignRequest req) {
        if (req.hanNop().isBefore(req.ngayBatDau())) {
            throw new BusinessException("Hạn đóng góp phải sau hoặc bằng ngày bắt đầu");
        }
        LoaiKhoanThu quy = loaiKhoanThuRepository.findById(req.maLKT().trim())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy quỹ: " + req.maLKT()));
        if (!"TU_NGUYEN".equals(quy.getLoaiThu())) {
            throw new BusinessException("Chỉ khoản tự nguyện mới tạo được đợt đóng góp");
        }
        if (!"HOAT_DONG".equals(quy.getTrangThai())) {
            throw new BusinessException("Quỹ này đã ngừng sử dụng");
        }

        DotThu d = new DotThu();
        d.setMaDT("DG" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        d.setTenDotThu(req.tenDotThu().trim());
        d.setLoaiDot("DONG_GOP");
        d.setKyThu("Đợt " + req.ngayBatDau().format(DMY));   // nhãn hiển thị, đợt quỹ không gắn tháng
        d.setMaLKT(quy.getMaLKT());
        d.setNgayBatDau(req.ngayBatDau());
        d.setHanNop(req.hanNop());
        d.setTrangThai(req.ngayBatDau().isAfter(LocalDate.now()) ? "CHUA_MO" : "DANG_MO");
        d.setMaNguoiTao(currentUserService.getMaTV());
        return DotThuResponse.from(dotThuRepository.save(d));
    }

    @Transactional(readOnly = true)
    public List<DotThuResponse> list() {
        return dotThuRepository.findByLoaiDotOrderByNgayBatDauDesc("DONG_GOP").stream()
                .map(DotThuResponse::from).toList();
    }
}