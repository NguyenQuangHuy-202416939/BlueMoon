import type { LoaiThu, TrangThaiDotThu, TrangThaiKhoanThu } from './fee';

export interface FeeTypeStatResponse {
  maLKT: string;
  tenLKT: string;
  loaiThu: LoaiThu;
  trangThai: TrangThaiKhoanThu;
  tongPhaiThu: number;
  tongDaThu: number;
  tongConNo: number;
}

export interface PeriodStatResponse {
  maDT: string;
  tenDotThu: string;
  kyThu: string;
  thang: number | null;
  nam: number | null;
  trangThai: TrangThaiDotThu;
  soHoPhatHanh: number;
  soHoConNo: number;
  tongPhaiThu: number;
  tongDaThu: number;
  tongConNo: number;
}

export interface CampaignStatResponse {
  maDT: string;
  tenDotThu: string;
  kyThu: string;
  maLKT: string | null;
  tenLKT: string | null;
  ngayBatDau: string;
  hanNop: string;
  trangThai: TrangThaiDotThu;
  soLuotDongGop: number;
  soHoThamGia: number;
  tongThu: number;
}

export interface RecentPaymentResponse {
  maTT: string;
  maHGD: string;
  tenHo: string;
  soCanHo: string;
  ngayNop: string;
  hinhThucTT: string;
  soTien: number;
  tenNguoiThu: string;
  ghiChu: string | null;
}

export interface StatisticsDashboardResponse {
  tuNgay: string | null;
  denNgay: string | null;
  tongThu: number;
  tongThuPhiBatBuoc: number;
  tongThuDongGop: number;
  tongPhaiThu: number;
  tongNo: number;
  soPhieuThu: number;
  soHoDangO: number;
  soHoConNo: number;
  thuTheoKhoan: FeeTypeStatResponse[];
  theoKy: PeriodStatResponse[];
  theoDotDongGop: CampaignStatResponse[];
  phieuThuGanDay: RecentPaymentResponse[];
}

export interface DebtorHouseholdResponse {
  maHGD: string;
  tenHo: string;
  trangThaiHo: string | null;
  maCanHo: string;
  soCanHo: string;
  tang: number;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  emailChuHo: string | null;
  soKyNo: number;
  cacKyNo: string;
  soKhoanConNo: number;
  hanNopCuNhat: string | null;
  tongNo: number;
}

export interface CampaignDonationResponse {
  maDG: number;
  maDT: string;
  tenDotThu: string;
  maLKT: string | null;
  tenLKT: string | null;
  maHGD: string;
  tenHo: string;
  soCanHo: string;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  soTien: number;
  maTT: string;
  ngayNop: string;
  hinhThucTT: string;
  ghiChu: string | null;
}

export interface DashboardQueryParams {
  tuNgay?: string;
  denNgay?: string;
}

export interface DebtorSearchParams {
  maDT?: string;
  keyword?: string;
  tuNgay?: string;
  denNgay?: string;
}

export interface CampaignDonationParams {
  maDT?: string;
  maLKT?: string;
  keyword?: string;
  tuNgay?: string;
  denNgay?: string;
}
