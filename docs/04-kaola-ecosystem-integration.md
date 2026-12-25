# Kiến trúc Kaola ID (SSO) & Tích hợp Hệ sinh thái Kaola

## 1. Nguyên tắc thiết kế cốt lõi
- **1 Tài khoản duy nhất (`Kaola ID`):** Kết nối xuyên suốt KaolaOS, Kaola Drive, Kaola Office, Kaola Store, Kaola MDM và Kaola Security.
- **Không ép buộc với cá nhân (B2C):** Người dùng cá nhân có thể dùng tài khoản Local hoàn toàn offline; đăng nhập Kaola ID là tùy chọn để mở khóa tiện ích đồng bộ.
- **Sẵn sàng On-Premise cho Chính phủ (B2G):** Toàn bộ lớp xác thực sử dụng chuẩn mở **OpenID Connect (OIDC) / OAuth2**, cho phép chuyển đổi linh hoạt endpoint giữa **Kaola ID Cloud** (`https://id.kaola.vn`) và **Kaola ID On-Premise** đặt tại hạ tầng cơ quan/doanh nghiệp.

## 2. Kiến trúc 2 Chế độ định danh trên KaolaOS

| Thuộc tính | Chế độ 1: App-level SSO (B2C / Cá nhân) | Chế độ 2: OS-level SSO (B2B / B2G) |
| :--- | :--- | :--- |
| **Đăng nhập máy tính** | Tài khoản Linux Local bình thường | Đăng nhập trực tiếp bằng Kaola ID / LDAP / AD (qua PAM + SSSD/OIDC), hỗ trợ đăng nhập offline bằng cache mã hóa |
| **Lưu trữ Token** | OS Keyring (`gnome-keyring` / `libsecret`) theo user | System-managed token + thiết bị định danh bằng chứng thư số (mTLS / TPM 2.0 nếu có) |
| **Kích hoạt** | Người dùng tự đăng nhập trong Cài đặt | Tự động kích hoạt khi gia nhập tổ chức (Enrollment) qua **Kaola MDM** |

## 3. Cơ chế tích hợp từng sản phẩm trong Hệ sinh thái Kaola

### 3.1. Kaola Drive (Tích hợp trực tiếp vào File Manager)
- Sau khi đăng nhập Kaola ID, tiến trình nền `kaola-drive-sync` (hoặc FUSE/WebDAV mount dùng OIDC token) tự động gắn thư mục **Kaola Drive** vào thanh bên trái của trình quản lý tệp **Nemo** (tương tự OneDrive trên Windows).
- Hỗ trợ đồng bộ theo nhu cầu (On-demand sync) để tiết kiệm dung lượng cho máy văn phòng ổ cứng nhỏ.

### 3.2. Kaola Office (Mở & Cộng tác mượt mà)
- Tích hợp sâu trình mở tệp mặc định cho `.docx`, `.xlsx`, `.pptx`: tự động dùng token Kaola ID để đồng bộ tài liệu với Kaola Drive, lưu lịch sử phiên bản và cộng tác nhóm mà không cần đăng nhập lại.

### 3.3. Kaola MDM (Quản trị thiết bị tập trung — B2B / B2G)
- Gói `kaola-ecosystem-connector` cài sẵn dịch vụ `kaola-mdm-agent` ở trạng thái **tắt mặc định (disabled)** trên bản cá nhân (Zero Telemetry).
- Khi doanh nghiệp/cơ quan kích hoạt qua mã tổ chức (Enrollment Token):
  - Đồng bộ chính sách bảo mật (khóa USB lưu trữ, ép mã hóa LUKS, chính sách mật khẩu).
  - Quản trị **Kaola Store Policy** (chỉ cho phép cài nhóm `official` + `verified` hoặc kho app nội bộ).
  - Đẩy gói cập nhật, cài đặt/gỡ phần mềm từ xa và thu hồi quyền truy cập ngay khi khóa tài khoản Kaola ID của nhân viên.

### 3.4. Kaola Security (Giám sát & Phòng vệ ATTT — B2B / B2G)
- Tận dụng nền tảng `kaola-security-baseline` (AppArmor, `ufw`, `auditd`) để đẩy nhật ký an toàn thông tin (SIEM/EDR) về trung tâm giám sát nội bộ của cơ quan/doanh nghiệp khi bật chế độ Enterprise/Gov.

## 4. Cấu hình chuyển đổi Cloud / On-Premise
Tất cả thông số kết nối được quản lý tập trung tại tệp `/etc/kaola/ecosystem.toml` (đóng gói trong `packages/kaola-ecosystem-connector`):
- `mode = "personal"` -> Trỏ tới `https://id.kaola.vn`, tắt MDM & Telemetry.
- `mode = "enterprise"` -> Trỏ tới máy chủ Kaola ID On-Premise của cơ quan (ví dụ `https://id.ubnd-tinh.gov.vn`), bật MDM enrollment và chính sách kho ứng dụng B2G.
