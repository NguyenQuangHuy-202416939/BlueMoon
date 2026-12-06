package com.bluemoon.resident.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;
import java.time.LocalDate;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class NhanKhauHoGiaDinhId implements Serializable {

    @Column(name = "MaHGD", length = 20)
    private String maHGD;

    @Column(name = "MaCuDan", length = 20)
    private String maCuDan;

    @Column(name = "NgayThamGia")
    private LocalDate ngayThamGia;
}