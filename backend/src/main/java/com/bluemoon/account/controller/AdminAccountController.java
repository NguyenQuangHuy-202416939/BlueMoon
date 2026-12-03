package com.bluemoon.account.controller;

import com.bluemoon.account.dto.AccountCreatedResponse;
import com.bluemoon.account.dto.AccountResponse;
import com.bluemoon.account.dto.CreateAccountRequest;
import com.bluemoon.account.dto.LockRequest;
import com.bluemoon.account.dto.PasswordResetResponse;
import com.bluemoon.account.service.AdminAccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/accounts")
@RequiredArgsConstructor
public class AdminAccountController {

    private final AdminAccountService service;

    @GetMapping
    public List<AccountResponse> list() {
        return service.list();
    }

    @PostMapping
    public ResponseEntity<AccountCreatedResponse> create(@Valid @RequestBody CreateAccountRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PatchMapping("/{maTV}/lock")
    public AccountResponse lock(Authentication authentication,
                                @PathVariable String maTV,
                                @Valid @RequestBody LockRequest request) {
        return service.setLocked(authentication.getName(), maTV, request.khoa());
    }

    @PostMapping("/{maTV}/reset-password")
    public PasswordResetResponse resetPassword(Authentication authentication,
                                               @PathVariable String maTV) {
        return service.resetPassword(authentication.getName(), maTV);
    }
}