package com.bluemoon.account.controller;

import com.bluemoon.account.dto.CreateResidentAccountRequest;
import com.bluemoon.account.dto.LockRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.dto.ResidentAccountCreatedResponse;
import com.bluemoon.account.dto.ResidentAccountResponse;
import com.bluemoon.account.service.ResidentAccountService;
import com.bluemoon.resident.dto.HoDangOResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/resident-accounts")
@RequiredArgsConstructor
public class ResidentAccountController {

    private final ResidentAccountService residentAccountService;

    @GetMapping
    public List<ResidentAccountResponse> list() {
        return residentAccountService.list();
    }

    @GetMapping("/households-without-account")
    public List<HoDangOResponse> listHouseholdsWithoutAccount() {
        return residentAccountService.listHouseholdsWithoutAccount();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResidentAccountCreatedResponse create(@Valid @RequestBody CreateResidentAccountRequest request) {
        return residentAccountService.create(request);
    }

    @PatchMapping("/{maTKCuDan}/lock")
    public ResidentAccountResponse setLocked(@PathVariable String maTKCuDan,
                                             @Valid @RequestBody LockRequest request) {
        return residentAccountService.setLocked(maTKCuDan, request.khoa());
    }

    @PostMapping("/{maTKCuDan}/reset-password")
    public PasswordResetResponse resetPassword(@PathVariable String maTKCuDan) {
        return residentAccountService.resetPassword(maTKCuDan);
    }
}
