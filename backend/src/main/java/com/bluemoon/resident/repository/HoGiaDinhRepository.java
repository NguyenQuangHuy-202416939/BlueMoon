package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.HoGiaDinh;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface HoGiaDinhRepository extends JpaRepository<HoGiaDinh, String> {
    Optional<HoGiaDinh> findFirstByCanHo_MaCanHoAndTrangThai(String maCanHo, String trangThai);
}