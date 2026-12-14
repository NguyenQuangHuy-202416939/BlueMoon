import axiosClient from '../api/axiosClient';
import { downloadBlobFile, parseFilenameFromDisposition } from '../utils/format';

export async function downloadExcelExport(
  endpoint: string,
  params: Record<string, string | boolean>,
  fallbackFilename: string,
): Promise<void> {
  const response = await axiosClient.get<Blob>(endpoint, {
    params,
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] as string | undefined;
  const filename = parseFilenameFromDisposition(disposition) ?? fallbackFilename;
  downloadBlobFile(response.data, filename);
}
