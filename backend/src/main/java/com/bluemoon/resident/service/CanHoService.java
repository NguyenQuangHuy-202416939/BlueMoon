package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.*;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class CanHoService {

    private static final Set<String> VALID_STATUSES = Set.of("DANG_O", "TRONG", "CHO_THUE", "NGUNG_SU_DUNG");

    private final CanHoRepository canHoRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;

    @Transactional(readOnly = true)
    public List<CanHoResponse> search(String keyword, Integer tang, String loaiCanHo, String trangThai) {
        return canHoRepository.searchCanHo(keyword, tang, loaiCanHo, trangThai).stream()
                .map(this::toCanHoResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CanHoDetailResponse getDetail(String maCanHo) {
        CanHo canHo = findCanHoOrThrow(maCanHo);
        Optional<HoGiaDinh> hgdOpt = hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai(maCanHo, "DANG_O");

        if (hgdOpt.isEmpty()) {
            return CanHoDetailResponse.from(canHo, null, null, List.of());
        }

        HoGiaDinh hgd = hgdOpt.get();
        List<NhanKhauResponse> thanhVien = nhanKhauHoGiaDinhRepository
                .findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(hgd.getMaHGD()).stream()
                .map(nkh -> NhanKhauResponse.from(
                        nkh.getNhanKhau(),
                        canHo.getMaCanHo(),
                        canHo.getSoCanHo(),
                        hgd.getMaHGD(),
                        nkh.getQuanHeVoiChuHo(),
                        nkh.getLaChuHo(),
                        nkh.getId().getNgayThamGia()
                ))
                .toList();

        return CanHoDetailResponse.from(canHo, hgd.getMaHGD(), hgd.getTenHo(), thanhVien);
    }

    @Transactional
    public CanHoResponse create(CanHoRequest request) {
        String maCanHo = request.maCanHo().trim().toUpperCase();
        String soCanHo = request.soCanHo().trim();

        if (canHoRepository.existsById(maCanHo)) {
            throw new BusinessException("Mã căn hộ " + maCanHo + " đã tồn tại");
        }
        if (canHoRepository.existsBySoCanHo(soCanHo)) {
            throw new BusinessException("Số căn hộ " + soCanHo + " đã tồn tại");
        }

        String trangThai = (request.trangThai() == null || request.trangThai().isBlank())
                ? "TRONG" : request.trangThai().trim().toUpperCase();
        validateStatus(trangThai);

        CanHo canHo = new CanHo();
        canHo.setMaCanHo(maCanHo);
        canHo.setSoCanHo(soCanHo);
        canHo.setTang(request.tang());
        canHo.setDienTich(request.dienTich());
        canHo.setLoaiCanHo(request.loaiCanHo().trim());
        canHo.setTrangThai(trangThai);

        CanHo saved = canHoRepository.save(canHo);
        return toCanHoResponse(saved);
    }

    @Transactional
    public CanHoResponse update(String maCanHo, CanHoRequest request) {
        CanHo canHo = findCanHoOrThrow(maCanHo);
        String soCanHoMoi = request.soCanHo().trim();

        if (!canHo.getSoCanHo().equalsIgnoreCase(soCanHoMoi) && canHoRepository.existsBySoCanHo(soCanHoMoi)) {
            throw new BusinessException("Số căn hộ " + soCanHoMoi + " đã được sử dụng cho căn khác");
        }

        canHo.setSoCanHo(soCanHoMoi);
        canHo.setTang(request.tang());
        canHo.setDienTich(request.dienTich());
        canHo.setLoaiCanHo(request.loaiCanHo().trim());

        if (request.trangThai() != null && !request.trangThai().isBlank()) {
            changeStatusInternal(canHo, request.trangThai().trim().toUpperCase());
        }

        return toCanHoResponse(canHoRepository.save(canHo));
    }

    @Transactional
    public CanHoResponse changeStatus(String maCanHo, String newStatus) {
        CanHo canHo = findCanHoOrThrow(maCanHo);
        changeStatusInternal(canHo, newStatus.trim().toUpperCase());
        return toCanHoResponse(canHoRepository.save(canHo));
    }

    private void changeStatusInternal(CanHo canHo, String trangThaiMoi) {
        validateStatus(trangThaiMoi);

        if ("NGUNG_SU_DUNG".equals(trangThaiMoi)) {
            // Quy tắc bắt buộc: Không cho ngừng sử dụng nếu căn hộ còn hộ đang ở hoặc còn nợ phí
            if (hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai(canHo.getMaCanHo(), "DANG_O").isPresent()) {
                throw new BusinessException("Căn hộ đang có hộ gia đình sinh sống, không thể chuyển sang Ngừng sử dụng");
            }
            long unpaidCount = canHoRepository.countUnpaidBillsByMaCanHo(canHo.getMaCanHo());
            if (unpaidCount > 0) {
                throw new BusinessException("Căn hộ đang còn " + unpaidCount + " thông báo phí chưa thanh toán đủ, không thể ngừng sử dụng");
            }
        }
        canHo.setTrangThai(trangThaiMoi);
    }

    private void validateStatus(String status) {
        if (!VALID_STATUSES.contains(status)) {
            throw new BusinessException("Trạng thái căn hộ không hợp lệ. Chỉ chấp nhận: " + VALID_STATUSES);
        }
    }

    public CanHo findCanHoOrThrow(String maCanHo) {
        return canHoRepository.findById(maCanHo)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ: " + maCanHo));
    }

    private CanHoResponse toCanHoResponse(CanHo c) {
        Optional<HoGiaDinh> hgdOpt = hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai(c.getMaCanHo(), "DANG_O");
        if (hgdOpt.isEmpty()) {
            return CanHoResponse.from(c, null, null, null, 0);
        }
        HoGiaDinh hgd = hgdOpt.get();
        List<NhanKhauHoGiaDinh> members = nhanKhauHoGiaDinhRepository.findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(hgd.getMaHGD());
        Optional<NhanKhauHoGiaDinh> chuHoOpt = members.stream().filter(m -> Boolean.TRUE.equals(m.getLaChuHo())).findFirst();

        String tenChuHo = chuHoOpt.map(m -> m.getNhanKhau().getHoTen()).orElse(hgd.getTenHo());
        String sdtChuHo = chuHoOpt.map(m -> m.getNhanKhau().getSoDienThoai()).orElse(null);
        return CanHoResponse.from(c, hgd.getMaHGD(), tenChuHo, sdtChuHo, members.size());
    }
}