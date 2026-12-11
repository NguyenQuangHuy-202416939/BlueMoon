package com.bluemoon.resident.service;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.*;
import com.bluemoon.resident.entity.*;
import com.bluemoon.resident.repository.*;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.bluemoon.common.util.ExcelExporter;
import java.util.ArrayList;
import java.util.Arrays;

@Service
@RequiredArgsConstructor
public class CuDanService {

    private final NhanKhauRepository nhanKhauRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;
    private final BienDongNhanKhauRepository bienDongRepository;
    private final ThanhVienBQTRepository thanhVienBQTRepository;
    private final CanHoService canHoService;
    private final CanHoRepository canHoRepository;
    private final PhuongTienRepository phuongTienRepository;

    @Transactional(readOnly = true)
    public List<NhanKhauResponse> search(String keyword, String maCanHo, Boolean dangCuTru) {
        return nhanKhauRepository.searchNhanKhau(keyword, maCanHo, dangCuTru).stream()
                .map(this::toNhanKhauResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public NhanKhauResponse getById(String maCuDan) {
        NhanKhau nk = findNhanKhauOrThrow(maCuDan);
        return toNhanKhauResponse(nk);
    }

        /** Xuất danh sách cư dân ra Excel, cùng bộ lọc với search(). Dùng khi cơ quan chức năng yêu cầu. */
    @Transactional(readOnly = true)
    public byte[] exportExcel(String keyword, String maCanHo, Boolean dangCuTru) {
        List<NhanKhauResponse> list = search(keyword, maCanHo, dangCuTru);

        List<String> headers = List.of("STT", "Mã cư dân", "Họ tên", "Ngày sinh", "Giới tính",
                "Số CCCD", "Số điện thoại", "Email", "Số căn hộ", "Quan hệ với chủ hộ",
                "Chủ hộ", "Ngày vào hộ");

        List<List<Object>> rows = new ArrayList<>();
        int stt = 1;
        for (NhanKhauResponse r : list) {
            boolean dangCuTruTaiCan = r.soCanHo() != null;
            rows.add(Arrays.asList(stt++, r.maCuDan(), r.hoTen(), r.ngaySinh(), r.gioiTinh(),
                    r.soCCCD(), r.soDienThoai(), r.email(), r.soCanHo(), r.quanHeVoiChuHo(),
                    dangCuTruTaiCan ? r.laChuHo() : null, r.ngayThamGia()));
        }
        return ExcelExporter.export("Cư dân", headers, rows);
    }

    @Transactional
    public NhanKhauResponse create(String tenDangNhapBQT, NhanKhauRequest request) {
        String soCCCD = normalizeBlankToNull(request.soCCCD());
        if (soCCCD != null && nhanKhauRepository.existsBySoCCCD(soCCCD)) {
            throw new BusinessException("Số CCCD " + soCCCD + " đã tồn tại trong hệ thống");
        }

        NhanKhau nk = new NhanKhau();
        nk.setMaCuDan(generateCode("CD"));
        nk.setHoTen(request.hoTen().trim());
        nk.setNgaySinh(request.ngaySinh());
        nk.setGioiTinh(request.gioiTinh().trim());
        nk.setSoCCCD(soCCCD);
        nk.setSoDienThoai(normalizeBlankToNull(request.soDienThoai()));
        nk.setEmail(normalizeBlankToNull(request.email()));

        NhanKhau saved = nhanKhauRepository.save(nk);

        // Nếu có chỉ định mã căn hộ ngay lúc thêm mới -> tự động xếp vào hộ & ghi biến động chuyển đến
        if (request.maCanHo() != null && !request.maCanHo().isBlank()) {
            LocalDate ngayVao = request.ngayThamGia() != null ? request.ngayThamGia() : LocalDate.now();
            String quanHe = (request.quanHeVoiChuHo() != null && !request.quanHeVoiChuHo().isBlank())
                    ? request.quanHeVoiChuHo().trim() : (Boolean.TRUE.equals(request.laChuHo()) ? "Chủ hộ" : "Thành viên");
            String lyDo = (request.lyDoChuyenDen() != null && !request.lyDoChuyenDen().isBlank())
                    ? request.lyDoChuyenDen().trim() : "Đăng ký nhân khẩu mới vào căn hộ";

            assignToApartmentInternal(tenDangNhapBQT, saved, request.maCanHo().trim(), quanHe,
                    Boolean.TRUE.equals(request.laChuHo()), ngayVao, request.diaChiTruoc(), lyDo);
        }

        return toNhanKhauResponse(saved);
    }

    @Transactional
    public NhanKhauResponse update(String maCuDan, NhanKhauRequest request) {
        NhanKhau nk = findNhanKhauOrThrow(maCuDan);

        String cccdMoi = normalizeBlankToNull(request.soCCCD());
        if (cccdMoi != null) {
            if (!cccdMoi.equals(nk.getSoCCCD()) && nhanKhauRepository.existsBySoCCCD(cccdMoi)) {
                throw new BusinessException("Số CCCD " + cccdMoi + " đã thuộc về cư dân khác");
            }
            nk.setSoCCCD(cccdMoi);
        } else {
            nk.setSoCCCD(null);
        }

        nk.setHoTen(request.hoTen().trim());
        nk.setNgaySinh(request.ngaySinh());
        nk.setGioiTinh(request.gioiTinh().trim());
        nk.setSoDienThoai(normalizeBlankToNull(request.soDienThoai()));
        nk.setEmail(normalizeBlankToNull(request.email()));

        return toNhanKhauResponse(nhanKhauRepository.save(nk));
    }

    /**
     * Ghi nhận biến động nhân khẩu: CHUYEN_DEN, CHUYEN_DI, DOI_CHU_HO
     * Lưu lịch sử đầy đủ vào bảng BienDongNhanKhau và NhanKhau_HoGiaDinh (không ghi đè)
     */
    @Transactional
    public BienDongResponse recordMovement(String tenDangNhapBQT, BienDongRequest request) {
        NhanKhau nk = findNhanKhauOrThrow(request.maCuDan().trim());
        ThanhVienBQT canBo = findCanBoOrThrow(tenDangNhapBQT);
        String loai = request.loaiBienDong().trim().toUpperCase();

        return switch (loai) {
            case "CHUYEN_DEN" -> {
                if (request.maCanHo() == null || request.maCanHo().isBlank()) {
                    throw new BusinessException("Cần chọn mã căn hộ khi ghi nhận Chuyển đến");
                }
                String quanHe = (request.quanHeVoiChuHo() != null && !request.quanHeVoiChuHo().isBlank())
                        ? request.quanHeVoiChuHo().trim() : "Thành viên";
                boolean laChuHo = "Chủ hộ".equalsIgnoreCase(quanHe);
                BienDongNhanKhau bd = assignToApartmentInternal(
                        tenDangNhapBQT, nk, request.maCanHo().trim(), quanHe, laChuHo,
                        request.ngayBienDong(), request.diaChiTruoc(), request.noiDung().trim());
                yield BienDongResponse.from(bd);
            }
            case "CHUYEN_DI" -> {
                NhanKhauHoGiaDinh activeLink = nhanKhauHoGiaDinhRepository
                        .findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(nk.getMaCuDan())
                        .orElseThrow(() -> new BusinessException("Cư dân hiện không thuộc căn hộ nào để ghi nhận chuyển đi"));

                if (Boolean.TRUE.equals(activeLink.getLaChuHo())) {
                    List<NhanKhauHoGiaDinh> otherMembers = nhanKhauHoGiaDinhRepository
                            .findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(activeLink.getHoGiaDinh().getMaHGD())
                            .stream()
                            .filter(m -> !m.getNhanKhau().getMaCuDan().equals(nk.getMaCuDan()))
                            .toList();
                    if (!otherMembers.isEmpty()) {
                        throw new BusinessException("Cư dân đang là Chủ hộ và trong nhà vẫn còn thành viên khác. Vui lòng Đổi chủ hộ trước khi chuyển đi");
                    }
                }

                // Đóng bản ghi cư trú hiện tại bằng NgayRoiHo (không xóa bản ghi)
                activeLink.setNgayRoiHo(request.ngayBienDong());
                nhanKhauHoGiaDinhRepository.save(activeLink);

                HoGiaDinh hgd = activeLink.getHoGiaDinh();
                CanHo canHo = hgd.getCanHo();
                List<NhanKhauHoGiaDinh> remaining = nhanKhauHoGiaDinhRepository
                        .findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(hgd.getMaHGD());
                if (remaining.isEmpty()) {
                    hgd.setNgayRoiDi(request.ngayBienDong());
                    hgd.setTrangThai("DA_CHUYEN_DI");
                    hoGiaDinhRepository.save(hgd);

                    canHo.setTrangThai("TRONG");
                    canHoRepository.save(canHo);

                    // Tự động ngừng gửi các phương tiện đang gửi của hộ khi toàn bộ hộ chuyển đi
                    List<PhuongTien> activeVehicles = phuongTienRepository
                            .findByMaHGDAndTrangThai(hgd.getMaHGD(), "DANG_GUI");
                    if (activeVehicles != null && !activeVehicles.isEmpty()) {
                        for (PhuongTien pt : activeVehicles) {
                            LocalDate endDate = request.ngayBienDong();
                            if (pt.getNgayBatDauGui() != null && endDate.isBefore(pt.getNgayBatDauGui())) {
                                endDate = pt.getNgayBatDauGui();
                            }
                            pt.setNgayKetThucGui(endDate);
                            pt.setTrangThai("NGUNG_GUI");
                        }
                        phuongTienRepository.saveAll(activeVehicles);
                    }
                }

                BienDongNhanKhau bd = new BienDongNhanKhau();
                bd.setNhanKhau(nk);
                bd.setNguoiGhiNhan(canBo);
                bd.setLoaiBienDong("CHUYEN_DI");
                bd.setNgayBienDong(request.ngayBienDong());
                bd.setDiaChiTruoc("Phòng " + canHo.getSoCanHo() + " BlueMoon");
                bd.setDiaChiSau(request.diaChiSau());
                bd.setNoiDung(request.noiDung().trim());

                yield BienDongResponse.from(bienDongRepository.save(bd));
            }
            case "DOI_CHU_HO" -> {
                NhanKhauHoGiaDinh targetLink = nhanKhauHoGiaDinhRepository
                        .findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(nk.getMaCuDan())
                        .orElseThrow(() -> new BusinessException("Cư dân phải đang cư trú trong căn hộ mới có thể đổi thành Chủ hộ"));

                HoGiaDinh hgd = targetLink.getHoGiaDinh();
                Optional<NhanKhauHoGiaDinh> oldChuHoOpt = nhanKhauHoGiaDinhRepository
                        .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(hgd.getMaHGD());

                String tenChuCu = "Chưa có";
                if (oldChuHoOpt.isPresent()) {
                    NhanKhauHoGiaDinh oldChuHo = oldChuHoOpt.get();
                    if (oldChuHo.getNhanKhau().getMaCuDan().equals(nk.getMaCuDan())) {
                        throw new BusinessException("Cư dân này hiện đã là Chủ hộ của căn hộ");
                    }
                    tenChuCu = oldChuHo.getNhanKhau().getHoTen();
                    oldChuHo.setLaChuHo(false);
                    oldChuHo.setQuanHeVoiChuHo("Thành viên");
                    nhanKhauHoGiaDinhRepository.save(oldChuHo);
                }

                targetLink.setLaChuHo(true);
                targetLink.setQuanHeVoiChuHo("Chủ hộ");
                nhanKhauHoGiaDinhRepository.save(targetLink);

                hgd.setTenHo("Hộ ông/bà " + nk.getHoTen());
                hoGiaDinhRepository.save(hgd);

                BienDongNhanKhau bd = new BienDongNhanKhau();
                bd.setNhanKhau(nk);
                bd.setNguoiGhiNhan(canBo);
                bd.setLoaiBienDong("DOI_CHU_HO");
                bd.setNgayBienDong(request.ngayBienDong());
                bd.setDiaChiTruoc("Phòng " + hgd.getCanHo().getSoCanHo() + " (Chủ cũ: " + tenChuCu + ")");
                bd.setDiaChiSau("Phòng " + hgd.getCanHo().getSoCanHo() + " (Chủ mới: " + nk.getHoTen() + ")");
                bd.setNoiDung(request.noiDung().trim());

                yield BienDongResponse.from(bienDongRepository.save(bd));
            }
            default -> throw new BusinessException("Loại biến động không hợp lệ. Chỉ chấp nhận: CHUYEN_DEN, CHUYEN_DI, DOI_CHU_HO");
        };
    }

    @Transactional(readOnly = true)
    public List<BienDongResponse> getMovements(String maCuDan) {
        List<BienDongNhanKhau> list = (maCuDan != null && !maCuDan.isBlank())
                ? bienDongRepository.findByNhanKhau_MaCuDanOrderByNgayBienDongDescMaBienDongDesc(maCuDan.trim())
                : bienDongRepository.findAllByOrderByNgayBienDongDescMaBienDongDesc();
        return list.stream().map(BienDongResponse::from).toList();
    }

    private BienDongNhanKhau assignToApartmentInternal(String tenDangNhapBQT, NhanKhau nk, String maCanHo,
                                                       String quanHe, boolean laChuHo, LocalDate ngayVao,
                                                       String diaChiTruoc, String noiDung) {
        Optional<NhanKhauHoGiaDinh> dangO = nhanKhauHoGiaDinhRepository
                .findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(nk.getMaCuDan());
        if (dangO.isPresent()) {
            String soCanDangO = dangO.get().getHoGiaDinh().getCanHo().getSoCanHo();
            throw new BusinessException("Cư dân đang cư trú tại căn " + soCanDangO
                    + ". Vui lòng ghi nhận Chuyển đi trước");
        }

        CanHo canHo = canHoService.findCanHoOrThrow(maCanHo);
        if ("NGUNG_SU_DUNG".equals(canHo.getTrangThai())) {
            throw new BusinessException("Căn hộ " + maCanHo + " đã ngừng sử dụng, không thể thêm cư dân");
        }

        ThanhVienBQT canBo = findCanBoOrThrow(tenDangNhapBQT);

        // Tìm hộ gia đình đang ở tại căn hộ; nếu căn trống thì tự lập Hộ gia đình mới
        HoGiaDinh hgd = hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai(maCanHo, "DANG_O")
                .orElseGet(() -> {
                    HoGiaDinh newHgd = new HoGiaDinh();
                    newHgd.setMaHGD(generateCode("HGD"));
                    newHgd.setCanHo(canHo);
                    newHgd.setTenHo("Hộ ông/bà " + nk.getHoTen());
                    newHgd.setNgayLapHo(ngayVao);
                    newHgd.setTrangThai("DANG_O");
                    return hoGiaDinhRepository.save(newHgd);
                });

        Optional<NhanKhauHoGiaDinh> existingChuHo = nhanKhauHoGiaDinhRepository
                .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(hgd.getMaHGD());
        if (laChuHo && existingChuHo.isPresent()) {
            throw new BusinessException("Hộ đã có chủ hộ. Hãy chuyển đến với vai trò thành viên, sau đó ghi biến động Đổi chủ hộ");
        }

        boolean isFirstMember = existingChuHo.isEmpty()
                && nhanKhauHoGiaDinhRepository.findByHoGiaDinh_MaHGDAndNgayRoiHoIsNull(hgd.getMaHGD()).isEmpty();
        boolean finalLaChuHo = laChuHo || isFirstMember;

        if (finalLaChuHo && !isFirstMember) {
            hgd.setTenHo("Hộ ông/bà " + nk.getHoTen());
            hoGiaDinhRepository.save(hgd);
        }

        NhanKhauHoGiaDinhId linkId = new NhanKhauHoGiaDinhId(hgd.getMaHGD(), nk.getMaCuDan(), ngayVao);
        NhanKhauHoGiaDinh link = new NhanKhauHoGiaDinh();
        link.setId(linkId);
        link.setHoGiaDinh(hgd);
        link.setNhanKhau(nk);
        link.setQuanHeVoiChuHo(finalLaChuHo ? "Chủ hộ" : quanHe);
        link.setLaChuHo(finalLaChuHo);
        nhanKhauHoGiaDinhRepository.save(link);

        if ("TRONG".equals(canHo.getTrangThai())) {
            canHo.setTrangThai("DANG_O");
            canHoRepository.save(canHo);
        }

        BienDongNhanKhau bd = new BienDongNhanKhau();
        bd.setNhanKhau(nk);
        bd.setNguoiGhiNhan(canBo);
        bd.setLoaiBienDong("CHUYEN_DEN");
        bd.setNgayBienDong(ngayVao);
        bd.setDiaChiTruoc(diaChiTruoc);
        bd.setDiaChiSau("Phòng " + canHo.getSoCanHo() + " BlueMoon");
        bd.setNoiDung(noiDung);
        return bienDongRepository.save(bd);
    }

    private NhanKhauResponse toNhanKhauResponse(NhanKhau nk) {
        Optional<NhanKhauHoGiaDinh> activeOpt = nhanKhauHoGiaDinhRepository
                .findFirstByNhanKhau_MaCuDanAndNgayRoiHoIsNull(nk.getMaCuDan());
        if (activeOpt.isEmpty()) {
            return NhanKhauResponse.from(nk, null, null, null, null, false, null);
        }
        NhanKhauHoGiaDinh link = activeOpt.get();
        HoGiaDinh hgd = link.getHoGiaDinh();
        CanHo c = hgd.getCanHo();
        return NhanKhauResponse.from(nk, c.getMaCanHo(), c.getSoCanHo(), hgd.getMaHGD(),
                link.getQuanHeVoiChuHo(), link.getLaChuHo(), link.getId().getNgayThamGia());
    }

    public NhanKhau findNhanKhauOrThrow(String maCuDan) {
        return nhanKhauRepository.findById(maCuDan)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy cư dân: " + maCuDan));
    }

    private ThanhVienBQT findCanBoOrThrow(String tenDangNhap) {
        return thanhVienBQTRepository.findByTenDangNhap(tenDangNhap)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản cán bộ: " + tenDangNhap));
    }

    public String generateCode(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}