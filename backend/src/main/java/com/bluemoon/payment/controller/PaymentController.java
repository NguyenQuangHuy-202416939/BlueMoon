package com.bluemoon.payment.controller;

import com.bluemoon.payment.service.DebtLookupService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import com.bluemoon.payment.dto.*;
import com.bluemoon.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;

import com.bluemoon.payment.service.ReceiptService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final DebtLookupService debtLookupService;
    private final PaymentService paymentService;
    private final ReceiptService receiptService;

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

    @GetMapping("/{maTT}/receipt")
    public ResponseEntity<byte[]> receipt(@PathVariable String maTT) {
        byte[] pdf = receiptService.generatePdf(maTT);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename("phieu-thu-" + maTT + ".pdf").build().toString())
                .body(pdf);
    }
}