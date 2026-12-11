package com.bluemoon.portal.controller;

import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.portal.dto.PortalBillsResponse;
import com.bluemoon.portal.dto.PortalHouseholdResponse;
import com.bluemoon.portal.dto.PortalOverviewResponse;
import com.bluemoon.portal.dto.PortalPaymentsResponse;
import com.bluemoon.portal.service.ResidentPortalService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/portal")
@RequiredArgsConstructor
public class ResidentPortalController {

    private final ResidentPortalService portalService;

    @GetMapping("/overview")
    public PortalOverviewResponse overview(Authentication authentication) {
        return portalService.getOverview(authentication.getName());
    }

    @GetMapping("/household")
    public PortalHouseholdResponse household(Authentication authentication) {
        return portalService.getHousehold(authentication.getName());
    }

    @GetMapping("/bills")
    public PortalBillsResponse bills(Authentication authentication) {
        return portalService.getBills(authentication.getName());
    }

    @GetMapping("/bills/{maTB}")
    public NoticeDetailResponse billDetail(Authentication authentication, @PathVariable String maTB) {
        return portalService.getBillDetail(authentication.getName(), maTB);
    }

    @GetMapping("/payments")
    public PortalPaymentsResponse payments(Authentication authentication) {
        return portalService.getPayments(authentication.getName());
    }

    @GetMapping("/receipts/{maTT}/pdf")
    public ResponseEntity<byte[]> receiptPdf(Authentication authentication, @PathVariable String maTT) {
        byte[] pdf = portalService.generateReceiptPdf(authentication.getName(), maTT);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.inline()
                .filename("phieu-thu-" + maTT + ".pdf")
                .build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
