package com.bluemoon.resident.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "CanHo")
@Getter
@Setter
@NoArgsConstructor
public class CanHo {

    @Id
    @Column(name = "MaCanHo", length = 20)
    private String maCanHo;

    @Column(name = "SoCanHo", nullable = false, unique = true, length = 10)
    private String soCanHo;

    @Column(name = "Tang", nullable = false)
    private Integer tang;

    @Column(name = "DienTich", nullable = false, precision = 8, scale = 2)
    private BigDecimal dienTich;

    @Column(name = "LoaiCanHo", length = 50)
    private String loaiCanHo;

    // DANG_O, TRONG, CHO_THUE, NGUNG_SU_DUNG (không xóa cứng)
    @Column(name = "TrangThai", length = 30)
    private String trangThai;
}
