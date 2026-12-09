import axiosClient from '../api/axiosClient';
import type {
  CollectPaymentRequest,
  DebtDetailResponse,
  HouseholdDebtSummary,
  PaymentPreviewResponse,
  PaymentResponse,
  PreviewPaymentRequest,
} from '../types/fee';

export const paymentService = {
  async searchHouseholds(keyword?: string): Promise<HouseholdDebtSummary[]> {
    const params = keyword?.trim() ? { keyword: keyword.trim() } : undefined;
    const { data } = await axiosClient.get<HouseholdDebtSummary[]>('/api/payments/households', {
      params,
    });
    return data;
  },

  async getHouseholdDebt(maHGD: string): Promise<DebtDetailResponse> {
    const { data } = await axiosClient.get<DebtDetailResponse>(
      `/api/payments/households/${encodeURIComponent(maHGD)}/debt`,
    );
    return data;
  },

  async preview(payload: PreviewPaymentRequest): Promise<PaymentPreviewResponse> {
    const { data } = await axiosClient.post<PaymentPreviewResponse>(
      '/api/payments/preview',
      payload,
    );
    return data;
  },

  async collect(payload: CollectPaymentRequest): Promise<PaymentResponse> {
    const { data } = await axiosClient.post<PaymentResponse>('/api/payments', payload);
    return data;
  },
};
