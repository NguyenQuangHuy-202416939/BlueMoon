# BlueMoon: Phần mềm quản lý thu phí và dân cư chung cư

## Yêu cầu cài sẵn

- JDK (Temurin) bản 21: chạy backend
- MySQL Server bản 8.0: cơ sở dữ liệu (cổng 3306, user root)
- Node.js bản LTS (20.19 trở lên), tự kèm theo npm: chạy frontend
- Git bản mới: tải code

## Các bước chạy

### 1. Tải code

```
git clone https://github.com/NguyenQuangHuy-202416939/BlueMoon.git
cd BlueMoon
```

### 2. Tạo database

Chạy trong MySQL Workbench 8.0 CE

```sql
DROP DATABASE IF EXISTS BlueMoonDB;
CREATE DATABASE BlueMoonDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Lệnh này dùng cho cả lần đầu lẫn khi muốn reset dữ liệu về ban đầu (tắt backend trước khi reset). Chỉ cần tạo database rỗng, các bảng và dữ liệu mẫu do Flyway tự tạo khi chạy backend.

### 3. Cấu hình mật khẩu

```
cd backend
```

Tạo file .env trong backend y hệt .env.example rồi điền thông tin thật

Mở file .env và điền:

```
DB_PASSWORD=<mật khẩu MySQL root của máy>
JWT_SECRET=<chuỗi ngẫu nhiên, ít nhất 32 ký tự>
```

### 4. Chạy backend

Trong thư mục backend:

Windows cmd:

```
mvnw spring-boot:run
```

PowerShell hoặc terminal VS Code:

```
.\mvnw spring-boot:run
```

Mac/Linux:

```
./mvnw spring-boot:run
```

Thành công khi log có dòng "Started BluemoonApplication". Giữ nguyên cửa sổ này.

### 5. Chạy frontend

Mở terminal mới(= Split Terminal):

Ở thư mục BlueMoon:

```
npm install
npm run dev
```

(npm install chỉ cần chạy lần đầu.)

### 6. Mở ứng dụng

Mở Google Chrome vào http://localhost:5173 và đăng nhập.

## Tài khoản demo (mật khẩu: 123456)

- admin_dung: ADMIN, tạo/khóa tài khoản, cấp lại mật khẩu, ...
- quanly_quynh: Quản lý dân cư, căn hộ, cư dân và biến động, tạm trú/tạm vắng, phương tiện, ...
- ketoan_lan: Kế toán, tạo khoản thu và thông báo, thu phí, thống kê, xuất phiếu PDF, ...
- truongbqt_minh: Trưởng BQT, chỉ xem thống kê, tra cứu và xuất Excel, ...
- cudan_502: Tài khoản chung cho hộ đó, có Mã hộ gia đình gắn vs token lúc đăng nhập, xem các thông tin về phương tiện, thu phí của hộ mình, ...

## Lỗi thường gặp

- Unknown database 'BlueMoonDB': chưa làm bước 2.
- Access denied for user 'root': DB_PASSWORD trong .env sai.
- Báo thiếu hoặc quá ngắn JWT_SECRET: điền chuỗi dài hơn (32 ký tự trở lên).
- Port 8080 already in use: tắt chương trình đang dùng cổng 8080.
- Đăng nhập trên web không được: backend chưa chạy, hoặc frontend không chạy ở cổng 5173.
