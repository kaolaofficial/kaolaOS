# Kế hoạch tổng thể dự án KaolaOS (18 tháng)

## 1. Tầm nhìn & Định vị chiến lược
KaolaOS là hệ điều hành Linux mã nguồn mở, **miễn phí 100%** cho cá nhân và tổ chức, được phát triển với 3 mục tiêu chiến lược:
1. **Tiền đề tham gia các dự án Chính phủ (B2G):** Giảm phụ thuộc vào hệ điều hành nước ngoài; đảm bảo minh bạch mã nguồn, không telemetry, máy chủ cập nhật tại Việt Nam và sẵn sàng kiểm định An toàn thông tin (ATTT).
2. **Xây dựng thương hiệu công nghệ Kaola:** Khẳng định năng lực làm sản phẩm lõi của Kaola và phát triển cộng đồng IT Việt Nam thông qua **Kaola Store**.
3. **Động cơ phân phối hệ sinh thái giải pháp Kaola:** Doanh thu đến từ các giải pháp giá trị gia tăng tích hợp sâu trên KaolaOS gồm **Kaola Office, Kaola Drive, Kaola MDM (Quản trị thiết bị tập trung), Kaola Security (Bảo mật)** và gói dịch vụ triển khai/SLA.

## 2. Phạm vi & Quyết định cắt giảm (Focus Strategy)
### Tập trung làm xuất sắc (In Scope)
- **1 Phiên bản Desktop Edition chuẩn duy nhất** (Debian Stable + Cinnamon X11 + Btrfs/Snapper).
- **3 Nút thắt Việt Nam:** Bộ gõ Fcitx5-Bamboo + Font MS-compat; Driver máy in VN (Canon LBP 2900/6030, HP, Brother, POS); USB Token PKCS#11 + Root CA Quốc gia + Hóa đơn điện tử XML (TT78).
- **Trải nghiệm chuyển từ Windows:** Phím tắt Windows 100%, ẩn thư mục hệ thống, đọc ghi NTFS, Migration Wizard, Dual-boot an toàn, 1-click Rollback.
- **Kaola Store (GitOps):** Kho ứng dụng thống nhất (APT + Flatpak + AppImage + PWA) cho phép cộng đồng đóng góp qua Pull Request với 3 tầng tin cậy (Official / Verified / Community).
- **Tích hợp hệ sinh thái Kaola:** Kaola SSO (tùy chọn), Kaola Drive, Kaola Office, và Enterprise Hook kết nối Kaola MDM/Security.

### Cắt bỏ ở Giai đoạn 1–2 (Out of Scope)
- Không phát triển Cloud Edition (Immutable A/B Partition) và VDI/Cloud PC.
- Không tự xây giao thức họp trực tuyến WebRTC.
- Không tích hợp Local LLM, System-wide AI Overlay hay Self-healing AI tự chạy lệnh `root`.

## 3. Lộ trình 18 tháng (4 Giai đoạn)

| Giai đoạn | Thời gian | Trọng tâm chính | Đầu ra (Milestone) |
| :--- | :---: | :--- | :--- |
| **Giai đoạn 1** | Tháng 1 – 3 | Nền tảng OS, hạ tầng Mirror VN, CI/CD build ISO, giải quyết 3 nút thắt VN, khung GitOps Kaola Store. | **Internal Alpha 0.1** cài mượt trên 5–10 dòng máy văn phòng cũ; in được Canon 2900; nhận USB Token. |
| **Giai đoạn 2** | Tháng 4 – 8 | Hoàn thiện UI/UX Windows, phát triển app lõi bằng Rust/Tauri (Kaola Store v1, XML Viewer, Migration Wizard), tích hợp Kaola Drive & Office. | **Public Beta** phát hành rộng rãi cho cộng đồng IT Việt, mở cổng đóng góp ứng dụng. |
| **Giai đoạn 3** | Tháng 9 – 13 | Tích hợp Kaola MDM & Security (Enterprise/Gov), hoàn thiện hồ sơ kiểm định ATTT/SBOM, chạy Pilot miễn phí tại 3–5 đơn vị. | **Case Study triển khai thực tế** tại trường học/SME/cơ quan hành chính. |
| **Giai đoạn 4** | Tháng 14 – 18 | Ra mắt **KaolaOS 1.0 LTS** (hỗ trợ bảo mật 5 năm), thương mại hóa gói giải pháp Kaola Workspace & Security, hợp tác OEM. | **KaolaOS 1.0 LTS** thương mại hóa hệ sinh thái B2B/B2G. |

## 4. Tổ chức đội ngũ lõi (Giai đoạn 1–2: 6–8 kỹ sư)
- **1 Tech Lead / Linux System Architect:** Kiến trúc OS, pipeline ISO, Btrfs, Mirror, chuẩn bảo mật B2G.
- **2 Linux Packaging & Hardware Engineers:** Đóng gói `.deb`, driver máy in, Wi-Fi, PKCS#11, Fcitx5-Bamboo.
- **2 Desktop / Rust-Tauri Engineers:** Cinnamon UX, Kaola Store, XML Viewer, Migration Wizard.
- **1–2 Ecosystem Integration Engineers:** Kết nối Kaola SSO, Drive, Office, MDM/Security Agent.
- **1 QA / Hardware Matrix Engineer:** Kiểm thử phần cứng cũ, máy in, USB Token và nghiệp vụ văn phòng VN.
