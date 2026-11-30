USE BlueMoonDB;

SELECT 
    h.MaHGD,
    h.TenHo,
    c.SoCanHo,
    c.DienTich AS DienTich_m2,
    l.DonGia,
    (c.DienTich * l.DonGia) AS ThanhTien
FROM HoGiaDinh h
JOIN CanHo c ON h.MaCanHo = c.MaCanHo
JOIN LoaiKhoanThu l ON l.MaLKT = 'LKT_DV'
WHERE h.TrangThai = 'DANG_O';