package com.bluemoon.statistics;

import com.bluemoon.statistics.dto.DebtorHouseholdResponse;
import com.bluemoon.statistics.dto.StatisticsDashboardResponse;
import com.bluemoon.statistics.service.StatisticsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class StatisticsIntegrationTest {

    @Autowired
    private StatisticsService statisticsService;

    @Test
    void dashboardVaXuatExcelHoNo_chayThucTeTrenMySQLKhongLoi() {
        StatisticsDashboardResponse dash = statisticsService.getDashboard(null, null);
        assertNotNull(dash);
        assertEquals(0, dash.tongThuPhiBatBuoc().add(dash.tongThuDongGop()).compareTo(dash.tongThu()));
        assertEquals(0, dash.tongDoanhThuBQT().add(dash.tongThuHo()).compareTo(dash.tongThuPhiBatBuoc()));
        assertTrue(dash.tongThu().signum() >= 0);
        assertTrue(dash.tongNo().signum() >= 0);

        var parking = statisticsService.getParkingStats(null, null);
        assertNotNull(parking);
        assertTrue(parking.tongXeDangGui() >= 0);

        StatisticsDashboardResponse filteredDash = statisticsService.getDashboard(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 11, 30));
        assertNotNull(filteredDash);

        List<DebtorHouseholdResponse> debtors = statisticsService.findDebtors(null, null);
        assertNotNull(debtors);
        assertEquals(dash.soHoConNo(), debtors.size());

        byte[] excel = statisticsService.exportDebtorsExcel(null, null);
        assertNotNull(excel);
        assertTrue(excel.length > 100);

        var donations = statisticsService.findCampaignDonations(null, null, null);
        assertNotNull(donations);
    }
}
