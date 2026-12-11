-- Tài khoản Cổng Cư dân gắn theo Hộ gia đình (1 hộ gia đình tối đa 1 tài khoản)
CREATE TABLE TaiKhoanCuDan (
    MaTKCuDan          VARCHAR(20)  PRIMARY KEY,
    MaHGD              VARCHAR(20)  NOT NULL UNIQUE,
    TenDangNhap        VARCHAR(50)  NOT NULL UNIQUE,
    MatKhauHash        VARCHAR(255) NOT NULL,
    TrangThai          VARCHAR(20)  NOT NULL DEFAULT 'HOAT_DONG',
    BatBuocDoiMatKhau  BOOLEAN      NOT NULL DEFAULT TRUE,
    NgayTao            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tkcd_hgd FOREIGN KEY (MaHGD) REFERENCES HoGiaDinh(MaHGD)
);

-- Seed tài khoản cư dân demo cho các hộ gia đình mẫu (mật khẩu demo: 123456)
INSERT IGNORE INTO TaiKhoanCuDan (MaTKCuDan, MaHGD, TenDangNhap, MatKhauHash, TrangThai, BatBuocDoiMatKhau)
SELECT 'TKCD001', MaHGD, 'cudan_501', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD001'
UNION ALL
SELECT 'TKCD002', MaHGD, 'cudan_502', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD002'
UNION ALL
SELECT 'TKCD003', MaHGD, 'cudan_1201', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD003'
UNION ALL
SELECT 'TKCD004', MaHGD, 'cudan_1202', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD004'
UNION ALL
SELECT 'TKCD005', MaHGD, 'cudan_2001', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD005'
UNION ALL
SELECT 'TKCD006', MaHGD, 'cudan_ph01', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD006'
UNION ALL
SELECT 'TKCD007', MaHGD, 'cudan_kiot01', '$2b$10$abcdefghijklmnopqrstuuxD0vCwu/f2ahNVJLL35ZYA2xuiRyPH6', 'HOAT_DONG', FALSE FROM HoGiaDinh WHERE MaHGD = 'HGD007';
