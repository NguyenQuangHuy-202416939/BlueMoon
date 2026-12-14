# Tài liệu Đặc tả API — BlueMoon Backend

Tài liệu này được tổng hợp trực tiếp từ mã nguồn `BlueMoon/backend/src` nhằm phục vụ việc tích hợp phía **BlueMoon-Frontend**.

- **Base URL mặc định (dev):** `http://localhost:8080`
- **Prefix API:** `/api`
- **Content-Type:** `application/json` (UTF-8)

---

## 1. Cấu hình CORS & Bảo mật (`SecurityConfig`)

Cấu hình trong `com.bluemoon.common.security.SecurityConfig`:

- **Session:** `STATELESS` (không dùng session/cookie; CSRF đã tắt `csrf.disable()`).
- **CORS (`CorsConfigurationSource`):**
  - **Đường dẫn áp dụng:** `/api/**`
  - **Allowed Origins:** `${app.cors.allowed-origin:http://localhost:5173}` (mặc định `http://localhost:5173`)
  - **Allowed Methods:** `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
  - **Allowed Headers:** `Authorization`, `Content-Type`
- **Phân quyền truy cập:**
  - `POST /api/auth/login` — Công khai (`permitAll`)
  - `/api/admin/**` — Chỉ dành cho vai trò `ADMIN` (`hasRole("ADMIN")`)
  - `GET /api/apartments/**`, `GET /api/residents/**`, `GET /api/temporary-residences/**` — Dành cho `QUAN_LY_DAN_CU` và `TRUONG_BQT`
  - `POST`/`PUT`/`PATCH`/`DELETE` trên `/api/apartments/**`, `/api/residents/**`, `/api/temporary-residences/**` — Chỉ dành cho `QUAN_LY_DAN_CU`
  - `GET /api/fees/**`, `GET /api/payments/**`, `GET /api/statistics/**` — Dành cho `KE_TOAN` và `TRUONG_BQT`
  - `POST`/`PUT`/`PATCH`/`DELETE` trên `/api/fees/**`, `/api/payments/**`, `/api/statistics/**` — Chỉ dành cho `KE_TOAN`
  - Tất cả các endpoint còn lại — Yêu cầu đã xác thực (`authenticated`)

---

## 2. Cơ chế xác thực JWT (`JwtService`, `JwtAuthFilter`)

- **Header xác thực:**
  ```http
  Authorization: Bearer <token>
  ```
- **Thuật toán ký:** HMAC-SHA (khởi tạo từ `${app.jwt.secret}` qua `Keys.hmacShaKeyFor`).
- **Thời hạn token (`app.jwt.expiration-ms`):** `5400000` ms (**1 giờ 30 phút**).
- **Claims trong JWT:**
  - `sub`: `tenDangNhap` (username của tài khoản)
  - `iat`: Thời điểm phát hành token
  - `exp`: Thời điểm hết hạn (`iat + 5400000 ms`)
- **Luồng xử lý mỗi request (`JwtAuthFilter`):**
  1. Đọc header `Authorization`. Nếu có tiền tố `Bearer `, tách lấy chuỗi token.
  2. Xác thực chữ ký và hạn sử dụng qua `JwtService.extractUsername(token)`.
  3. Tải lại thông tin người dùng từ database (`CustomUserDetailsService`) theo `tenDangNhap`.
  4. Kiểm tra trạng thái tài khoản (`user.isEnabled()` — chỉ hợp lệ khi `trangThai != BI_KHOA`). Nếu tài khoản đã bị khóa hoặc bị xóa, request không được cấp quyền (trả về `401`).
  5. Gán `ROLE_<vaiTro>` vào `SecurityContextHolder`.

---

## 3. Cấu trúc phản hồi lỗi chuẩn (`ApiError`)

Các lỗi bảo mật (`SecurityErrorWriter`) và lỗi ứng dụng (`GlobalExceptionHandler`) đều trả về JSON theo cấu trúc:

```json
{
  "status": 400,
  "message": "Thông báo lỗi chi tiết",
  "timestamp": "2026-12-04T20:15:00.123456"
}
```

| HTTP Status | Ý nghĩa | Thông báo mặc định / ví dụ |
| :--- | :--- | :--- |
| `400 Bad Request` | Dữ liệu đầu vào không hợp lệ (Validation) hoặc lỗi nghiệp vụ (`BusinessException`) | `"Mật khẩu cũ không đúng"`, `"Tên đăng nhập đã tồn tại"`, ... |
| `401 Unauthorized` | Chưa đăng nhập, token không hợp lệ/hết hạn, sai thông tin đăng nhập hoặc tài khoản bị khóa | `"Chưa đăng nhập hoặc phiên đã hết hạn"` hoặc `"Sai tên đăng nhập hoặc mật khẩu"` |
| `403 Forbidden` | Đã đăng nhập nhưng không đủ quyền (ví dụ gọi `/api/admin/**` khi không phải `ADMIN`) | `"Bạn không có quyền thực hiện thao tác này"` |
| `404 Not Found` | Không tìm thấy tài nguyên | `"Không tìm thấy tài khoản"` |

---

## 4. Kiểu dữ liệu & Enums (`Entity`)

### 4.1. `VaiTro`
| Giá trị | Mô tả |
| :--- | :--- |
| `ADMIN` | Quản trị viên hệ thống (có quyền truy cập `/api/admin/**`) |
| `TRUONG_BQT` | Trưởng Ban Quản trị |
| `KE_TOAN` | Kế toán |
| `QUAN_LY_DAN_CU` | Quản lý dân cư |

### 4.2. `TrangThaiTaiKhoan`
| Giá trị | Mô tả |
| :--- | :--- |
| `HOAT_DONG` | Tài khoản đang hoạt động bình thường |
| `BI_KHOA` | Tài khoản bị khóa (không thể đăng nhập hoặc dùng JWT cũ) |

### 4.3. Entity `ThanhVienBQT` (bảng `ThanhVienBQT`)
| Trường | Kiểu Java | Ràng buộc DB |
| :--- | :--- | :--- |
| `maTV` | `String` | Primary Key, tối đa 20 ký tự (tự sinh dạng `BQT001`, `BQT002`, ...) |
| `tenDangNhap` | `String` | `NOT NULL`, `UNIQUE`, tối đa 50 ký tự |
| `matKhauHash` | `String` | `NOT NULL`, mã hóa BCrypt (không bao giờ trả về qua API) |
| `hoTen` | `String` | `NOT NULL`, tối đa 100 ký tự |
| `email` | `String` | Nullable, tối đa 100 ký tự |
| `soDienThoai` | `String` | Nullable, tối đa 15 ký tự |
| `vaiTro` | `VaiTro` | `NOT NULL`, lưu dạng chuỗi |
| `trangThai` | `TrangThaiTaiKhoan` | `NOT NULL`, lưu dạng chuỗi |
| `batBuocDoiMatKhau` | `boolean` | `NOT NULL` |
| `ngayTao` | `LocalDateTime` | `NOT NULL`, do DB tự sinh |

---

## 5. Danh sách API Endpoints

| Nhóm | Method | Endpoint | Quyền yêu cầu | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| Auth | `POST` | `/api/auth/login` | Công khai | Đăng nhập, nhận JWT token |
| Cá nhân (`/api/me`) | `GET` | `/api/me` | Đã đăng nhập | Lấy thông tin tài khoản hiện tại |
| Cá nhân (`/api/me`) | `PUT` | `/api/me/password` | Đã đăng nhập | Đổi mật khẩu của bản thân |
| Quản trị (`/api/admin`) | `GET` | `/api/admin/accounts` | `ADMIN` | Lấy danh sách toàn bộ tài khoản BQT |
| Quản trị (`/api/admin`) | `POST` | `/api/admin/accounts` | `ADMIN` | Tạo tài khoản BQT mới |
| Quản trị (`/api/admin`) | `PATCH` | `/api/admin/accounts/{maTV}/lock` | `ADMIN` | Khóa hoặc mở khóa tài khoản |
| Quản trị (`/api/admin`) | `POST` | `/api/admin/accounts/{maTV}/reset-password` | `ADMIN` | Đặt lại mật khẩu tạm thời cho tài khoản |
| Căn hộ (`/api/apartments`) | `GET` | `/api/apartments` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Tìm kiếm / lọc danh sách căn hộ |
| Căn hộ (`/api/apartments`) | `GET` | `/api/apartments/{maCanHo}` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Xem chi tiết căn hộ, hộ gia đình và nhân khẩu |
| Căn hộ (`/api/apartments`) | `POST` | `/api/apartments` | `QUAN_LY_DAN_CU` | Thêm căn hộ mới (`soCanHo` duy nhất) |
| Căn hộ (`/api/apartments`) | `PUT` | `/api/apartments/{maCanHo}` | `QUAN_LY_DAN_CU` | Cập nhật thông tin căn hộ |
| Căn hộ (`/api/apartments`) | `PATCH` | `/api/apartments/{maCanHo}/status` | `QUAN_LY_DAN_CU` | Đổi trạng thái căn hộ (`DANG_O`, `TRONG`, `CHO_THUE`, `NGUNG_SU_DUNG`) |
| Cư dân (`/api/residents`) | `GET` | `/api/residents` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Tìm kiếm / lọc danh sách nhân khẩu |
| Cư dân (`/api/residents`) | `GET` | `/api/residents/{maCuDan}` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Xem chi tiết nhân khẩu |
| Cư dân (`/api/residents`) | `POST` | `/api/residents` | `QUAN_LY_DAN_CU` | Thêm nhân khẩu mới (tùy chọn xếp căn hộ ngay) |
| Cư dân (`/api/residents`) | `PUT` | `/api/residents/{maCuDan}` | `QUAN_LY_DAN_CU` | Cập nhật thông tin cá nhân nhân khẩu |
| Biến động (`/api/residents`) | `POST` | `/api/residents/movements` | `QUAN_LY_DAN_CU` | Ghi nhận biến động (`CHUYEN_DEN`, `CHUYEN_DI`, `DOI_CHU_HO`) |
| Biến động (`/api/residents`) | `GET` | `/api/residents/movements` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Xem lịch sử biến động toàn bộ hoặc theo `maCuDan` |
| Cư dân (`/api/residents`) | `GET` | `/api/residents/export` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Xuất danh sách cư dân ra tệp Excel (`.xlsx`) |
| Tạm trú/vắng (`/api/temporary-residences`) | `GET` | `/api/temporary-residences` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Tra cứu danh sách phiếu tạm trú / tạm vắng |
| Tạm trú/vắng (`/api/temporary-residences`) | `POST` | `/api/temporary-residences` | `QUAN_LY_DAN_CU` | Lập phiếu tạm trú / tạm vắng mới |
| Tạm trú/vắng (`/api/temporary-residences`) | `PATCH` | `/api/temporary-residences/{maKhaiBao}/status` | `QUAN_LY_DAN_CU` | Cập nhật trạng thái phiếu (`HIEU_LUC`, `HET_HAN`, `DA_HUY`) |
| Tạm trú/vắng (`/api/temporary-residences`) | `PATCH` | `/api/temporary-residences/{maKhaiBao}/end-date` | `QUAN_LY_DAN_CU` | Cập nhật ngày kết thúc phiếu tạm trú / tạm vắng |
| Tạm trú/vắng (`/api/temporary-residences`) | `GET` | `/api/temporary-residences/export` | `QUAN_LY_DAN_CU`, `TRUONG_BQT` | Xuất danh sách tạm trú / tạm vắng ra tệp Excel (`.xlsx`) |
| Khoản thu (`/api/fees`) | `GET` | `/api/fees/types` | `KE_TOAN`, `TRUONG_BQT` | Danh sách loại khoản thu bắt buộc & tự nguyện |
| Khoản thu (`/api/fees`) | `PUT` | `/api/fees/types/{maLKT}/price` | `KE_TOAN` | Cập nhật đơn giá khoản thu bắt buộc |
| Khoản thu (`/api/fees`) | `POST` | `/api/fees/types` | `KE_TOAN` | Tạo quỹ đóng góp tự nguyện mới |
| Đợt thu (`/api/fees`) | `GET` | `/api/fees/periods` | `KE_TOAN`, `TRUONG_BQT` | Danh sách các kỳ thu phí hàng tháng |
| Đợt thu (`/api/fees`) | `POST` | `/api/fees/periods` | `KE_TOAN` | Mở kỳ thu phí hàng tháng mới |
| Đợt thu (`/api/fees`) | `POST` | `/api/fees/periods/{maDT}/preview` | `KE_TOAN` | Xem trước kết quả phát hành thông báo phí tháng |
| Đợt thu (`/api/fees`) | `POST` | `/api/fees/periods/{maDT}/generate` | `KE_TOAN` | Phát hành thông báo phí tháng cho toàn bộ hộ đang ở |
| Đợt đóng góp (`/api/fees`) | `GET` | `/api/fees/campaigns` | `KE_TOAN`, `TRUONG_BQT` | Danh sách các đợt vận động đóng góp tự nguyện |
| Đợt đóng góp (`/api/fees`) | `POST` | `/api/fees/campaigns` | `KE_TOAN` | Tạo đợt vận động đóng góp tự nguyện |
| Thông báo (`/api/fees`) | `GET` | `/api/fees/notices` | `KE_TOAN`, `TRUONG_BQT` | Tìm kiếm / phân trang danh sách thông báo thu phí |
| Thông báo (`/api/fees`) | `GET` | `/api/fees/notices/{maTB}` | `KE_TOAN`, `TRUONG_BQT` | Xem chi tiết các dòng của thông báo thu phí |
| Thu phí (`/api/payments`) | `GET` | `/api/payments/households` | `KE_TOAN`, `TRUONG_BQT` | Tra cứu danh sách hộ đang ở kèm tổng dư nợ |
| Thu phí (`/api/payments`) | `GET` | `/api/payments/households/{maHGD}/debt` | `KE_TOAN`, `TRUONG_BQT` | Xem chi tiết công nợ từng dòng của hộ (kể cả hộ đã chuyển đi) |
| Thu phí (`/api/payments`) | `POST` | `/api/payments/preview` | `KE_TOAN` | Xem trước phương án gạch nợ tự động theo kỳ cũ nhất |
| Thu phí (`/api/payments`) | `POST` | `/api/payments` | `KE_TOAN` | Thu tiền gạch nợ phí bắt buộc kết hợp đóng góp tự nguyện |
| Thu phí (`/api/payments`) | `GET` | `/api/payments/{maTT}/receipt` | `KE_TOAN`, `TRUONG_BQT` | Xuất phiếu thu PDF (khổ A5) theo mã phiếu thu |
| Thống kê (`/api/statistics`) | `GET` | `/api/statistics/dashboard` | `KE_TOAN`, `TRUONG_BQT` | Dashboard tổng thu, tổng nợ, thu theo khoản, kỳ thu, đợt quỹ & phiếu thu gần đây |
| Thống kê (`/api/statistics`) | `GET` | `/api/statistics/debtors` | `KE_TOAN`, `TRUONG_BQT` | Danh sách toàn bộ hộ gia đình còn nợ (hỗ trợ lọc `maDT`, `keyword`) |
| Thống kê (`/api/statistics`) | `GET` | `/api/statistics/debtors/export` | `KE_TOAN`, `TRUONG_BQT` | Xuất danh sách hộ còn nợ ra tệp Excel (`.xlsx`) |
| Thống kê (`/api/statistics`) | `GET` | `/api/statistics/campaigns/donations` | `KE_TOAN`, `TRUONG_BQT` | Danh sách cư dân / hộ gia đình đã quyên góp quỹ tự nguyện (lọc theo `maDT`, `maLKT`, `keyword`) |

---

## 6. Chi tiết từng Endpoint

### 6.1. Đăng nhập — `POST /api/auth/login`
- **Controller:** `AuthController.login`
- **Quyền:** Công khai (không cần header `Authorization`)

**Request Body (`LoginRequest`):**
```json
{
  "tenDangNhap": "admin",
  "matKhau": "MatKhau123"
}
```
- `tenDangNhap`: `string`, bắt buộc (`@NotBlank`)
- `matKhau`: `string`, bắt buộc (`@NotBlank`)

**Response `200 OK` (`LoginResponse`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "hoTen": "Nguyễn Văn A",
  "vaiTro": "ADMIN",
  "batBuocDoiMatKhau": false
}
```
> **Lưu ý Frontend:** Nếu `batBuocDoiMatKhau` là `true`, nên điều hướng người dùng tới màn hình đổi mật khẩu (`PUT /api/me/password`). Nếu sai tên đăng nhập, sai mật khẩu hoặc tài khoản bị khóa, API đều trả `401 Unauthorized` với thông báo chung `"Sai tên đăng nhập hoặc mật khẩu"`.

---

### 6.2. Lấy thông tin cá nhân — `GET /api/me`
- **Controller:** `MeController.me`
- **Quyền:** Đã đăng nhập (`Authorization: Bearer <token>`)

**Request Body:** Không có.

**Response `200 OK` (`MeResponse`):**
```json
{
  "maTV": "BQT001",
  "tenDangNhap": "admin",
  "hoTen": "Nguyễn Văn A",
  "email": "admin@bluemoon.vn",
  "soDienThoai": "0901234567",
  "vaiTro": "ADMIN",
  "batBuocDoiMatKhau": false
}
```

---

### 6.3. Đổi mật khẩu cá nhân — `PUT /api/me/password`
- **Controller:** `MeController.changePassword`
- **Quyền:** Đã đăng nhập (`Authorization: Bearer <token>`)

**Request Body (`ChangePasswordRequest`):**
```json
{
  "matKhauCu": "MatKhauCu123",
  "matKhauMoi": "MatKhauMoi456"
}
```
- `matKhauCu`: `string`, bắt buộc (`@NotBlank`)
- `matKhauMoi`: `string`, bắt buộc (`@NotBlank`), độ dài từ `8` đến `72` ký tự (`@Size(min = 8, max = 72)`)

**Response:**
- `204 No Content`: Đổi mật khẩu thành công (không có body trả về). Sau khi đổi thành công, `batBuocDoiMatKhau` được đặt lại thành `false`.
- `400 Bad Request`: Mật khẩu cũ không đúng, mật khẩu mới trùng mật khẩu cũ, hoặc không đạt độ dài 8–72 ký tự.

---

### 6.4. Lấy danh sách tài khoản — `GET /api/admin/accounts`
- **Controller:** `AdminAccountController.list`
- **Quyền:** `ADMIN` (`Authorization: Bearer <token>`)

**Request Body:** Không có.

**Response `200 OK` (`List<AccountResponse>`):**
Sắp xếp tăng dần theo `maTV`.
```json
[
  {
    "maTV": "BQT001",
    "tenDangNhap": "admin",
    "hoTen": "Nguyễn Văn A",
    "email": "admin@bluemoon.vn",
    "soDienThoai": "0901234567",
    "vaiTro": "ADMIN",
    "trangThai": "HOAT_DONG",
    "batBuocDoiMatKhau": false,
    "ngayTao": "2026-12-04T19:30:00"
  }
]
```

---

### 6.5. Tạo tài khoản mới — `POST /api/admin/accounts`
- **Controller:** `AdminAccountController.create`
- **Quyền:** `ADMIN` (`Authorization: Bearer <token>`)

**Request Body (`CreateAccountRequest`):**
```json
{
  "tenDangNhap": "ketoan01",
  "hoTen": "Trần Thị B",
  "email": "ketoan01@bluemoon.vn",
  "soDienThoai": "0912345678",
  "vaiTro": "KE_TOAN"
}
```
- `tenDangNhap`: `string`, bắt buộc, `3–50` ký tự, khớp regex `^[A-Za-z0-9_.@]+$`
- `hoTen`: `string`, bắt buộc, tối đa `100` ký tự
- `email`: `string` (tùy chọn), đúng định dạng email, tối đa `100` ký tự
- `soDienThoai`: `string` (tùy chọn), khớp regex `^(0|\+84)[0-9]{9}$`
- `vaiTro`: `VaiTro`, bắt buộc (`ADMIN` | `TRUONG_BQT` | `KE_TOAN` | `QUAN_LY_DAN_CU`)

**Response `201 Created` (`AccountCreatedResponse`):**
Backend tự sinh `maTV` (`BQTxxx`), mật khẩu tạm thời ngẫu nhiên 12 ký tự, đặt `trangThai = HOAT_DONG` và `batBuocDoiMatKhau = true`.
```json
{
  "account": {
    "maTV": "BQT002",
    "tenDangNhap": "ketoan01",
    "hoTen": "Trần Thị B",
    "email": "ketoan01@bluemoon.vn",
    "soDienThoai": "0912345678",
    "vaiTro": "KE_TOAN",
    "trangThai": "HOAT_DONG",
    "batBuocDoiMatKhau": true,
    "ngayTao": "2026-12-04T20:15:00"
  },
  "matKhauTamThoi": "AbCdEf234567"
}
```
- `400 Bad Request`: `tenDangNhap` đã tồn tại hoặc dữ liệu không hợp lệ.

---

### 6.6. Khóa / Mở khóa tài khoản — `PATCH /api/admin/accounts/{maTV}/lock`
- **Controller:** `AdminAccountController.lock`
- **Quyền:** `ADMIN` (`Authorization: Bearer <token>`)

**Path Variable:**
- `maTV`: Mã thành viên cần thao tác (ví dụ `BQT002`).

**Request Body (`LockRequest`):**
```json
{
  "khoa": true
}
```
- `khoa`: `boolean`, bắt buộc (`@NotNull`). `true` để khóa (`BI_KHOA`), `false` để mở khóa (`HOAT_DONG`).

**Response `200 OK` (`AccountResponse`):**
```json
{
  "maTV": "BQT002",
  "tenDangNhap": "ketoan01",
  "hoTen": "Trần Thị B",
  "email": "ketoan01@bluemoon.vn",
  "soDienThoai": "0912345678",
  "vaiTro": "KE_TOAN",
  "trangThai": "BI_KHOA",
  "batBuocDoiMatKhau": true,
  "ngayTao": "2026-12-04T20:15:00"
}
```
- `400 Bad Request`: Admin tự khóa chính tài khoản của mình (`"Không thể tự khóa chính tài khoản của mình"`).
- `404 Not Found`: Không tìm thấy `maTV`.

---

### 6.7. Đặt lại mật khẩu — `POST /api/admin/accounts/{maTV}/reset-password`
- **Controller:** `AdminAccountController.resetPassword`
- **Quyền:** `ADMIN` (`Authorization: Bearer <token>`)

**Path Variable:**
- `maTV`: Mã thành viên cần đặt lại mật khẩu (ví dụ `BQT002`).

**Request Body:** Không có.

**Response `200 OK` (`PasswordResetResponse`):**
Sinh mật khẩu tạm thời mới 12 ký tự và đặt lại `batBuocDoiMatKhau = true`.
```json
{
  "matKhauTamThoi": "XyZwVu987654"
}
```
- `400 Bad Request`: Admin gọi reset mật khẩu cho chính tài khoản của mình (`"Hãy dùng chức năng đổi mật khẩu cho tài khoản của chính mình"`).
- `404 Not Found`: Không tìm thấy `maTV`.
