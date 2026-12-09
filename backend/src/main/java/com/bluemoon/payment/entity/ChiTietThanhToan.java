package com.bluemoon.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity @Table(name = "ChiTietThanhToan")
@Getter @Setter @NoArgsConstructor
public class ChiTietThanhToan {
    @EmbeddedId
    private ChiTietThanhToanId id;

    @Column(name = "SoTienTra", nullable = false, precision = 14, scale = 2)
    private BigDecimal soTienTra;

    public ChiTietThanhToan(String maTT, Long maKPT, BigDecimal soTienTra) {
        this.id = new ChiTietThanhToanId(maTT, maKPT);
        this.soTienTra = soTienTra;
    }
}