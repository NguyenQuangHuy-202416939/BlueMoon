package com.bluemoon.vehicle.controller;

import com.bluemoon.common.security.CustomUserDetailsService;
import com.bluemoon.common.security.JwtService;
import com.bluemoon.common.security.SecurityConfig;
import com.bluemoon.resident.controller.CuDanController;
import com.bluemoon.resident.service.CuDanService;
import com.bluemoon.vehicle.dto.PhuongTienResponse;
import com.bluemoon.vehicle.service.PhuongTienService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({PhuongTienController.class, CuDanController.class})
@Import(SecurityConfig.class)
class PhuongTienControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PhuongTienService phuongTienService;

    @MockitoBean
    private CuDanService cuDanService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    @WithMockUser(roles = "TRUONG_BQT")
    void getVehicles_truongBqtXemDuocVaKhongBiCuDanControllerBatNham() throws Exception {
        PhuongTienResponse item = new PhuongTienResponse(
                "PT001", "29B1-123.45", "XE_MAY",
                LocalDate.of(2023, 6, 20), LocalDate.of(2023, 7, 1), null, "DANG_GUI",
                "HGD001", "Hộ ông Phạm Tuấn Hiếu", "DANG_O", "CH0501", "501", 5,
                "Phạm Tuấn Hiếu", "0912345671"
        );
        when(phuongTienService.search(null, null, null, null)).thenReturn(List.of(item));

        mockMvc.perform(get("/api/residents/vehicles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].maPhuongTien").value("PT001"));

        verify(cuDanService, never()).getById(any());
    }

    @Test
    @WithMockUser(roles = "TRUONG_BQT")
    void postVehicle_truongBqtBiChan403() throws Exception {
        mockMvc.perform(post("/api/residents/vehicles")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "maHGD": "HGD001",
                                  "bienSoXe": "29B1-999.88",
                                  "loaiXe": "XE_MAY",
                                  "ngayBatDauGui": "2026-12-11"
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "QUAN_LY_DAN_CU")
    void postVehicle_quanLyDanCuTaoThanhCong201() throws Exception {
        PhuongTienResponse created = new PhuongTienResponse(
                "PT009", "29B1-999.88", "XE_MAY",
                LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11), null, "DANG_GUI",
                "HGD001", "Hộ ông Phạm Tuấn Hiếu", "DANG_O", "CH0501", "501", 5,
                "Phạm Tuấn Hiếu", "0912345671"
        );
        when(phuongTienService.create(any())).thenReturn(created);

        mockMvc.perform(post("/api/residents/vehicles")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "maHGD": "HGD001",
                                  "bienSoXe": "29B1-999.88",
                                  "loaiXe": "XE_MAY",
                                  "ngayBatDauGui": "2026-12-11"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.maPhuongTien").value("PT009"));
    }

    @Test
    @WithMockUser(roles = "KE_TOAN")
    void getVehicles_keToanBiChan403() throws Exception {
        mockMvc.perform(get("/api/residents/vehicles"))
                .andExpect(status().isForbidden());
    }
}
