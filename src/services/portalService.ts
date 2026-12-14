import axiosClient from '../api/axiosClient';
import type { NoticeDetailResponse } from '../types/fee';
import type {
  PortalBillsResponse,
  PortalHouseholdResponse,
  PortalOverviewResponse,
  PortalPaymentsResponse,
} from '../types/portal';
import { downloadBlobFile, parseFilenameFromDisposition } from '../utils/format';

async function fetchPortalReceiptPdf(maTT: string): Promise<{ blob: Blob; filename: string }> {
  const cleanCode = maTT.trim();
  const response = await axiosClient.get<Blob>(
    `/api/portal/receipts/${encodeURIComponent(cleanCode)}/pdf`,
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

export const portalService = {
  async getOverview(): Promise<PortalOverviewResponse> {
    const { data } = await axiosClient.get<PortalOverviewResponse>('/api/portal/overview');
    return data;
  },

  async getHousehold(): Promise<PortalHouseholdResponse> {
    const { data } = await axiosClient.get<PortalHouseholdResponse>('/api/portal/household');
    return data;
  },

  async getBills(): Promise<PortalBillsResponse> {
    const { data } = await axiosClient.get<PortalBillsResponse>('/api/portal/bills');
    return data;
  },

  async getBillDetail(maTB: string): Promise<NoticeDetailResponse> {
    const { data } = await axiosClient.get<NoticeDetailResponse>(
      `/api/portal/bills/${encodeURIComponent(maTB)}`,
    );
    return data;
  },

  async getPayments(): Promise<PortalPaymentsResponse> {
    const { data } = await axiosClient.get<PortalPaymentsResponse>('/api/portal/payments');
    return data;
  },

  async downloadReceiptPdf(maTT: string): Promise<void> {
    const { blob, filename } = await fetchPortalReceiptPdf(maTT);
    downloadBlobFile(blob, filename);
  },

  async openReceiptPdf(maTT: string): Promise<void> {
    const previewWin = window.open('', '_blank');
    try {
      const { blob, filename } = await fetchPortalReceiptPdf(maTT);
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
