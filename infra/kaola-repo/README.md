# Hạ tầng Máy chủ Kho gói KaolaOS (`https://repo.kaola.vn`)

Thư mục này chứa bộ **Docker Compose** để triển khai máy chủ kho gói APT chính thức của KaolaOS tại Việt Nam (và cũng dùng nguyên bộ này để triển khai **Mirror nội bộ On-Premise cho cơ quan Nhà nước B2G**).

## Kiến trúc
- **`aptly`:** Quản lý kho gói `.deb` (`kaola-main`), tạo snapshot theo từng phiên bản và tự động ký số **GPG** cho tệp mục lục `Packages.gz` & `InRelease`.
- **`nginx`:** Phục vụ kho gói tĩnh tốc độ cao qua Cloudflare CDN (`https://repo.kaola.vn`), tự động không cache `/dists/` và cache mạnh `/pool/`.

## Triển khai nhanh trên máy chủ Linux (3 bước)
```bash
cd infra/kaola-repo
docker compose up -d
# Sinh khóa GPG 1 lần duy nhất và xuất khóa công khai cho máy khách KaolaOS:
docker exec kaola-aptly /scripts/init-repo.sh
```

## Đẩy bản cập nhật phần mềm mới (CI/CD hoặc thủ công)
Chỉ cần thả file `.deb` mới (ví dụ `kaola-chat-desktop_0.2.0_amd64.deb`) vào thư mục `./incoming/` rồi chạy:
```bash
docker exec kaola-aptly /scripts/publish-deb.sh
```
Mọi máy tính cài KaolaOS sẽ tự động phát hiện bản mới qua `Kaola Settings -> Bảo mật & Cập nhật` hoặc `sudo apt update && sudo apt upgrade`!
