package com.bluemoon.vehicle.controller;

import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.vehicle.dto.PhuongTienCreateRequest;
import com.bluemoon.vehicle.dto.PhuongTienResponse;
import com.bluemoon.vehicle.dto.PhuongTienStopRequest;
import com.bluemoon.vehicle.dto.PhuongTienUpdateRequest;
import com.bluemoon.vehicle.service.PhuongTienService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/residents/vehicles")
@RequiredArgsConstructor
public class PhuongTienController {

    private final PhuongTienService phuongTienService;

    @GetMapping
    public List<PhuongTienResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String maHGD,
            @RequestParam(required = false) String loaiXe,
            @RequestParam(required = false) String trangThai) {
        return phuongTienService.search(keyword, maHGD, loaiXe, trangThai);
    }

    @GetMapping("/households")
    public List<HoDangOResponse> listActiveHouseholds() {
        return phuongTienService.listActiveHouseholds();
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String maHGD,
            @RequestParam(required = false) String loaiXe,
            @RequestParam(required = false) String trangThai) {
        byte[] file = phuongTienService.exportExcel(keyword, maHGD, loaiXe, trangThai);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("danh-sach-phuong-tien-" + LocalDate.now() + ".xlsx").build().toString())
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(file);
    }

    @GetMapping("/{maPhuongTien}")
    public PhuongTienResponse getById(@PathVariable String maPhuongTien) {
        return phuongTienService.getById(maPhuongTien);
    }

    @PostMapping
    public ResponseEntity<PhuongTienResponse> create(@Valid @RequestBody PhuongTienCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phuongTienService.create(request));
    }

    @PutMapping("/{maPhuongTien}")
    public PhuongTienResponse update(
            @PathVariable String maPhuongTien,
            @Valid @RequestBody PhuongTienUpdateRequest request) {
        return phuongTienService.update(maPhuongTien, request);
    }

    @PatchMapping("/{maPhuongTien}/stop")
    public PhuongTienResponse stop(
            @PathVariable String maPhuongTien,
            @RequestBody(required = false) PhuongTienStopRequest request) {
        LocalDate endDate = request != null ? request.ngayKetThucGui() : null;
        return phuongTienService.stop(maPhuongTien, endDate);
    }
}
