package com.bluemoon.resident.service;

import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.HoGiaDinh;
import com.bluemoon.resident.entity.NhanKhauHoGiaDinh;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauHoGiaDinhRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.bluemoon.resident.dto.HoInfoResponse;
import java.util.Locale;
import java.text.Normalizer;

/**
 * Điểm vào chính thức cho module Thu phí lấy danh sách hộ cần lập thông báo phí và tra cứu hộ đang ở.
 * <p>
 * Chỉ lấy các hộ có {@code HoGiaDinh.trangThai = 'DANG_O'} (không lọc theo trạng thái căn hộ);
 * {@code dienTich} có kiểu {@link java.math.BigDecimal}, đơn vị m².
 * Ví dụ đối chiếu nghiệp vụ: căn 100 m², phí dịch vụ 2.500 đ/m², phí quản lý 7.000 đ/m²
 * thì tiền phải đóng = 100 x 2.500 + 100 x 7.000 = 950.000 đ (việc tính phí nằm ở module Thu phí).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HoGiaDinhQueryService {

    private final HoGiaDinhRepository hoGiaDinhRepository;
    private final NhanKhauHoGiaDinhRepository nhanKhauHoGiaDinhRepository;

    /**
     * Trả về toàn bộ các hộ đang ở kèm diện tích căn hộ và thông tin chủ hộ hiện tại (nếu có).
     * Hộ chưa có chủ hộ vẫn được giữ trong danh sách với {@code tenChuHo = null}, {@code soDienThoaiChuHo = null}.
     */
    public List<HoDangOResponse> findAllHoDangO() {
        List<HoGiaDinh> hoGiaDinhs = hoGiaDinhRepository.findAllDangOWithCanHo();
        if (hoGiaDinhs.isEmpty()) {
            return List.of();
        }

        // Gom chủ hộ của toàn bộ danh sách hộ trong 1 query để tránh N+1
        List<String> maHGDs = hoGiaDinhs.stream()
                .map(HoGiaDinh::getMaHGD)
                .toList();
        Map<String, NhanKhauHoGiaDinh> chuHoByMaHGD = nhanKhauHoGiaDinhRepository
                .findChuHoByMaHGDs(maHGDs)
                .stream()
                .collect(Collectors.toMap(
                        n -> n.getHoGiaDinh().getMaHGD(),
                        Function.identity(),
                        (first, second) -> first
                ));

        return hoGiaDinhs.stream()
                .map(hgd -> toHoDangOResponse(hgd, chuHoByMaHGD.get(hgd.getMaHGD())))
                .toList();
    }

    /**
     * Tra cứu hộ đang ở theo mã căn hộ.
     */
    public HoDangOResponse findHoDangOByMaCanHo(String maCanHo) {
        HoGiaDinh hgd = hoGiaDinhRepository.findFirstByCanHo_MaCanHoAndTrangThai(maCanHo, "DANG_O")
                .orElseThrow(() -> new NotFoundException("Căn hộ " + maCanHo + " hiện không có hộ đang ở"));

        NhanKhauHoGiaDinh chuHo = nhanKhauHoGiaDinhRepository
                .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(hgd.getMaHGD())
                .orElse(null);

        return toHoDangOResponse(hgd, chuHo);
    }

    private HoDangOResponse toHoDangOResponse(HoGiaDinh hgd, NhanKhauHoGiaDinh chuHo) {
        CanHo canHo = hgd.getCanHo();
        String tenChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                ? chuHo.getNhanKhau().getHoTen()
                : null;
        String soDienThoaiChuHo = (chuHo != null && chuHo.getNhanKhau() != null)
                ? chuHo.getNhanKhau().getSoDienThoai()
                : null;

        return new HoDangOResponse(
                hgd.getMaHGD(),
                hgd.getTenHo(),
                canHo.getMaCanHo(),
                canHo.getSoCanHo(),
                canHo.getTang(),
                canHo.getDienTich(),
                tenChuHo,
                soDienThoaiChuHo
        );
    }

        /**
     * Tìm hộ đang ở theo mã căn, số căn, tên hộ, tên chủ hộ, SĐT chủ hộ (chứa chuỗi, không phân biệt hoa thường).
     * keyword rỗng thì trả toàn bộ.
     */
    public List<HoDangOResponse> searchHoDangO(String keyword) {
        List<HoDangOResponse> all = findAllHoDangO();
        if (keyword == null || keyword.isBlank()) {
            return all;
        }
        String kw = normalize(keyword);
        return all.stream()
                .filter(h -> contains(h.maCanHo(), kw) || contains(h.soCanHo(), kw)
                        || contains(h.tenHo(), kw) || contains(h.tenChuHo(), kw)
                        || contains(h.soDienThoaiChuHo(), kw))
                .toList();
    }

    /** Tra một hộ theo mã, kể cả hộ đã chuyển đi. Hộ đã chuyển đi thì không còn chủ hộ hiện tại (tên và SĐT null). */
    public HoInfoResponse findHoByMaHGD(String maHGD) {
        HoGiaDinh hgd = hoGiaDinhRepository.findById(maHGD)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hộ " + maHGD));
        NhanKhauHoGiaDinh chuHo = nhanKhauHoGiaDinhRepository
                .findFirstByHoGiaDinh_MaHGDAndLaChuHoTrueAndNgayRoiHoIsNull(maHGD)
                .orElse(null);
        CanHo canHo = hgd.getCanHo();
        boolean coNhanKhau = chuHo != null && chuHo.getNhanKhau() != null;
        return new HoInfoResponse(
                hgd.getMaHGD(), hgd.getTenHo(), hgd.getTrangThai(),
                canHo.getMaCanHo(), canHo.getSoCanHo(), canHo.getTang(), canHo.getDienTich(),
                coNhanKhau ? chuHo.getNhanKhau().getHoTen() : null,
                coNhanKhau ? chuHo.getNhanKhau().getSoDienThoai() : null);
    }

    private static boolean contains(String value, String normalizedKeyword) {
        return value != null && normalize(value).contains(normalizedKeyword);
    }

    /** Bỏ dấu tiếng Việt, đổi đ thành d, về chữ thường, để "hieu" khớp "Hiếu". */
    private static String normalize(String s) {
        String t = Normalizer.normalize(s.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return t.toLowerCase(Locale.ROOT);
    }
}
