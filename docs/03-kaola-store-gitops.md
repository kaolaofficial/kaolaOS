# Đặc tả Kaola Store & Quy trình GitOps Cộng đồng

## 1. Nguyên tắc thiết kế
**Kaola Store** (client viết bằng Rust + Tauri ở Giai đoạn 2) không tạo định dạng gói mới mà đóng vai trò **giao diện tiếng Việt thống nhất** điều phối 4 chuẩn:
- **APT (`.deb`):** Dành cho thành phần lõi hệ thống, driver phần cứng.
- **Flatpak (Ưu tiên cho app cộng đồng):** Chạy trong sandbox cô lập, đảm bảo an toàn hệ thống.
- **AppImage:** Tải, cấp quyền thực thi và tạo shortcut Start Menu tự động.
- **PWA (Web App đóng gói):** Đóng gói dịch vụ web phổ biến tại VN (Zalo Web, eTax, Dịch vụ công, MISA web...) thành cửa sổ độc lập có biểu tượng riêng.

## 2. Phân tầng tin cậy 3 cấp (Trust Tiers)
Mọi ứng dụng trong `store-recipes/` đều được phân loại rõ ràng:
1. **`official` (Kaola Official):** Sản phẩm do Kaola trực tiếp phát triển và bảo hành (Kaola Office, Kaola Drive, XML Viewer, Driver VN).
2. **`verified` (Đã kiểm định / B2G Approved):** Phần mềm mã nguồn mở/đối tác uy tín đã được đội bảo mật Kaola rà soát mã nguồn và quét lỗ hổng.
3. **`community` (Cộng đồng đóng góp):** Ứng dụng, tiện ích, PWA do lập trình viên Việt Nam đóng góp (bắt buộc chạy sandbox Flatpak hoặc PWA).

> **Tích hợp Kaola MDM (B2G/B2B):** Quản trị viên có thể bật chính sách khóa kho ứng dụng, chỉ cho phép máy trạm cài đặt nhóm `official` + `verified` hoặc kho nội bộ của cơ quan.

## 3. Quy trình đóng góp GitOps (Không nhận binary mù mờ)
1. **Lập trình viên cộng đồng** fork repo và tạo Pull Request thêm thư mục `store-recipes/apps/<app-id>/recipe.yaml` (kèm manifest build hoặc nguồn tải chính chủ có `sha256`).
2. **CI tự động (`validate-store-recipes.yml`):**
   - Kiểm tra cấu trúc theo `store-recipes/schema/recipe.schema.json`.
   - Kiểm tra tính hợp lệ của nguồn tải, giấy phép (license) và định dạng gói.
   - Build thử trong container cô lập và quét lỗ hổng/mã độc.
3. **Duyệt & Xuất bản:** Maintainer duyệt PR -> Hệ thống tự động ký GPG bằng khóa Kaola và xuất bản lên **Kaola Flatpak/APT Repo**.
