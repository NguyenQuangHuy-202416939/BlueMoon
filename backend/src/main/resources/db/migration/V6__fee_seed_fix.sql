-- V6: Vá dữ liệu seed (V2) cho khớp đề và khớp cách tính nợ của module fee. Không đổi cấu trúc bảng.
-- 1. Quỹ tự nguyện không phải "phải thu": bỏ dòng quỹ khỏi KhoanPhaiThu và ChiTietThanhToan,
--    trừ phần quỹ khỏi ThanhToan.SoTien. (Tiền góp seed sẽ nạp lại vào bảng DongGop ở migration của #14.)
-- 2. Bổ sung dòng chi tiết cho thông báo thiếu, bổ sung chi tiết cho phiếu thu thiếu.
-- 3. Sửa nợ cũ và tính lại tổng tiền của 8 thông báo seed theo các dòng chi tiết.
-- 4. Gắn quỹ cho đợt đóng góp seed; ngừng các loại khoản thu của v2.0.

-- ===== 1. Bỏ quỹ tự nguyện khỏi phần "phải thu" =====
UPDATE ThanhToan t
JOIN (
    SELECT ct.MaTT, SUM(ct.SoTienTra) AS TienQuy
    FROM ChiTietThanhToan ct
    JOIN KhoanPhaiThu k ON k.MaKPT = ct.MaKPT
    JOIN LoaiKhoanThu l ON l.MaLKT = k.MaLKT
    WHERE l.LoaiThu = 'TU_NGUYEN'
    GROUP BY ct.MaTT
) q ON q.MaTT = t.MaTT
SET t.SoTien = t.SoTien - q.TienQuy;

DELETE ct FROM ChiTietThanhToan ct
JOIN KhoanPhaiThu k ON k.MaKPT = ct.MaKPT
JOIN LoaiKhoanThu l ON l.MaLKT = k.MaLKT
WHERE l.LoaiThu = 'TU_NGUYEN';

DELETE k FROM KhoanPhaiThu k
JOIN LoaiKhoanThu l ON l.MaLKT = k.MaLKT
WHERE l.LoaiThu = 'TU_NGUYEN';

-- Hai phiếu thu này chưa có chi tiết trong seed nhưng số tiền đã gồm 100.000 quỹ
UPDATE ThanhToan SET SoTien = 1260000.00 WHERE MaTT = 'TT20261015_01';  -- HGD003 tháng 10
UPDATE ThanhToan SET SoTien = 4940000.00 WHERE MaTT = 'TT20261110_01';  -- HGD006 tháng 11

-- ===== 2. Bổ sung dòng KhoanPhaiThu còn thiếu (không chỉ định MaKPT, để AUTO_INCREMENT tự sinh) =====
INSERT INTO KhoanPhaiThu (MaTB, MaLKT, MaPhuongTien, SoLuong, DonGia, ThanhTien, DaThanhToan, TrangThai, MoTa) VALUES
-- TB_10_HGD003: căn 70 m2, đã đóng đủ
('TB_10_HGD003', 'LKT_DV',    NULL,    70.00, 10000.00,  700000.00,  700000.00, 'DA_NOP',   'Phí dịch vụ T10'),
('TB_10_HGD003', 'LKT_QL',    NULL,    70.00,  7000.00,  490000.00,  490000.00, 'DA_NOP',   'Phí quản lý T10'),
('TB_10_HGD003', 'LKT_XEMAY', 'PT004',  1.00, 70000.00,   70000.00,   70000.00, 'DA_NOP',   'Xe máy T10'),
-- TB_11_HGD002: căn 80 m2, chưa đóng
('TB_11_HGD002', 'LKT_DV',    NULL,    80.00, 10000.00,  800000.00,       0.00, 'CHUA_NOP', 'Phí dịch vụ T11'),
('TB_11_HGD002', 'LKT_QL',    NULL,    80.00,  7000.00,  560000.00,       0.00, 'CHUA_NOP', 'Phí quản lý T11'),
('TB_11_HGD002', 'LKT_XEMAY', 'PT003',  1.00, 70000.00,   70000.00,       0.00, 'CHUA_NOP', 'Xe máy T11'),
-- TB_11_HGD003: căn 70 m2, chưa đóng
('TB_11_HGD003', 'LKT_DV',    NULL,    70.00, 10000.00,  700000.00,       0.00, 'CHUA_NOP', 'Phí dịch vụ T11'),
('TB_11_HGD003', 'LKT_QL',    NULL,    70.00,  7000.00,  490000.00,       0.00, 'CHUA_NOP', 'Phí quản lý T11'),
('TB_11_HGD003', 'LKT_XEMAY', 'PT004',  1.00, 70000.00,   70000.00,       0.00, 'CHUA_NOP', 'Xe máy T11'),
-- TB_11_HGD004: căn 90 m2, chưa đóng (seed cũ ghi 2.870.000, đúng theo dòng là 2.800.000)
('TB_11_HGD004', 'LKT_DV',    NULL,    90.00, 10000.00,  900000.00,       0.00, 'CHUA_NOP', 'Phí dịch vụ T11'),
('TB_11_HGD004', 'LKT_QL',    NULL,    90.00,  7000.00,  630000.00,       0.00, 'CHUA_NOP', 'Phí quản lý T11'),
('TB_11_HGD004', 'LKT_OTO',   'PT005',  1.00, 1200000.00, 1200000.00,     0.00, 'CHUA_NOP', 'Ô tô T11'),
('TB_11_HGD004', 'LKT_XEMAY', 'PT006',  1.00, 70000.00,   70000.00,       0.00, 'CHUA_NOP', 'Xe máy T11'),
-- TB_11_HGD006: căn 220 m2, đã đóng đủ
('TB_11_HGD006', 'LKT_DV',    NULL,   220.00, 10000.00, 2200000.00, 2200000.00, 'DA_NOP',  'Phí dịch vụ T11'),
('TB_11_HGD006', 'LKT_QL',    NULL,   220.00,  7000.00, 1540000.00, 1540000.00, 'DA_NOP',  'Phí quản lý T11'),
('TB_11_HGD006', 'LKT_OTO',   'PT008',  1.00, 1200000.00, 1200000.00, 1200000.00, 'DA_NOP', 'Ô tô T11');

-- ===== 3. Bổ sung ChiTietThanhToan cho các phiếu thu thiếu =====
-- Hai phiếu thu đủ tiền: mỗi dòng của thông báo trả đủ ThanhTien
INSERT INTO ChiTietThanhToan (MaTT, MaKPT, SoTienTra)
SELECT 'TT20261015_01', k.MaKPT, k.ThanhTien FROM KhoanPhaiThu k WHERE k.MaTB = 'TB_10_HGD003';

INSERT INTO ChiTietThanhToan (MaTT, MaKPT, SoTienTra)
SELECT 'TT20261110_01', k.MaKPT, k.ThanhTien FROM KhoanPhaiThu k WHERE k.MaTB = 'TB_11_HGD006';

-- HGD002 nộp thêm 200.000 "trừ nợ cũ" ngày 12/11: theo quy tắc, trừ nợ cũ nhất trước.
-- Nợ cũ nhất còn lại là phí quản lý tháng 10 (phí dịch vụ tháng 10 đã đóng đủ).
INSERT INTO ChiTietThanhToan (MaTT, MaKPT, SoTienTra)
SELECT 'TT20261112_01', k.MaKPT, 200000.00 FROM KhoanPhaiThu k
WHERE k.MaTB = 'TB_10_HGD002' AND k.MaLKT = 'LKT_QL';

UPDATE KhoanPhaiThu SET DaThanhToan = 200000.00
WHERE MaTB = 'TB_10_HGD002' AND MaLKT = 'LKT_QL';   -- đóng một phần, TrangThai vẫn CHUA_NOP

-- ===== 4. Sửa nợ cũ và tính lại tổng tiền các thông báo seed =====
-- Nợ cũ lúc lập thông báo T11 của HGD002 = phí quản lý + xe máy tháng 10 = 630.000 (bỏ 100.000 quỹ)
UPDATE ThongBaoThu SET NoCuTonDong = 630000.00 WHERE MaTB = 'TB_11_HGD002';

UPDATE ThongBaoThu t
SET t.TienPhatSinhKyNay = (SELECT COALESCE(SUM(k.ThanhTien), 0) FROM KhoanPhaiThu k WHERE k.MaTB = t.MaTB)
WHERE t.MaTB IN ('TB_10_HGD001', 'TB_10_HGD002', 'TB_10_HGD003',
                 'TB_11_HGD001', 'TB_11_HGD002', 'TB_11_HGD003', 'TB_11_HGD004', 'TB_11_HGD006');

UPDATE ThongBaoThu SET TongSoTien = TienPhatSinhKyNay + NoCuTonDong
WHERE MaTB IN ('TB_10_HGD001', 'TB_10_HGD002', 'TB_10_HGD003',
               'TB_11_HGD001', 'TB_11_HGD002', 'TB_11_HGD003', 'TB_11_HGD004', 'TB_11_HGD006');

-- ===== 5. Đợt đóng góp seed gắn quỹ (giả định, sửa được); ngừng loại khoản thu v2.0 =====
UPDATE DotThu SET MaLKT = 'LKT_NGHEO' WHERE MaDT IN ('DT_QUY_BAO25', 'DT_QUY_TET27');

UPDATE LoaiKhoanThu SET TrangThai = 'NGUNG'
WHERE MaLKT IN ('LKT_XEMAY', 'LKT_OTO', 'LKT_DIENNUOC');