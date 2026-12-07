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
}
