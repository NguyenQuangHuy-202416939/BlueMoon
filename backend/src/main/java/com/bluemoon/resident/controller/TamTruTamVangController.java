package com.bluemoon.resident.controller;

import com.bluemoon.resident.dto.TamTruTamVangEndDateRequest;
import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.dto.TamTruTamVangStatusRequest;
import com.bluemoon.resident.service.TamTruTamVangService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/temporary-residences")
@RequiredArgsConstructor
public class TamTruTamVangController {

    private final TamTruTamVangService service;

    @GetMapping
    public List<TamTruTamVangResponse> search(
            @RequestParam(required = false) String loaiKhaiBao,
            @RequestParam(required = false) String trangThai,
            @RequestParam(required = false) String keyword) {
        return service.search(loaiKhaiBao, trangThai, keyword);
    }

    @PostMapping
    public ResponseEntity<TamTruTamVangResponse> create(@Valid @RequestBody TamTruTamVangRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PatchMapping("/{maKhaiBao}/status")
    public TamTruTamVangResponse updateStatus(@PathVariable Long maKhaiBao,
                                              @Valid @RequestBody TamTruTamVangStatusRequest request) {
        return service.updateStatus(maKhaiBao, request.trangThai());
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) String loaiKhaiBao,
                                         @RequestParam(required = false) String trangThai,
                                         @RequestParam(required = false) String keyword) {
        byte[] file = service.exportExcel(loaiKhaiBao, trangThai, keyword);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("danh-sach-tam-tru-tam-vang-" + LocalDate.now() + ".xlsx").build().toString())
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(file);
    }

    @PatchMapping("/{maKhaiBao}/end-date")
    public TamTruTamVangResponse updateEndDate(@PathVariable Long maKhaiBao,
                                               @Valid @RequestBody TamTruTamVangEndDateRequest request) {
        return service.updateEndDate(maKhaiBao, request.ngayKetThuc());
    }
}