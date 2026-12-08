package com.bluemoon.resident.controller;

import com.bluemoon.resident.dto.*;
import com.bluemoon.resident.service.CuDanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/residents")
@RequiredArgsConstructor
public class CuDanController {

    private final CuDanService cuDanService;

    @GetMapping
    public List<NhanKhauResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String maCanHo,
            @RequestParam(required = false) Boolean dangCuTru) {
        return cuDanService.search(keyword, maCanHo, dangCuTru);
    }

    @GetMapping("/{maCuDan}")
    public NhanKhauResponse getById(@PathVariable String maCuDan) {
        return cuDanService.getById(maCuDan);
    }

    @PostMapping
    public ResponseEntity<NhanKhauResponse> create(Authentication authentication,
                                                   @Valid @RequestBody NhanKhauRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(cuDanService.create(authentication.getName(), request));
    }

    @PutMapping("/{maCuDan}")
    public NhanKhauResponse update(@PathVariable String maCuDan,
                                   @Valid @RequestBody NhanKhauRequest request) {
        return cuDanService.update(maCuDan, request);
    }

    @PostMapping("/movements")
    public ResponseEntity<BienDongResponse> recordMovement(Authentication authentication,
                                                           @Valid @RequestBody BienDongRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(cuDanService.recordMovement(authentication.getName(), request));
    }

    @GetMapping("/movements")
    public List<BienDongResponse> getMovements(@RequestParam(required = false) String maCuDan) {
        return cuDanService.getMovements(maCuDan);
    }

    /** FRONTEND: tải file bằng fetch kèm header Authorization rồi lưu blob; thẻ <a href> trực tiếp sẽ không gửi được token. */
    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) String keyword,
                                         @RequestParam(required = false) String maCanHo,
                                         @RequestParam(required = false) Boolean dangCuTru) {
        byte[] file = cuDanService.exportExcel(keyword, maCanHo, dangCuTru);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("danh-sach-cu-dan-" + LocalDate.now() + ".xlsx").build().toString())
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(file);
    }
}