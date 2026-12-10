package com.bluemoon.fee.controller;

import com.bluemoon.fee.dto.*;
import com.bluemoon.fee.service.PeriodService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fees/periods")
@RequiredArgsConstructor
public class PeriodController {

    private final PeriodService periodService;

    @GetMapping
    public List<DotThuResponse> list() {
        return periodService.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DotThuResponse create(@Valid @RequestBody CreatePeriodRequest request) {
        return periodService.create(request);
    }

    @PostMapping("/{maDT}/preview")
    public GenerateResultResponse preview(@PathVariable String maDT) {
        return periodService.preview(maDT);
    }

    @PostMapping("/{maDT}/generate")
    public GenerateResultResponse generate(@PathVariable String maDT) {
        return periodService.generate(maDT);
    }

    @PatchMapping("/{maDT}/lock")
    public DotThuResponse setLocked(@PathVariable String maDT,
                                    @Valid @RequestBody PeriodLockRequest request) {
        return periodService.setLocked(maDT, Boolean.TRUE.equals(request.khoa()));
    }

    @DeleteMapping("/{maDT}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String maDT) {
        periodService.delete(maDT);
    }
}