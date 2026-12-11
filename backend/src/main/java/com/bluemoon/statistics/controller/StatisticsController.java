package com.bluemoon.statistics.controller;

import com.bluemoon.statistics.dto.CampaignDonationResponse;
import com.bluemoon.statistics.dto.DebtorHouseholdResponse;
import com.bluemoon.statistics.dto.ParkingStatsResponse;
import com.bluemoon.statistics.dto.StatisticsDashboardResponse;
import com.bluemoon.statistics.service.StatisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping("/dashboard")
    public StatisticsDashboardResponse dashboard(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        return statisticsService.getDashboard(tuNgay, denNgay);
    }

    @GetMapping("/parking")
    public ParkingStatsResponse parkingStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        return statisticsService.getParkingStats(tuNgay, denNgay);
    }

    @GetMapping("/debtors")
    public List<DebtorHouseholdResponse> listDebtors(
            @RequestParam(required = false) String maDT,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        return statisticsService.findDebtors(maDT, keyword, tuNgay, denNgay);
    }

    @GetMapping("/campaigns/donations")
    public List<CampaignDonationResponse> listCampaignDonations(
            @RequestParam(required = false) String maDT,
            @RequestParam(required = false) String maLKT,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        return statisticsService.findCampaignDonations(maDT, maLKT, keyword, tuNgay, denNgay);
    }

    @GetMapping("/debtors/export")
    public ResponseEntity<byte[]> exportDebtors(
            @RequestParam(required = false) String maDT,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        byte[] file = statisticsService.exportDebtorsExcel(maDT, keyword, tuNgay, denNgay);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("danh-sach-ho-con-no-" + LocalDate.now() + ".xlsx").build().toString())
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(file);
    }
}
