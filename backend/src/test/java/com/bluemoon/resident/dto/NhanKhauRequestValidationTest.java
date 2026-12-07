package com.bluemoon.resident.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class NhanKhauRequestValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void closeFactory() {
        factory.close();
    }

    @Test
    void cccd11SoThiKhongHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("00109000123", "0912345678")
        );
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("soCCCD")));
    }

    @Test
    void cccd13SoThiKhongHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("0010900012345", "0912345678")
        );
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("soCCCD")));
    }

    @Test
    void cccdCoChuThiKhongHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("00109000123A", "0912345678")
        );
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("soCCCD")));
    }

    @Test
    void cccd12SoThiHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("001090001234", "0912345678")
        );
        assertTrue(violations.isEmpty());
    }

    @Test
    void cccdNullThiHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith(null, "0912345678")
        );
        assertTrue(violations.isEmpty());
    }

    @Test
    void sdtSaiDinhDangThiKhongHopLe() {
        assertFalse(validator.validate(requestWith("001090001234", "1234567890")).isEmpty());
        assertFalse(validator.validate(requestWith("001090001234", "091234567")).isEmpty());
        assertFalse(validator.validate(requestWith("001090001234", "09123456789")).isEmpty());
        assertFalse(validator.validate(requestWith("001090001234", "09123abc78")).isEmpty());
    }

    @Test
    void sdtDungDinhDangVaNullThiHopLe() {
        assertTrue(validator.validate(requestWith("001090001234", "0912345678")).isEmpty());
        assertTrue(validator.validate(requestWith("001090001234", "+84912345678")).isEmpty());
        assertTrue(validator.validate(requestWith("001090001234", null)).isEmpty());
    }

    // ===== 4 test mới: chuỗi rỗng =====

    @Test
    void cccdChuoiRongThiHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("", "0912345678")
        );
        assertTrue(violations.isEmpty());
    }

    @Test
    void cccd3SoVanKhongHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("123", "0912345678")
        );
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("soCCCD")));
    }

    @Test
    void sdtChuoiRongThiHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("001090001234", "")
        );
        assertTrue(violations.isEmpty());
    }

    @Test
    void sdt3SoVanKhongHopLe() {
        Set<ConstraintViolation<NhanKhauRequest>> violations = validator.validate(
                requestWith("001090001234", "123")
        );
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("soDienThoai")));
    }

    private NhanKhauRequest requestWith(String soCCCD, String soDienThoai) {
        return new NhanKhauRequest(
                "Nguyễn Văn A",
                LocalDate.of(1990, 1, 1),
                "Nam",
                soCCCD,
                soDienThoai,
                "a@bluemoon.vn",
                null,
                null,
                null,
                null,
                null,
                null
        );
    }
}