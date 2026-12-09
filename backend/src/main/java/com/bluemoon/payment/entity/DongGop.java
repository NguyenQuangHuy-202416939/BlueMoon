package com.bluemoon.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity @Table(name = "DongGop")
@Getter @Setter @NoArgsConstructor
public class DongGop {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaDG")
    private Long maDG;

    @Column(name = "MaDT", nullable = false, length = 20)
    private String maDT;

    @Column(name = "MaHGD", nullable = false, length = 20)
    private String maHGD;

    @Column(name = "SoTien", nullable = false, precision = 14, scale = 2)
    private BigDecimal soTien;

    @Column(name = "MaTT", nullable = false, length = 30)
    private String maTT;
}