package com.bluemoon.resident.controller;

import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.dto.TamTruTamVangStatusRequest;
import com.bluemoon.resident.service.TamTruTamVangService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
}