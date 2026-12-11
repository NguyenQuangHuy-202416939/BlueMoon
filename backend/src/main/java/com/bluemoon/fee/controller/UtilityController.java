package com.bluemoon.fee.controller;

import com.bluemoon.fee.dto.UtilityApplyResultResponse;
import com.bluemoon.fee.dto.UtilityBatchSaveRequest;
import com.bluemoon.fee.dto.UtilityImportPreviewResponse;
import com.bluemoon.fee.dto.UtilityPeriodOverviewResponse;
import com.bluemoon.fee.service.UtilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/fees")
@RequiredArgsConstructor
public class UtilityController {

    private final UtilityService utilityService;

    @GetMapping("/utilities/template")
    public ResponseEntity<byte[]> downloadTemplate(@RequestParam(defaultValue = "xlsx") String format) {
        boolean isCsv = "csv".equalsIgnoreCase(format);
        byte[] content = utilityService.generateTemplate(format);
        String filename = isCsv ? "mau-thu-ho-dien-nuoc-internet.csv" : "mau-thu-ho-dien-nuoc-internet.xlsx";
        MediaType mediaType = isCsv
                ? MediaType.parseMediaType("text/csv;charset=UTF-8")
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(filename).build().toString())
                .contentType(mediaType)
                .body(content);
    }

    @GetMapping("/periods/{maDT}/utilities")
    public UtilityPeriodOverviewResponse getPeriodOverview(@PathVariable String maDT) {
        return utilityService.getPeriodOverview(maDT);
    }

    @PostMapping("/periods/{maDT}/utilities/batch")
    public UtilityPeriodOverviewResponse saveBatch(
            @PathVariable String maDT,
            @Valid @RequestBody UtilityBatchSaveRequest request) {
        return utilityService.saveBatch(maDT, request);
    }

    @PostMapping(value = "/periods/{maDT}/utilities/import-preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UtilityImportPreviewResponse previewImport(
            @PathVariable String maDT,
            @RequestPart("file") MultipartFile file) {
        return utilityService.previewImport(maDT, file);
    }

    @PostMapping("/periods/{maDT}/utilities/apply-preview")
    public UtilityApplyResultResponse previewApply(@PathVariable String maDT) {
        return utilityService.previewApplyToNotices(maDT);
    }

    @PostMapping("/periods/{maDT}/utilities/apply")
    public UtilityApplyResultResponse applyToNotices(@PathVariable String maDT) {
        return utilityService.applyToNotices(maDT);
    }
}
