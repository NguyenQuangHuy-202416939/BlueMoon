package com.bluemoon.resident.controller;

import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.service.TamTruTamVangService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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
                                              @RequestBody Map<String, String> body) {
        String trangThai = body.get("trangThai");
        if (trangThai == null || trangThai.isBlank()) {
            throw new com.bluemoon.common.exception.BusinessException("Trạng thái mới không được để trống");
        }
        return service.updateStatus(maKhaiBao, trangThai);
    }
}