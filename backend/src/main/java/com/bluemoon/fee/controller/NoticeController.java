package com.bluemoon.fee.controller;

import com.bluemoon.common.dto.PageResponse;
import com.bluemoon.fee.dto.NoticeDetailResponse;
import com.bluemoon.fee.dto.NoticeSummaryResponse;
import com.bluemoon.fee.service.NoticeService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/fees/notices")
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeService noticeService;

    @GetMapping
    public PageResponse<NoticeSummaryResponse> search(
            @RequestParam(required = false) String maDT,
            @RequestParam(required = false) String trangThai,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return noticeService.search(maDT, trangThai, keyword, page, size);
    }

    @GetMapping("/{maTB}")
    public NoticeDetailResponse detail(@PathVariable String maTB) {
        return noticeService.getDetail(maTB);
    }
}