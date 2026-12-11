package com.bluemoon.fee.controller;

import com.bluemoon.fee.dto.LoaiKhoanThuResponse;
import com.bluemoon.fee.dto.UpdatePriceRequest;
import com.bluemoon.fee.service.FeeTypeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

import com.bluemoon.fee.dto.CreateFeeTypeRequest;
import com.bluemoon.fee.dto.CreateUtilityFeeTypeRequest;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/fees/types")
@RequiredArgsConstructor
public class FeeTypeController {

    private final FeeTypeService feeTypeService;

    @GetMapping
    public List<LoaiKhoanThuResponse> list() {
        return feeTypeService.findAll();
    }

    @PutMapping("/{maLKT}/price")
    public LoaiKhoanThuResponse updatePrice(@PathVariable String maLKT,
                                            @Valid @RequestBody UpdatePriceRequest request) {
        return feeTypeService.updatePrice(maLKT, request.donGia());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoaiKhoanThuResponse create(@Valid @RequestBody CreateFeeTypeRequest request) {
        return feeTypeService.createVoluntary(request);
    }

    @PostMapping("/utilities")
    @ResponseStatus(HttpStatus.CREATED)
    public LoaiKhoanThuResponse createUtility(@Valid @RequestBody CreateUtilityFeeTypeRequest request) {
        return feeTypeService.createUtilityType(request);
    }
}