import axiosClient from '../api/axiosClient';
import type {
  CollectPaymentRequest,
  DebtDetailResponse,
  HouseholdDebtSummary,
  PaymentPreviewResponse,
  PaymentResponse,
  PreviewPaymentRequest,
} from '../types/fee';
import { downloadBlobFile, parseFilenameFromDisposition } from '../utils/format';

async function fetchReceiptPdf(maTT: string): Promise<{ blob: Blob; filename: string }> {
  const cleanCode = maTT.trim();
  const response = await axiosClient.get<Blob>(
    `/api/payments/${encodeURIComponent(cleanCode)}/receipt`,
    { responseType: 'blob' },
  );
  const disposition = response.headers['content-disposition'] as string | undefined;
  const filename = parseFilenameFromDisposition(disposition) ?? `phieu-thu-${cleanCode}.pdf`;
  const pdfBlob =
    response.data.type === 'application/pdf'
      ? response.data
      : new Blob([response.data], { type: 'application/pdf' });
  return { blob: pdfBlob, filename };
}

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

  async downloadReceiptPdf(maTT: string): Promise<void> {
    const { blob, filename } = await fetchReceiptPdf(maTT);
    downloadBlobFile(blob, filename);
  },

  async openReceiptPdf(maTT: string): Promise<void> {
    const previewWin = window.open('', '_blank');
    try {
      const { blob, filename } = await fetchReceiptPdf(maTT);
      const url = URL.createObjectURL(blob);
      if (previewWin && !previewWin.closed) {
        previewWin.location.href = url;
      } else {
        downloadBlobFile(blob, filename);
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      if (previewWin && !previewWin.closed) {
        previewWin.close();
      }
      throw err;
    }
  },
};
