# Kaola Store — Kho Ứng dụng Cộng đồng (GitOps)

Cộng đồng lập trình viên Việt Nam có thể đóng góp ứng dụng cho **Kaola Store** bằng cách gửi Pull Request chứa file mô tả `recipe.yaml` — **không upload trực tiếp file thực thi (binary)**.

## Cách đóng góp 1 ứng dụng trong 3 bước
1. Tạo thư mục `store-recipes/apps/<app-id>/`.
2. Tạo file `recipe.yaml` tuân thủ đúng chuẩn tại [`schema/recipe.schema.json`](schema/recipe.schema.json).
3. Mở Pull Request. Hệ thống CI của Kaola sẽ tự động kiểm tra schema, kiểm tra nguồn tải, quét bảo mật và xuất bản sau khi Maintainer duyệt.

## Phân tầng tin cậy (`trust_tier`)
- `official`: Chỉ dành cho đội ngũ Kaola.
- `verified`: Ứng dụng nguồn mở/đối tác đã được đội bảo mật Kaola kiểm định (cho phép chạy trên máy B2G/MDM).
- `community`: Ứng dụng/PWA/Flatpak do cộng đồng đóng góp (mặc định chạy trong sandbox).
