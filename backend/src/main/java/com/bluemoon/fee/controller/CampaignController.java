package com.bluemoon.fee.controller;

import com.bluemoon.fee.dto.CreateCampaignRequest;
import com.bluemoon.fee.dto.DotThuResponse;
import com.bluemoon.fee.service.CampaignService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fees/campaigns")
@RequiredArgsConstructor
public class CampaignController {

    private final CampaignService campaignService;

    @GetMapping
    public List<DotThuResponse> list() {
        return campaignService.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DotThuResponse create(@Valid @RequestBody CreateCampaignRequest request) {
        return campaignService.create(request);
    }
}