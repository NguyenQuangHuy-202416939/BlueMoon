package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.TamTruTamVang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface TamTruTamVangRepository extends JpaRepository<TamTruTamVang, Long> {

    List<TamTruTamVang> findByNhanKhau_MaCuDanInOrderByNgayBatDauDescMaKhaiBaoDesc(Collection<String> maCuDans);

    /**
     * Lọc theo trạng thái TÍNH RA TỪ NGÀY (khớp TamTruTamVang.tinhTrangThai):
     *  - DA_HUY  : cột TrangThai = 'DA_HUY'
     *  - HET_HAN : không hủy và ngày kết thúc < homNay
     *  - HIEU_LUC: không hủy và ngày kết thúc >= homNay
     * Cột TrangThai chỉ còn có nghĩa với DA_HUY.
     */
    @Query("""
        SELECT t FROM TamTruTamVang t
        JOIN FETCH t.nhanKhau nk
        WHERE (:loaiKhaiBao IS NULL OR :loaiKhaiBao = '' OR t.loaiKhaiBao = :loaiKhaiBao)
          AND (:trangThai IS NULL OR :trangThai = ''
               OR (:trangThai = 'DA_HUY' AND t.trangThai = 'DA_HUY')
               OR (:trangThai = 'HET_HAN'
                   AND (t.trangThai IS NULL OR t.trangThai <> 'DA_HUY')
                   AND t.ngayKetThuc < :homNay)
               OR (:trangThai = 'HIEU_LUC'
                   AND (t.trangThai IS NULL OR t.trangThai <> 'DA_HUY')
                   AND t.ngayKetThuc >= :homNay))
          AND (:keyword IS NULL OR :keyword = ''
               OR LOWER(nk.hoTen) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(nk.soCCCD) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY t.ngayBatDau DESC, t.maKhaiBao DESC
    """)
    List<TamTruTamVang> searchTamTruTamVang(@Param("loaiKhaiBao") String loaiKhaiBao,
                                            @Param("trangThai") String trangThai,
                                            @Param("keyword") String keyword,
                                            @Param("homNay") LocalDate homNay);
}