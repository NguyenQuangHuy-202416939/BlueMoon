import type { LoaiThu, TrangThaiDotThu, TrangThaiKhoanThu } from './fee';

export type NhomKhoanThu = 'DOANH_THU_BQT' | 'THU_HO' | 'TU_NGUYEN';

export interface FeeTypeStatResponse {
  maLKT: string;
  tenLKT: string;
  loaiThu: LoaiThu;
  cachTinh: string | null;
  nhomKhoanThu: NhomKhoanThu;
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
  tongDoanhThuBQT: number;
  tongThuHo: number;
  tongThuDongGop: number;
  tongPhaiThu: number;
  tongPhaiThuBQT: number;
  tongPhaiThuHo: number;
  tongNo: number;
  tongNoBQT: number;
  tongNoThuHo: number;
  soPhieuThu: number;
  soHoDangO: number;
  soHoConNo: number;
  thuTheoKhoan: FeeTypeStatResponse[];
  theoKy: PeriodStatResponse[];
  theoDotDongGop: CampaignStatResponse[];
  phieuThuGanDay: RecentPaymentResponse[];
}

export interface DebtorFeeBreakdown {
  maLKT: string;
  tenLKT: string;
  nhomKhoanThu: NhomKhoanThu;
  conNo: number;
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
  cacKhoanNo: string;
  chiTietKhoanNo: DebtorFeeBreakdown[];
  hanNopCuNhat: string | null;
  tongNo: number;
}

export interface MonthlyParkingRevenueResponse {
  maDT: string;
  kyThu: string;
  thang: number | null;
  nam: number | null;
  soXeMayTinhPhi: number;
  soOToTinhPhi: number;
  phaiThuXeMay: number;
  doanhThuXeMay: number;
  phaiThuOTo: number;
  doanhThuOTo: number;
  tongPhaiThu: number;
  tongDoanhThu: number;
  tongConNo: number;
}

export interface ParkingStatsResponse {
  tuNgay: string | null;
  denNgay: string | null;
  tongXeDangGui: number;
  soXeMayDangGui: number;
  soOToDangGui: number;
  soXeNgungGui: number;
  soHoCoXeDangGui: number;
  tongPhaiThuGuiXe: number;
  tongDoanhThuGuiXe: number;
  tongConNoGuiXe: number;
  theoThang: MonthlyParkingRevenueResponse[];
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
