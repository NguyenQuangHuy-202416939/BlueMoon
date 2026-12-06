package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.CanHo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CanHoRepository extends JpaRepository<CanHo, String> {

    boolean existsBySoCanHo(String soCanHo);

    @Query("""
        SELECT DISTINCT c FROM CanHo c
        LEFT JOIN HoGiaDinh h ON h.canHo = c AND h.trangThai = 'DANG_O'
        LEFT JOIN NhanKhauHoGiaDinh nkh ON nkh.hoGiaDinh = h AND nkh.laChuHo = true AND nkh.ngayRoiHo IS NULL
        LEFT JOIN NhanKhau nk ON nkh.nhanKhau = nk
        WHERE (:keyword IS NULL OR :keyword = ''
               OR LOWER(c.maCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.soCanHo) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(nk.hoTen) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:tang IS NULL OR c.tang = :tang)
          AND (:loaiCanHo IS NULL OR :loaiCanHo = '' OR c.loaiCanHo = :loaiCanHo)
          AND (:trangThai IS NULL OR :trangThai = '' OR c.trangThai = :trangThai)
        ORDER BY c.tang ASC, c.soCanHo ASC
    """)
    List<CanHo> searchCanHo(@Param("keyword") String keyword,
                            @Param("tang") Integer tang,
                            @Param("loaiCanHo") String loaiCanHo,
                            @Param("trangThai") String trangThai);

    // Kiểm tra căn hộ có hóa đơn nào chưa đóng đủ không (dùng Native Query đối chiếu bảng ThongBaoThu)
    @Query(value = """
        SELECT COUNT(*) FROM ThongBaoThu tb
        JOIN HoGiaDinh h ON tb.MaHGD = h.MaHGD
        WHERE h.MaCanHo = :maCanHo
          AND tb.TrangThai IN ('CHUA_THANH_TOAN', 'CON_THIEU')
    """, nativeQuery = true)
    long countUnpaidBillsByMaCanHo(@Param("maCanHo") String maCanHo);
}