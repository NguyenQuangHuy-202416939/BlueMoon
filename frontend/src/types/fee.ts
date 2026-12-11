export type LoaiThu = 'BAT_BUOC' | 'TU_NGUYEN';
export type TrangThaiKhoanThu = 'HOAT_DONG' | 'NGUNG';
export type LoaiDot = 'THU_PHI_THANG' | 'DONG_GOP';
export type TrangThaiDotThu = 'CHUA_MO' | 'DANG_MO' | 'DA_KHOA';
export type TrangThaiThongBao = 'CHUA_THANH_TOAN' | 'CON_THIEU' | 'DA_THANH_TOAN';
export type HinhThucThanhToan = 'TIEN_MAT' | 'CHUYEN_KHOAN';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface LoaiKhoanThuResponse {
  maLKT: string;
  tenLKT: string;
  loaiThu: LoaiThu;
  cachTinh: string | null;
  donGia: number;
  chuKyThu: string | null;
  moTa: string | null;
  trangThai: TrangThaiKhoanThu;
}

export interface UpdatePriceRequest {
  donGia: number;
}

export interface CreateFeeTypeRequest {
  tenLKT: string;
  moTa?: string;
}

export interface CreateUtilityFeeTypeRequest {
  tenLKT: string;
  moTa?: string;
}

export interface UtilityEntryItemRequest {
  maHGD: string;
  maLKT: string;
  soTien: number;
  ghiChu?: string;
}

export interface UtilityBatchSaveRequest {
  items: UtilityEntryItemRequest[];
}

export interface UtilityEntryResponse {
  maThuHo: number;
  maDT: string;
  maHGD: string;
  soCanHo: string | null;
  tenHo: string | null;
  maLKT: string;
  tenLKT: string;
  soTien: number;
  ghiChu: string | null;
  ngayCapNhat: string;
  daCoThongBao: boolean;
  daDuaVaoThongBao: boolean;
  soTienTrenThongBao: number | null;
  daThanhToanTrenThongBao: number | null;
}

export interface UtilityHouseholdOption {
  maHGD: string;
  tenHo: string | null;
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
}

export interface UtilityPeriodOverviewResponse {
  maDT: string;
  kyThu: string;
  trangThaiDot: TrangThaiDotThu;
  utilityTypes: LoaiKhoanThuResponse[];
  households: UtilityHouseholdOption[];
  entries: UtilityEntryResponse[];
  noticeMaHGDs: string[];
}

export interface UtilityImportPreviewRow {
  rowNumber: number;
  maCanInput: string;
  loaiDichVuInput: string;
  soTienInput: string;
  ghiChu: string | null;
  maHGD: string | null;
  maCanHo: string | null;
  soCanHo: string | null;
  tenHo: string | null;
  maLKT: string | null;
  tenLKT: string | null;
  soTien: number | null;
  valid: boolean;
  errorMessage: string | null;
}

export interface UtilityImportPreviewResponse {
  maDT: string;
  totalRows: number;
  validCount: number;
  errorCount: number;
  rows: UtilityImportPreviewRow[];
}

export interface UtilityApplyResultResponse {
  maDT: string;
  soThongBaoBoSung: number;
  soDongThemMoi: number;
  soDongCapNhat: number;
  soDongXoa: number;
  soHoChuaCoThongBao: number;
  tongTienThuHoBoSung: number;
  canhBao: string[];
}

export interface DotThuResponse {
  maDT: string;
  tenDotThu: string;
  loaiDot: LoaiDot;
  kyThu: string;
  thang: number | null;
  nam: number | null;
  maLKT: string | null;
  ngayBatDau: string;
  hanNop: string;
  trangThai: TrangThaiDotThu;
  coThanhToan?: boolean;
}

export interface CreatePeriodRequest {
  thang: number;
  nam: number;
  ngayBatDau: string;
  hanNop: string;
}

export interface CreateCampaignRequest {
  tenDotThu: string;
  maLKT: string;
  ngayBatDau: string;
  hanNop: string;
}

export interface GenerateResultResponse {
  maDT: string;
  soHoTaoMoi: number;
  soHoBoQua: number;
  tongPhatSinh: number;
  tongNoCu: number;
  tongPhaiThu: number;
}

export interface NoticeSummaryResponse {
  maTB: string;
  maDT: string;
  kyThu: string;
  maHGD: string;
  tenHo: string;
  maCanHo: string;
  soCanHo: string;
  ngayLap: string;
  hanNop: string;
  tienPhatSinhKyNay: number;
  noCuTonDong: number;
  tongSoTien: number;
  trangThai: TrangThaiThongBao;
}

export interface NoticeLineResponse {
  loai: 'PHI' | 'NO_KY_TRUOC';
  moTa: string;
  soLuong: number | null;
  donVi?: string | null;
  donGia: number | null;
  thanhTien: number;
  daThanhToan: number | null;
}

export interface NoticePaymentItemResponse {
  maTT: string;
  ngayNop: string;
  hinhThucTT: string;
  soTienGach: number;
  kyThuDuocTru: string;
  phamVi: 'KY_NAY' | 'NO_KY_TRUOC';
  ghiChu: string | null;
}

export interface NoticeDetailResponse {
  thongBao: NoticeSummaryResponse;
  cacDong: NoticeLineResponse[];
  daNopKyNay?: number;
  conNoKyNay?: number;
  tongNoHienTaiHo?: number;
  daTraNoCuSauLap?: number;
  noCuConLaiHienTai?: number;
  lichSuThu?: NoticePaymentItemResponse[];
}

export interface NoticeSearchParams {
  maDT?: string;
  trangThai?: TrangThaiThongBao | '';
  keyword?: string;
  page?: number;
  size?: number;
}

export interface HoInfoResponse {
  maHGD: string;
  tenHo: string;
  trangThai: string;
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
}

export interface HouseholdDebtSummary {
  maHGD: string;
  tenHo: string;
  maCanHo: string;
  soCanHo: string;
  tang: number;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  tongNo: number;
}

export interface DebtLineResponse {
  maKPT: number;
  maTB: string;
  maDT: string;
  kyThu: string;
  tenKhoan: string;
  moTa: string;
  thanhTien: number;
  daThanhToan: number;
  conNo: number;
}

export interface OpenCampaignResponse {
  maDT: string;
  tenDotThu: string;
  kyThu: string;
  hanNop: string;
}

export interface DebtDetailResponse {
  ho: HoInfoResponse;
  tongNo: number;
  cacDong: DebtLineResponse[];
  quyDangMo: OpenCampaignResponse[];
}

export interface PreviewPaymentRequest {
  maHGD: string;
  soTienPhi: number;
}

export interface PaymentLineResponse {
  maKPT: number;
  maTB: string;
  kyThu: string;
  tenKhoan: string;
  moTa: string;
  conNoTruoc: number;
  soTienGach: number;
  conNoSau: number;
}

export interface PaymentPreviewResponse {
  maHGD: string;
  soTienPhi: number;
  tongNoTruoc: number;
  tongNoSau: number;
  cacDong: PaymentLineResponse[];
}

export interface DongGopItem {
  maDT: string;
  soTien: number;
}

export interface CollectPaymentRequest {
  maHGD: string;
  soTienPhi: number;
  dongGop?: DongGopItem[];
  hinhThucTT: HinhThucThanhToan;
  ghiChu?: string;
}

export interface DongGopResponse {
  maDT: string;
  tenDotThu: string;
  soTien: number;
}

export interface PaymentResponse {
  maTT: string;
  maHGD: string;
  soTien: number;
  soTienPhi: number;
  tongDongGop: number;
  hinhThucTT: HinhThucThanhToan;
  ngayNop: string;
  noConLaiSauThu: number;
  cacDong: PaymentLineResponse[];
  dongGop: DongGopResponse[];
}
