package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.fee.dto.LoaiKhoanThuResponse;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

import com.bluemoon.fee.dto.CreateFeeTypeRequest;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeeTypeService {

    private final LoaiKhoanThuRepository loaiKhoanThuRepository;

    @Transactional(readOnly = true)
    public List<LoaiKhoanThuResponse> findAll() {
        return loaiKhoanThuRepository.findAllByOrderByMaLKTAsc().stream()
                .map(LoaiKhoanThuResponse::from).toList();
    }

    @Transactional
    public LoaiKhoanThuResponse updatePrice(String maLKT, BigDecimal donGiaMoi) {
        LoaiKhoanThu loai = loaiKhoanThuRepository.findById(maLKT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy loại khoản thu: " + maLKT));
        if (!"BAT_BUOC".equals(loai.getLoaiThu())) {
            throw new BusinessException("Khoản tự nguyện không có đơn giá cố định");
        }
        loai.setDonGia(donGiaMoi);   // thông báo cũ không đổi vì đã chụp đơn giá vào KhoanPhaiThu
        return LoaiKhoanThuResponse.from(loaiKhoanThuRepository.save(loai));
    }

        @Transactional
    public LoaiKhoanThuResponse createVoluntary(CreateFeeTypeRequest request) {
        String ten = request.tenLKT().trim();
        if (loaiKhoanThuRepository.existsByTenLKTIgnoreCase(ten)) {
            throw new BusinessException("Đã có khoản thu tên \"" + ten + "\"");
        }
        String moTa = (request.moTa() == null || request.moTa().isBlank()) ? null : request.moTa().trim();

        LoaiKhoanThu loai = new LoaiKhoanThu();
        loai.setMaLKT("LKT_" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase());
        loai.setTenLKT(ten);
        loai.setLoaiThu("TU_NGUYEN");
        loai.setCachTinh("TU_NGUYEN");
        loai.setDonGia(BigDecimal.ZERO);
        loai.setChuKyThu("THEO_DOT");
        loai.setMoTa(moTa);
        loai.setTrangThai("HOAT_DONG");
        return LoaiKhoanThuResponse.from(loaiKhoanThuRepository.save(loai));
    }
}