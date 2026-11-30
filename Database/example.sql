USE BlueMoonDB;

-- Tắt kiểm tra khóa ngoại tạm thời để làm sạch dữ liệu cũ nếu chạy lại
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE ChiTietThanhToan;
TRUNCATE TABLE ThanhToan;
TRUNCATE TABLE KhoanPhaiThu;
TRUNCATE TABLE ThongBaoThu;
TRUNCATE TABLE DotThu;
TRUNCATE TABLE LoaiKhoanThu;
TRUNCATE TABLE PhuongTien;
TRUNCATE TABLE TamTruTamVang;
TRUNCATE TABLE BienDongNhanKhau;
TRUNCATE TABLE ThanhVienBQT;
TRUNCATE TABLE NhanKhau_HoGiaDinh;
TRUNCATE TABLE NhanKhau;
TRUNCATE TABLE HoGiaDinh;
TRUNCATE TABLE CanHo;

INSERT INTO CanHo VALUES
('CH0101', 'Kiot-01', 1, 120.00, 'Kiot thương mại', 'CHO_THUE'),
('CH0501', '501', 5, 65.50, 'Căn hộ tiêu chuẩn', 'DANG_O'),
('CH0502', '502', 5, 80.00, 'Căn hộ tiêu chuẩn', 'DANG_O'),
('CH1201', '1201', 12, 70.00, 'Căn hộ tiêu chuẩn', 'DANG_O'),
('CH1202', '1202', 12, 90.00, 'Căn hộ tiêu chuẩn', 'DANG_O'),
('CH2001', '2001', 20, 105.00, 'Căn hộ cao cấp', 'DANG_O'),
('CH2002', '2002', 20, 85.00, 'Căn hộ tiêu chuẩn', 'TRONG'),
('CH3001', 'PH-01', 30, 220.00, 'Penthouse', 'DANG_O');

-- 2. HoGiaDinh
INSERT INTO HoGiaDinh VALUES
('HGD001', 'CH0501', 'Hộ ông Phạm Tuấn Hiếu', '2023-06-15', NULL, 2000000.00, 'DANG_O', 'Hộ gia đình gương mẫu'),
('HGD002', 'CH0502', 'Hộ bà Vũ Kim Thư', '2023-08-01', NULL, 2000000.00, 'DANG_O', 'Gia đình 3 thế hệ'),
('HGD003', 'CH1201', 'Hộ ông Nguyễn Quang Vinh', '2024-01-10', NULL, 1500000.00, 'DANG_O', 'Thanh toán online'),
('HGD004', 'CH1202', 'Hộ bà Hoàng Thúy Hạnh', '2023-11-20', NULL, 2000000.00, 'DANG_O', 'Có ô tô và xe máy'),
('HGD005', 'CH2001', 'Hộ ông Đỗ Thu Hằng', '2024-03-05', NULL, 3000000.00, 'DANG_O', 'Căn hộ góc'),
('HGD006', 'CH3001', 'Hộ ông Phạm Tùng Nghĩa', '2023-07-01', NULL, 5000000.00, 'DANG_O', 'Chủ Penthouse'),
('HGD007', 'CH0101', 'Hộ kinh doanh MiniMart', '2023-09-12', NULL, 5000000.00, 'DANG_O', 'Kiot tầng 1');

-- 3. NhanKhau
INSERT INTO NhanKhau VALUES
('CD0001', 'Phạm Tuấn Hiếu', '1980-05-12', 'Nam', '001080001111', '0912345671', 'tuanhieu@gmail.com'),
('CD0002', 'Nguyễn Thị Hoa', '1983-09-21', 'Nữ', '001183002222', '0912345672', 'thihoa83@gmail.com'),
('CD0003', 'Vũ Kim Thư', '1975-11-03', 'Nữ', '001175003333', '0988776651', 'kimthu_vu@yahoo.com'),
('CD0004', 'Nguyễn Quang Vinh', '1992-02-18', 'Nam', '001092004444', '0977112233', 'vinh.nq@gmail.com'),
('CD0005', 'Hoàng Thúy Hạnh', '1988-10-30', 'Nữ', '001188005555', '0933221100', 'hanhhoang@outlook.com'),
('CD0006', 'Đỗ Thu Hằng', '1985-07-14', 'Nữ', '001185006666', '0944556677', 'hangdo@gmail.com'),
('CD0007', 'Phạm Tùng Nghĩa', '1978-04-25', 'Nam', '001078007777', '0903456789', 'nghiapham@vinabim.vn'),
('CD0008', 'Trần Đình Trọng', '1999-12-05', 'Nam', '001099008888', '0966889900', 'trongtran@gmail.com');

-- 4. NhanKhau_HoGiaDinh
INSERT INTO NhanKhau_HoGiaDinh VALUES
('HGD001', 'CD0001', 'Chủ hộ', TRUE, '2023-06-15', NULL),
('HGD001', 'CD0002', 'Vợ', FALSE, '2023-06-15', NULL),
('HGD002', 'CD0003', 'Chủ hộ', TRUE, '2023-08-01', NULL),
('HGD003', 'CD0004', 'Chủ hộ', TRUE, '2024-01-10', NULL),
('HGD004', 'CD0005', 'Chủ hộ', TRUE, '2023-11-20', NULL),
('HGD005', 'CD0006', 'Chủ hộ', TRUE, '2024-03-05', NULL),
('HGD006', 'CD0007', 'Chủ hộ', TRUE, '2023-07-01', NULL),
('HGD003', 'CD0008', 'Em họ', FALSE, '2024-06-01', NULL);

-- 5. ThanhVienBQT
INSERT INTO ThanhVienBQT VALUES
('BQT001', 'admin_minh', 'hash_pass_001', 'Nguyễn Văn Minh', 'minh.bqt@bluemoon.vn', '0901112233', 'Trưởng ban'),
('BQT002', 'ketoan_lan', 'hash_pass_002', 'Trần Thị Lan', 'lan.ketoan@bluemoon.vn', '0902223344', 'Kế toán'),
('BQT003', 'anninh_dung', 'hash_pass_003', 'Lê Hoàng Dũng', 'dung.anninh@bluemoon.vn', '0903334455', 'Phó ban'),
('BQT004', 'nv_huong', 'hash_pass_004', 'Phạm Thu Hương', 'huong.pt@bluemoon.vn', '0904445566', 'Thủ quỹ'),
('BQT005', 'admin_son', 'hash_pass_005', 'Vũ Hồng Sơn', 'son.vh@bluemoon.vn', '0905556677', 'Kỹ thuật viên'),
('BQT006', 'nv_quynh', 'hash_pass_006', 'Đặng Như Quỳnh', 'quynh.dn@bluemoon.vn', '0906667788', 'Hỗ trợ cư dân'),
('BQT007', 'nv_thanh', 'hash_pass_007', 'Bùi Đức Thành', 'thanh.bd@bluemoon.vn', '0907778899', 'Hỗ trợ cư dân');

-- 6. BienDongNhanKhau
INSERT INTO BienDongNhanKhau VALUES
(1, 'CD0001', 'BQT001', 'CHUYEN_DEN', '2023-06-15', 'Thanh Xuân, Hà Nội', 'Phòng 501 BlueMoon', 'Nhận bàn giao nhà'),
(2, 'CD0003', 'BQT001', 'CHUYEN_DEN', '2023-08-01', 'Đống Đa, Hà Nội', 'Phòng 502 BlueMoon', 'Nhận bàn giao nhà'),
(3, 'CD0004', 'BQT006', 'CHUYEN_DEN', '2024-01-10', 'Cầu Giấy, Hà Nội', 'Phòng 1201 BlueMoon', 'Mua lại căn hộ'),
(4, 'CD0008', 'BQT006', 'NHAP_HO', '2024-06-01', 'TP Nam Định', 'Phòng 1201 BlueMoon', 'Sinh viên ở nhờ nhà anh'),
(5, 'CD0005', 'BQT001', 'CHUYEN_DEN', '2023-11-20', 'Hai Bà Trưng, Hà Nội', 'Phòng 1202 BlueMoon', 'Nhận bàn giao'),
(6, 'CD0006', 'BQT001', 'CHUYEN_DEN', '2024-03-05', 'Hà Đông, Hà Nội', 'Phòng 2001 BlueMoon', 'Dọn về ở'),
(7, 'CD0007', 'BQT001', 'CHUYEN_DEN', '2023-07-01', 'Ba Đình, Hà Nội', 'Phòng 3001 BlueMoon', 'Chuyển về Penthouse');

-- 7. TamTruTamVang
INSERT INTO TamTruTamVang VALUES
(1, 'CD0008', 'TAM_TRU', '2024-06-01', '2025-06-01', 'TP Nam Định', 'Học tập Đại học', 'HIEU_LUC'),
(2, 'CD0004', 'TAM_VANG', '2026-08-01', '2026-10-15', 'Tokyo, Nhật Bản', 'Công tác nước ngoài', 'HET_HAN'),
(3, 'CD0001', 'TAM_VANG', '2026-09-01', '2026-09-10', 'Đà Nẵng', 'Du lịch gia đình', 'HET_HAN'),
(4, 'CD0007', 'TAM_VANG', '2026-11-01', '2026-11-20', 'TP.HCM', 'Công tác chi nhánh', 'HET_HAN'),
(5, 'CD0002', 'TAM_VANG', '2026-11-15', '2026-12-05', 'Quảng Ninh', 'Về quê', 'HIEU_LUC'),
(6, 'CD0005', 'TAM_VANG', '2026-10-10', '2026-10-25', 'Nha Trang', 'Nghỉ dưỡng', 'HET_HAN'),
(7, 'CD0006', 'TAM_VANG', '2026-12-01', '2026-12-15', 'Singapore', 'Hội thảo', 'HIEU_LUC');

-- 8. PhuongTien
INSERT INTO PhuongTien VALUES
('PT001', 'HGD001', '29B1-123.45', 'XE_MAY', '2023-06-20', '2023-07-01', NULL, 'DANG_GUI'),
('PT002', 'HGD001', '29A-678.90', 'O_TO', '2023-06-20', '2023-07-01', NULL, 'DANG_GUI'),
('PT003', 'HGD002', '29B2-345.67', 'XE_MAY', '2023-08-05', '2023-08-10', NULL, 'DANG_GUI'),
('PT004', 'HGD003', '29B1-888.88', 'XE_MAY', '2024-01-15', '2024-02-01', NULL, 'DANG_GUI'),
('PT005', 'HGD004', '29A-999.11', 'O_TO', '2023-11-25', '2023-12-01', NULL, 'DANG_GUI'),
('PT006', 'HGD004', '29B3-456.78', 'XE_MAY', '2023-11-25', '2023-12-01', NULL, 'DANG_GUI'),
('PT007', 'HGD005', '30E-222.33', 'O_TO', '2024-03-10', '2024-03-15', NULL, 'DANG_GUI'),
('PT008', 'HGD006', '30G-777.77', 'O_TO', '2023-07-05', '2023-07-10', NULL, 'DANG_GUI');

-- 9. LoaiKhoanThu
INSERT INTO LoaiKhoanThu VALUES
('LKT_DV', 'Phí dịch vụ chung cư', 'BAT_BUOC', 'THEO_DIEN_TICH', 10000.00, 'HANG_THANG', 'Tính theo diện tích m2 sở hữu'),
('LKT_QL', 'Phí quản lý vận hành', 'BAT_BUOC', 'THEO_DIEN_TICH', 7000.00, 'HANG_THANG', 'Phí quản lý chung cư'),
('LKT_XEMAY', 'Phí gửi xe máy', 'BAT_BUOC', 'THEO_PHUONG_TIEN', 70000.00, 'HANG_THANG', '70.000 đồng/xe/tháng'),
('LKT_OTO', 'Phí gửi ô tô', 'BAT_BUOC', 'THEO_PHUONG_TIEN', 1200000.00, 'HANG_THANG', '1.200.000 đồng/xe/tháng'),
('LKT_NGHEO', 'Quỹ vì người nghèo', 'TU_NGUYEN', 'TU_NGUYEN', 0.00, 'THEO_DOT', 'Vận động tự nguyện'),
('LKT_BIENDAO', 'Quỹ biển đảo Việt Nam', 'TU_NGUYEN', 'TU_NGUYEN', 0.00, 'THEO_DOT', 'Vận động biển đảo'),
('LKT_TUTHIENTRE', 'Quỹ bảo trợ trẻ em', 'TU_NGUYEN', 'TU_NGUYEN', 0.00, 'THEO_DOT', 'Bảo trợ trẻ em'),
('LKT_DIENNUOC', 'Tiền điện nước thu hộ', 'BAT_BUOC', 'THEO_CHI_SO', 0.00, 'HANG_THANG', 'Thu hộ theo chỉ số');

-- 10. DotThu
INSERT INTO DotThu VALUES
('DT202609', 'Đợt thu phí tháng 09/2026', '09/2026', '2026-09-01', '2026-09-20', 'DA_KHOA', 'BQT002'),
('DT202610', 'Đợt thu phí tháng 10/2026', '10/2026', '2026-10-01', '2026-10-20', 'DA_KHOA', 'BQT002'),
('DT202611', 'Đợt thu phí tháng 11/2026', '11/2026', '2026-11-01', '2026-11-20', 'DANG_MO', 'BQT002'),
('DT202612', 'Đợt thu phí tháng 12/2026', '12/2026', '2026-12-01', '2026-12-20', 'CHUA_MO', 'BQT002'),
('DT_QUY_BAO25', 'Vận động cứu trợ bão lũ', 'Đợt 1/2026', '2026-10-05', '2026-10-31', 'DA_KHOA', 'BQT001'),
('DT_QUY_TET27', 'Quà Tết nghĩa tình', 'Đợt 2/2026', '2026-11-15', '2026-12-31', 'DANG_MO', 'BQT001'),
('DT202608', 'Đợt thu phí tháng 08/2026', '08/2026', '2026-08-01', '2026-08-20', 'DA_KHOA', 'BQT002');

-- 11. ThongBaoThu
INSERT INTO ThongBaoThu VALUES
('TB_10_HGD001', 'DT202610', 'HGD001', '2026-10-01', '2026-10-20', 2483500.00, 0.00, 2483500.00, 'DA_THANH_TOAN', 'BQT002'),
('TB_10_HGD002', 'DT202610', 'HGD002', '2026-10-01', '2026-10-20', 1530000.00, 0.00, 1530000.00, 'CON_THIEU', 'BQT002'),
('TB_10_HGD003', 'DT202610', 'HGD003', '2026-10-01', '2026-10-20', 1360000.00, 0.00, 1360000.00, 'DA_THANH_TOAN', 'BQT002'),
('TB_11_HGD001', 'DT202611', 'HGD001', '2026-11-01', '2026-11-20', 2483500.00, 0.00, 2483500.00, 'DA_THANH_TOAN', 'BQT002'),
('TB_11_HGD002', 'DT202611', 'HGD002', '2026-11-01', '2026-11-20', 1430000.00, 730000.00, 2160000.00, 'CHUA_THANH_TOAN', 'BQT002'),
('TB_11_HGD003', 'DT202611', 'HGD003', '2026-11-01', '2026-11-20', 1260000.00, 0.00, 1260000.00, 'CHUA_THANH_TOAN', 'BQT002'),
('TB_11_HGD004', 'DT202611', 'HGD004', '2026-11-01', '2026-11-20', 2870000.00, 0.00, 2870000.00, 'CHUA_THANH_TOAN', 'BQT002'),
('TB_11_HGD006', 'DT202611', 'HGD006', '2026-11-01', '2026-11-20', 5040000.00, 0.00, 5040000.00, 'DA_THANH_TOAN', 'BQT002');

-- 12. KhoanPhaiThu
INSERT INTO KhoanPhaiThu VALUES
(1, 'TB_10_HGD001', 'LKT_DV', NULL, 65.50, 10000.00, NULL, NULL, 655000.00, 655000.00, 'DA_NOP', 'Phí dịch vụ căn 65.5m2'),
(2, 'TB_10_HGD001', 'LKT_QL', NULL, 65.50, 7000.00, NULL, NULL, 458500.00, 458500.00, 'DA_NOP', 'Phí quản lý'),
(3, 'TB_10_HGD001', 'LKT_XEMAY', 'PT001', 1.00, 70000.00, NULL, NULL, 70000.00, 70000.00, 'DA_NOP', 'Phí xe máy 29B1-123.45'),
(4, 'TB_10_HGD001', 'LKT_OTO', 'PT002', 1.00, 1200000.00, NULL, NULL, 1200000.00, 1200000.00, 'DA_NOP', 'Phí ô tô 29A-678.90'),
(5, 'TB_10_HGD001', 'LKT_NGHEO', NULL, 1.00, 100000.00, NULL, NULL, 100000.00, 100000.00, 'DA_NOP', 'Ủng hộ người nghèo'),
(6, 'TB_10_HGD002', 'LKT_DV', NULL, 80.00, 10000.00, NULL, NULL, 800000.00, 800000.00, 'DA_NOP', 'Phí dịch vụ 80m2'),
(7, 'TB_10_HGD002', 'LKT_QL', NULL, 80.00, 7000.00, NULL, NULL, 560000.00, 0.00, 'CHUA_NOP', 'Chưa đóng phí quản lý T10'),
(8, 'TB_10_HGD002', 'LKT_XEMAY', 'PT003', 1.00, 70000.00, NULL, NULL, 70000.00, 0.00, 'CHUA_NOP', 'Chưa đóng phí xe máy'),
(9, 'TB_10_HGD002', 'LKT_NGHEO', NULL, 1.00, 100000.00, NULL, NULL, 100000.00, 0.00, 'CHUA_NOP', 'Ủng hộ quỹ người nghèo'),
(10, 'TB_11_HGD001', 'LKT_DV', NULL, 65.50, 10000.00, NULL, NULL, 655000.00, 655000.00, 'DA_NOP', 'Phí dịch vụ T11'),
(11, 'TB_11_HGD001', 'LKT_QL', NULL, 65.50, 7000.00, NULL, NULL, 458500.00, 458500.00, 'DA_NOP', 'Phí quản lý T11'),
(12, 'TB_11_HGD001', 'LKT_XEMAY', 'PT001', 1.00, 70000.00, NULL, NULL, 70000.00, 70000.00, 'DA_NOP', 'Xe máy T11'),
(13, 'TB_11_HGD001', 'LKT_OTO', 'PT002', 1.00, 1200000.00, NULL, NULL, 1200000.00, 1200000.00, 'DA_NOP', 'Ô tô T11'),
(14, 'TB_11_HGD001', 'LKT_BIENDAO', NULL, 1.00, 100000.00, NULL, NULL, 100000.00, 100000.00, 'DA_NOP', 'Quỹ biển đảo T11');

-- 13. ThanhToan
INSERT INTO ThanhToan VALUES
('TT20261010_01', 'HGD001', 'BQT004', '2026-10-10 09:30:00', 2483500.00, 'Chuyển khoản', '2026-10-10 10:00:00', 'Thanh toán trọn gói T10'),
('TT20261012_01', 'HGD002', 'BQT004', '2026-10-12 14:15:00', 500000.00, 'Tiền mặt', '2026-10-12 14:30:00', 'Trả góp đợt 1 T10'),
('TT20261018_01', 'HGD002', 'BQT004', '2026-10-18 16:45:00', 300000.00, 'Tiền mặt', '2026-10-18 17:00:00', 'Trả góp đợt 2 T10'),
('TT20261015_01', 'HGD003', 'BQT004', '2026-10-15 08:20:00', 1360000.00, 'Chuyển khoản', '2026-10-15 09:00:00', 'Chuyển khoản ngân hàng'),
('TT20261108_01', 'HGD001', 'BQT004', '2026-11-08 10:10:00', 2483500.00, 'Chuyển khoản', '2026-11-08 10:30:00', 'Thanh toán phí T11'),
('TT20261110_01', 'HGD006', 'BQT004', '2026-11-10 15:00:00', 5040000.00, 'Chuyển khoản', '2026-11-10 15:30:00', 'Thanh toán Penthouse T11'),
('TT20261112_01', 'HGD002', 'BQT004', '2026-11-12 11:20:00', 200000.00, 'Tiền mặt', '2026-11-12 11:45:00', 'Nộp thêm trừ nợ cũ');

-- 14. ChiTietThanhToan
INSERT INTO ChiTietThanhToan VALUES
('TT20261010_01', 1, 655000.00),
('TT20261010_01', 2, 458500.00),
('TT20261010_01', 3, 70000.00),
('TT20261010_01', 4, 1200000.00),
('TT20261010_01', 5, 100000.00),
('TT20261012_01', 6, 500000.00),
('TT20261018_01', 6, 300000.00),
('TT20261108_01', 10, 655000.00),
('TT20261108_01', 11, 458500.00),
('TT20261108_01', 12, 70000.00),
('TT20261108_01', 13, 1200000.00),
('TT20261108_01', 14, 100000.00);

SET FOREIGN_KEY_CHECKS = 1;

