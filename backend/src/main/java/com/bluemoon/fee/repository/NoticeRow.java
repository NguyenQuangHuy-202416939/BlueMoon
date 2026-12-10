package com.bluemoon.fee.repository;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface NoticeRow {
    String getMaTB();
    String getMaDT();
    String getKyThu();
    Integer getNam();
    Integer getThang();
    String getMaHGD();
    String getTenHo();
    String getMaCanHo();
    String getSoCanHo();
    LocalDate getNgayLap();
    LocalDate getHanNop();
    BigDecimal getTienPhatSinhKyNay();
    BigDecimal getNoCuTonDong();
    BigDecimal getTongSoTien();
    String getTrangThai();
}