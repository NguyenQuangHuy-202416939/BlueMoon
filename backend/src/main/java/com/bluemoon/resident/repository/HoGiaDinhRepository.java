package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.HoGiaDinh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface HoGiaDinhRepository extends JpaRepository<HoGiaDinh, String> {
    Optional<HoGiaDinh> findFirstByCanHo_MaCanHoAndTrangThai(String maCanHo, String trangThai);

    /**
     * Lấy toàn bộ hộ gia đình có trạng thái DANG_O kèm CanHo (JOIN FETCH để tránh N+1).
     */
    @Query("SELECT h FROM HoGiaDinh h JOIN FETCH h.canHo WHERE h.trangThai = 'DANG_O' ORDER BY h.canHo.soCanHo ASC")
    List<HoGiaDinh> findAllDangOWithCanHo();
}