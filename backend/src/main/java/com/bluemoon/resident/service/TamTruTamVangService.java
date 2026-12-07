package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TamTruTamVangService {

    private static final Set<String> VALID_TYPES = Set.of("TAM_TRU", "TAM_VANG");
    private static final Set<String> VALID_STATUSES = Set.of("HIEU_LUC", "HET_HAN", "DA_HUY");

    private final TamTruTamVangRepository tamTruTamVangRepository;
    private final NhanKhauRepository nhanKhauRepository;
    private final CuDanService cuDanService;

    @Transactional(readOnly = true)
    public List<TamTruTamVangResponse> search(String loaiKhaiBao, String trangThai, String keyword) {
        String typeFilter = (loaiKhaiBao != null && !loaiKhaiBao.isBlank()) ? loaiKhaiBao.trim().toUpperCase() : null;
        String statusFilter = (trangThai != null && !trangThai.isBlank()) ? trangThai.trim().toUpperCase() : null;

        return tamTruTamVangRepository.searchTamTruTamVang(typeFilter, statusFilter, keyword).stream()
                .map(TamTruTamVangResponse::from)
                .toList();
    }

    @Transactional
    public TamTruTamVangResponse create(TamTruTamVangRequest request) {
        String loai = request.loaiKhaiBao().trim().toUpperCase();
        if (!VALID_TYPES.contains(loai)) {
            throw new BusinessException("Loại khai báo chỉ chấp nhận TAM_TRU hoặc TAM_VANG");
        }
        if (request.ngayKetThuc().isBefore(request.ngayBatDau())) {
            throw new BusinessException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu");
        }

        NhanKhau nhanKhau;
        if (request.maCuDan() != null && !request.maCuDan().isBlank()) {
            nhanKhau = cuDanService.findNhanKhauOrThrow(request.maCuDan().trim());
        } else if ("TAM_TRU".equals(loai)) {
            // Người từ nơi khác đến tạm trú lần đầu -> tạo hồ sơ NhanKhau nếu chưa có
            if (request.hoTen() == null || request.hoTen().isBlank()
                    || request.ngaySinh() == null || request.gioiTinh() == null || request.gioiTinh().isBlank()) {
                throw new BusinessException("Khai báo tạm trú cho người mới cần nhập đủ: họ tên, ngày sinh, giới tính");
            }
            String soCCCD = normalizeBlankToNull(request.soCCCD());
            if (soCCCD != null && nhanKhauRepository.existsBySoCCCD(soCCCD)) {
                nhanKhau = nhanKhauRepository.findBySoCCCD(soCCCD).orElseThrow();
            } else {
                NhanKhau newNk = new NhanKhau();
                newNk.setMaCuDan(cuDanService.generateCode("CD"));
                newNk.setHoTen(request.hoTen().trim());
                newNk.setNgaySinh(request.ngaySinh());
                newNk.setGioiTinh(request.gioiTinh().trim());
                newNk.setSoCCCD(soCCCD);
                newNk.setSoDienThoai(normalizeBlankToNull(request.soDienThoai()));
                nhanKhau = nhanKhauRepository.save(newNk);
            }
        } else {
            throw new BusinessException("Khai báo tạm vắng bắt buộc chọn mã cư dân hiện hữu");
        }

        TamTruTamVang khaiBao = new TamTruTamVang();
        khaiBao.setNhanKhau(nhanKhau);
        khaiBao.setLoaiKhaiBao(loai);
        khaiBao.setNgayBatDau(request.ngayBatDau());
        khaiBao.setNgayKetThuc(request.ngayKetThuc());
        khaiBao.setDiaChiLienQuan(request.diaChiLienQuan().trim());
        khaiBao.setLyDo(request.lyDo().trim());
        khaiBao.setTrangThai(request.ngayKetThuc().isBefore(LocalDate.now()) ? "HET_HAN" : "HIEU_LUC");

        return TamTruTamVangResponse.from(tamTruTamVangRepository.save(khaiBao));
    }

    @Transactional
    public TamTruTamVangResponse updateStatus(Long maKhaiBao, String newStatus) {
        if (newStatus == null || newStatus.isBlank()) {
            throw new BusinessException("Trạng thái mới không được để trống");
        }
        String status = newStatus.trim().toUpperCase();
        if (!VALID_STATUSES.contains(status)) {
            throw new BusinessException("Trạng thái khai báo không hợp lệ. Chỉ chấp nhận: " + VALID_STATUSES);
        }

        TamTruTamVang khaiBao = tamTruTamVangRepository.findById(maKhaiBao)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu khai báo tạm trú/tạm vắng #" + maKhaiBao));

        khaiBao.setTrangThai(status);
        return TamTruTamVangResponse.from(tamTruTamVangRepository.save(khaiBao));
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}