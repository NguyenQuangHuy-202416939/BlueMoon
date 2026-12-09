package com.bluemoon.payment.controller;

import com.bluemoon.payment.service.DebtLookupService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import com.bluemoon.payment.dto.*;
import com.bluemoon.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final DebtLookupService debtLookupService;
    private final PaymentService paymentService;

    @GetMapping("/households")
    public List<HouseholdDebtSummary> searchHouseholds(@RequestParam(required = false) String keyword) {
        return debtLookupService.searchHouseholds(keyword);
    }

    @GetMapping("/households/{maHGD}/debt")
    public DebtDetailResponse debt(@PathVariable String maHGD) {
        return debtLookupService.getDebtDetail(maHGD);
    }

        @PostMapping("/preview")
    public PaymentPreviewResponse preview(@Valid @RequestBody PreviewPaymentRequest request) {
        return paymentService.preview(request);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse collect(@Valid @RequestBody CollectPaymentRequest request) {
        return paymentService.collect(request);
    }
}