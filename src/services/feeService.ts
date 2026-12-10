import axiosClient from '../api/axiosClient';
import type {
  CreateCampaignRequest,
  CreateFeeTypeRequest,
  CreatePeriodRequest,
  DotThuResponse,
  GenerateResultResponse,
  LoaiKhoanThuResponse,
  NoticeDetailResponse,
  NoticeSearchParams,
  NoticeSummaryResponse,
  PageResponse,
  UpdatePriceRequest,
} from '../types/fee';

export const feeService = {
  async listTypes(): Promise<LoaiKhoanThuResponse[]> {
    const { data } = await axiosClient.get<LoaiKhoanThuResponse[]>('/api/fees/types');
    return data;
  },

  async updatePrice(maLKT: string, payload: UpdatePriceRequest): Promise<LoaiKhoanThuResponse> {
    const { data } = await axiosClient.put<LoaiKhoanThuResponse>(
      `/api/fees/types/${encodeURIComponent(maLKT)}/price`,
      payload,
    );
    return data;
  },

  async createVoluntaryType(payload: CreateFeeTypeRequest): Promise<LoaiKhoanThuResponse> {
    const { data } = await axiosClient.post<LoaiKhoanThuResponse>('/api/fees/types', payload);
    return data;
  },

  async listCampaigns(): Promise<DotThuResponse[]> {
    const { data } = await axiosClient.get<DotThuResponse[]>('/api/fees/campaigns');
    return data;
  },

  async createCampaign(payload: CreateCampaignRequest): Promise<DotThuResponse> {
    const { data } = await axiosClient.post<DotThuResponse>('/api/fees/campaigns', payload);
    return data;
  },

  async listPeriods(): Promise<DotThuResponse[]> {
    const { data } = await axiosClient.get<DotThuResponse[]>('/api/fees/periods');
    return data;
  },

  async createPeriod(payload: CreatePeriodRequest): Promise<DotThuResponse> {
    const { data } = await axiosClient.post<DotThuResponse>('/api/fees/periods', payload);
    return data;
  },

  async previewPeriod(maDT: string): Promise<GenerateResultResponse> {
    const { data } = await axiosClient.post<GenerateResultResponse>(
      `/api/fees/periods/${encodeURIComponent(maDT)}/preview`,
    );
    return data;
  },

  async generatePeriod(maDT: string): Promise<GenerateResultResponse> {
    const { data } = await axiosClient.post<GenerateResultResponse>(
      `/api/fees/periods/${encodeURIComponent(maDT)}/generate`,
    );
    return data;
  },

  async setPeriodLocked(maDT: string, khoa: boolean): Promise<DotThuResponse> {
    const { data } = await axiosClient.patch<DotThuResponse>(
      `/api/fees/periods/${encodeURIComponent(maDT)}/lock`,
      { khoa },
    );
    return data;
  },

  async deletePeriod(maDT: string): Promise<void> {
    await axiosClient.delete(`/api/fees/periods/${encodeURIComponent(maDT)}`);
  },

  async searchNotices(params?: NoticeSearchParams): Promise<PageResponse<NoticeSummaryResponse>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    };
    if (params?.maDT?.trim()) query.maDT = params.maDT.trim();
    if (params?.trangThai) query.trangThai = params.trangThai;
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();

    const { data } = await axiosClient.get<PageResponse<NoticeSummaryResponse>>(
      '/api/fees/notices',
      { params: query },
    );
    return data;
  },

  async getNoticeDetail(maTB: string): Promise<NoticeDetailResponse> {
    const { data } = await axiosClient.get<NoticeDetailResponse>(
      `/api/fees/notices/${encodeURIComponent(maTB)}`,
    );
    return data;
  },
};
