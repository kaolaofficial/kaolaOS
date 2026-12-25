# Kiến trúc kỹ thuật chi tiết — Giai đoạn 1 (Tháng 1 – 3)

## 1. Quyết định nền tảng hệ thống (System Stack)
- **OS Nền:** **Debian Stable** (Bookworm/Trixie) kết hợp **Kernel Backports (6.12 LTS+)** và `firmware-nonfree`. Không dùng Snap để đảm bảo tính tự chủ, minh bạch và dễ kiểm định B2G.
- **Desktop Environment:** **Cinnamon trên X11 (Xorg)** — nhẹ (tối ưu máy RAM 4GB), giao diện mặc định giống Windows 10, tương thích tốt nhất với Fcitx5-Bamboo, Wine và công cụ hỗ trợ từ xa.
- **Hệ thống tệp & Khôi phục:** **Btrfs + Snapper + `grub-btrfs` + LUKS2**.
  - Subvolumes: `@` (`/`), `@home`, `@var_log`, `@snapshots`.
  - Hỗ trợ khôi phục bản snapshot ngay tại màn hình boot GRUB khi hệ thống lỗi.
- **Trình cài đặt:** **Calamares** tùy biến tiếng Việt (hỗ trợ Dual-boot an toàn, chia subvolume Btrfs tự động, tùy chọn mã hóa ổ đĩa LUKS2).
- **Bảo mật nền tảng:** Bật mặc định **AppArmor (Enforce)**, tường lửa **`ufw`/`nftables`** (chặn toàn bộ inbound), **Zero Telemetry**.

## 2. Hạ tầng Build & Phân phối nội địa (100% tại Việt Nam)
- **Build ISO tái lập (Reproducible Build):** Sử dụng **Debian `live-build`** chạy bên trong container (`iso-build/Dockerfile`).
- **Kiểm định chuỗi cung ứng (Supply Chain Security):**
  - **Syft:** Tự động xuất SBOM (`CycloneDX` / `SPDX`) cho toàn bộ gói cài trong mỗi file ISO.
  - **Trivy:** Quét lỗ hổng CVE tự động trên cả gói `.deb` và image ISO; chặn phát hành nếu có lỗ hổng Critical chưa vá.
  - **GPG Signing:** Ký số toàn bộ gói `.deb`, Flatpak repo, file `.iso` và `SHA256SUMS`.
- **Kaola Mirror tại VN:**
  - `repo.kaolaos.vn`: Quản lý bằng **`aptly`** (mirror Debian + nhánh `kaola-main`, `kaola-drivers`, `kaola-security` theo cơ chế snapshot).
  - `flatpak.kaolaos.vn`: Quản lý bằng **`flat-manager`** trên OSTree cho các ứng dụng sandbox.

## 3. Thiết kế giải quyết "3 Nút thắt Việt Nam"

### 3.1. Bộ gõ Tiếng Việt & Font chữ (`packages/kaola-i18n-vi`)
- Cài sẵn `fcitx5`, `fcitx5-bamboo`, `fcitx5-configtool`.
- Đặt biến môi trường chuẩn tại `/etc/environment.d/90-kaola-im.conf`.
- Tích hợp `fonts-crosextra-carlito` (metric giống Calibri), `fonts-crosextra-caladea` (metric giống Cambria), `fonts-liberation` cùng cấu hình `fontconfig` (`/etc/fonts/conf.d/65-kaola-ms-compat.conf`) để mở tài liệu Word/Excel từ Windows không bị nhảy dòng.

### 3.2. Driver Máy in VN & Phần cứng (`packages/kaola-printers-vn`)
- Tích hợp sẵn CUPS, `hplip` (HP), `printer-driver-brlaser` (Brother), `sane-airscan`, và driver POS ESC/POS.
- **Canon LBP 2900 (CAPT):** Đóng gói kèm `udev` rule (`99-kaola-canon-capt.rules`) nhận diện USB (`idVendor=04a9`, `idProduct=2676`), tự động gọi script `kaola-canon-autoregister.sh` đăng ký hàng đợi CUPS và khởi động dịch vụ `ccpd`.

### 3.3. Chữ ký số USB Token & Root CA Quốc gia (`packages/kaola-gov-pki`)
- Nạp chứng thư gốc **Root CA Quốc gia (NEAC / VNRootCA)** vào hệ thống (`update-ca-certificates`) và NSS DB cho trình duyệt/Office thông qua `p11-kit-trust`.
- Cài sẵn `pcscd`, `libccid`, `opensc`, `p11-kit` và cấu hình auto-discovery module PKCS#11 cho VNPT-CA, Viettel-CA, FPT-CA, BKAV-CA.
- Cuối Giai đoạn 1 hoàn thành bảng ma trận tương thích thực tế với 3 cổng: **eTax (Thuế), BHXH, Dịch vụ công quốc gia**.

## 4. Kế hoạch 6 Sprint (12 Tuần — Giai đoạn 1)
1. **Sprint 1 (Tuần 1–2):** Dựng hạ tầng Mirror VN (`aptly` + `flat-manager`), khóa GPG, CI/CD runner.
2. **Sprint 2 (Tuần 3–4):** Hoàn thiện `live-build` tạo ISO Debian + Cinnamon + Calamares (Btrfs/Snapper/LUKS2).
3. **Sprint 3 (Tuần 5–7):** Đóng gói & kiểm thử 3 nút thắt VN (`kaola-i18n-vi`, `kaola-printers-vn`, `kaola-gov-pki`).
4. **Sprint 4 (Tuần 8–9):** Hoàn thiện `kaola-desktop-cinnamon` (UI Windows, phím tắt, `/.hidden`) và `kaola-security-baseline`.
5. **Sprint 5 (Tuần 10–11):** Vận hành luồng GitOps cho `store-recipes/` + tích hợp Syft (SBOM) & Trivy (CVE).
6. **Sprint 6 (Tuần 12):** Hardware Matrix Test trên 5–10 dòng máy cũ (Dell, HP, ThinkPad RAM 4GB) -> Xuất bản **Internal Alpha 0.1**.
