package com.bluemoon.resident.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "TamTruTamVang")
@Getter
@Setter
@NoArgsConstructor
public class TamTruTamVang {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaKhaiBao")
    private Long maKhaiBao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MaCuDan", nullable = false)
    private NhanKhau nhanKhau;

    // TAM_TRU, TAM_VANG
    @Column(name = "LoaiKhaiBao", nullable = false, length = 20)
    private String loaiKhaiBao;

    @Column(name = "NgayBatDau", nullable = false)
    private LocalDate ngayBatDau;

    @Column(name = "NgayKetThuc", nullable = false)
    private LocalDate ngayKetThuc;

    @Column(name = "DiaChiLienQuan", length = 255)
    private String diaChiLienQuan;

    @Column(name = "LyDo", columnDefinition = "TEXT")
    private String lyDo;

    // HIEU_LUC, HET_HAN, DA_HUY
    @Column(name = "TrangThai", length = 30)
    private String trangThai;

        /**
     * Trạng thái tính ra từ ngày, không đọc cột TrangThai (trừ DA_HUY).
     * DA_HUY: BQT chủ động hủy phiếu (cột TrangThai lưu DA_HUY).
     * Còn lại: ngày kết thúc đã qua thì HET_HAN, chưa qua thì HIEU_LUC.
     * FRONTEND: trường trangThai trong response chính là kết quả hàm này.
     */
    public String tinhTrangThai(java.time.LocalDate homNay) {
        if ("DA_HUY".equals(this.trangThai)) {
            return "DA_HUY";
        }
        return this.ngayKetThuc.isBefore(homNay) ? "HET_HAN" : "HIEU_LUC";
    }
}