package com.bluemoon.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

@Embeddable
@Getter @Setter @NoArgsConstructor @EqualsAndHashCode
public class ChiTietThanhToanId implements Serializable {
    @Column(name = "MaTT", length = 30)
    private String maTT;

    @Column(name = "MaKPT")
    private Long maKPT;

    public ChiTietThanhToanId(String maTT, Long maKPT) {
        this.maTT = maTT;
        this.maKPT = maKPT;
    }
}