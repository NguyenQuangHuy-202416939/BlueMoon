package com.bluemoon.fee.controller;

import com.bluemoon.common.security.CustomUserDetailsService;
import com.bluemoon.common.security.JwtService;
import com.bluemoon.common.security.SecurityConfig;
import com.bluemoon.fee.dto.UtilityApplyResultResponse;
import com.bluemoon.fee.dto.UtilityPeriodOverviewResponse;
import com.bluemoon.fee.service.UtilityService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UtilityController.class)
@Import(SecurityConfig.class)
class UtilityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UtilityService utilityService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    @WithMockUser(roles = "TRUONG_BQT")
    void truongBqtXemDuocThuHoNhungKhongDuocSuaHoacApDung() throws Exception {
        when(utilityService.getPeriodOverview("DT202612")).thenReturn(
                new UtilityPeriodOverviewResponse("DT202612", "12/2026", "DANG_MO",
                        List.of(), List.of(), List.of(), Set.of())
        );

        mockMvc.perform(get("/api/fees/periods/DT202612/utilities"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maDT").value("DT202612"));

        mockMvc.perform(post("/api/fees/periods/DT202612/utilities/apply"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "KE_TOAN")
    void keToanApDungThuHoThanhCong() throws Exception {
        when(utilityService.applyToNotices("DT202612")).thenReturn(
                new UtilityApplyResultResponse("DT202612", 1, 3, 0, 0, 0,
                        new BigDecimal("690000"), List.of())
        );

        mockMvc.perform(post("/api/fees/periods/DT202612/utilities/apply"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.soThongBaoBoSung").value(1))
                .andExpect(jsonPath("$.soDongThemMoi").value(3));
    }

    @Test
    @WithMockUser(roles = "QUAN_LY_DAN_CU")
    void quanLyDanCuBiChan403() throws Exception {
        mockMvc.perform(get("/api/fees/periods/DT202612/utilities"))
                .andExpect(status().isForbidden());
    }
}
