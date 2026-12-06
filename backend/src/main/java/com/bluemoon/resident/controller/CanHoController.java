package com.bluemoon.resident.controller;

import com.bluemoon.resident.dto.*;
import com.bluemoon.resident.service.CanHoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/apartments")
@RequiredArgsConstructor
public class CanHoController {

    private final CanHoService canHoService;

    @GetMapping
    public List<CanHoResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer tang,
            @RequestParam(required = false) String loaiCanHo,
            @RequestParam(required = false) String trangThai) {
        return canHoService.search(keyword, tang, loaiCanHo, trangThai);
    }

    @GetMapping("/{maCanHo}")
    public CanHoDetailResponse getDetail(@PathVariable String maCanHo) {
        return canHoService.getDetail(maCanHo);
    }

    @PostMapping
    public ResponseEntity<CanHoResponse> create(@Valid @RequestBody CanHoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(canHoService.create(request));
    }

    @PutMapping("/{maCanHo}")
    public CanHoResponse update(@PathVariable String maCanHo,
                                @Valid @RequestBody CanHoRequest request) {
        return canHoService.update(maCanHo, request);
    }

    @PatchMapping("/{maCanHo}/status")
    public CanHoResponse changeStatus(@PathVariable String maCanHo,
                                      @Valid @RequestBody CanHoStatusRequest request) {
        return canHoService.changeStatus(maCanHo, request.trangThai());
    }
}