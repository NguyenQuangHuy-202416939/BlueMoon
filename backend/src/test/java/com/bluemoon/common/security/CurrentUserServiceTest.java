package com.bluemoon.common.security;

import com.bluemoon.account.entity.ThanhVienBQT;
import com.bluemoon.account.repository.ThanhVienBQTRepository;
import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class CurrentUserServiceTest {

    private ThanhVienBQTRepository repository;
    private CurrentUserService service;

    @BeforeEach
    void setUp() {
        repository = mock(ThanhVienBQTRepository.class);
        service = new CurrentUserService(repository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void coDangNhapVaTimThayUserThiTraDungMaTV() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("ketoan_lan", null, List.of())
        );
        ThanhVienBQT tv = new ThanhVienBQT();
        tv.setMaTV("BQT002");
        tv.setTenDangNhap("ketoan_lan");
        when(repository.findByTenDangNhap("ketoan_lan")).thenReturn(Optional.of(tv));

        assertEquals("ketoan_lan", service.getTenDangNhap());
        assertEquals("BQT002", service.getMaTV());
        verify(repository).findByTenDangNhap("ketoan_lan");
    }

    @Test
    void coDangNhapNhungUserKhongTonTaiTrongDBThiNemNotFoundException() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("ghost_user", null, List.of())
        );
        when(repository.findByTenDangNhap("ghost_user")).thenReturn(Optional.empty());

        assertEquals("ghost_user", service.getTenDangNhap());
        assertThrows(NotFoundException.class, () -> service.getMaTV());
        verify(repository).findByTenDangNhap("ghost_user");
    }

    @Test
    void contextRongThiNemBusinessException() {
        SecurityContextHolder.clearContext();

        assertThrows(BusinessException.class, () -> service.getTenDangNhap());
        assertThrows(BusinessException.class, () -> service.getMaTV());
        verifyNoInteractions(repository);
    }

    @Test
    void anonymousUserThiNemBusinessException() {
        SecurityContextHolder.getContext().setAuthentication(
                new AnonymousAuthenticationToken(
                        "key",
                        "anonymousUser",
                        AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")
                )
        );

        assertThrows(BusinessException.class, () -> service.getTenDangNhap());
        assertThrows(BusinessException.class, () -> service.getMaTV());
        verifyNoInteractions(repository);
    }
}
