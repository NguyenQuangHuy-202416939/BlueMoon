import axiosClient from '../api/axiosClient';
import type {
  CampaignDonationParams,
  CampaignDonationResponse,
  DashboardQueryParams,
  DebtorHouseholdResponse,
  DebtorSearchParams,
  ParkingStatsResponse,
  StatisticsDashboardResponse,
} from '../types/statistics';
import { downloadExcelExport } from './excelExport';

function buildDebtorQuery(params?: DebtorSearchParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params?.maDT?.trim()) query.maDT = params.maDT.trim();
  if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
  if (params?.tuNgay?.trim()) query.tuNgay = params.tuNgay.trim();
  if (params?.denNgay?.trim()) query.denNgay = params.denNgay.trim();
  return query;
}

export const statisticsService = {
  async getDashboard(params?: DashboardQueryParams): Promise<StatisticsDashboardResponse> {
    const query: Record<string, string> = {};
    if (params?.tuNgay?.trim()) query.tuNgay = params.tuNgay.trim();
    if (params?.denNgay?.trim()) query.denNgay = params.denNgay.trim();

    const { data } = await axiosClient.get<StatisticsDashboardResponse>(
      '/api/statistics/dashboard',
      { params: query },
    );
    return data;
  },

  async getParkingStats(params?: DashboardQueryParams): Promise<ParkingStatsResponse> {
    const query: Record<string, string> = {};
    if (params?.tuNgay?.trim()) query.tuNgay = params.tuNgay.trim();
    if (params?.denNgay?.trim()) query.denNgay = params.denNgay.trim();

    const { data } = await axiosClient.get<ParkingStatsResponse>('/api/statistics/parking', {
      params: query,
    });
    return data;
  },

  async listDebtors(params?: DebtorSearchParams): Promise<DebtorHouseholdResponse[]> {
    const { data } = await axiosClient.get<DebtorHouseholdResponse[]>('/api/statistics/debtors', {
      params: buildDebtorQuery(params),
    });
    return data;
  },

  async exportDebtorsExcel(params?: DebtorSearchParams): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    await downloadExcelExport(
      '/api/statistics/debtors/export',
      buildDebtorQuery(params),
      `danh-sach-ho-con-no-${today}.xlsx`,
    );
  },

  async listCampaignDonations(
    params?: CampaignDonationParams,
  ): Promise<CampaignDonationResponse[]> {
    const query: Record<string, string> = {};
    if (params?.maDT?.trim()) query.maDT = params.maDT.trim();
    if (params?.maLKT?.trim()) query.maLKT = params.maLKT.trim();
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
    if (params?.tuNgay?.trim()) query.tuNgay = params.tuNgay.trim();
    if (params?.denNgay?.trim()) query.denNgay = params.denNgay.trim();

    const { data } = await axiosClient.get<CampaignDonationResponse[]>(
      '/api/statistics/campaigns/donations',
      { params: query },
    );
    return data;
  },
};
