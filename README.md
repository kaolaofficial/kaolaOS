# KaolaOS

**Hệ điều hành Linux mã nguồn mở, tự chủ và tối ưu cho người dùng, doanh nghiệp & cơ quan tại Việt Nam.**

KaolaOS được xây dựng trên nền tảng **Debian Stable**, giao diện **Cinnamon** tối ưu trải nghiệm chuyển đổi không ma sát từ Windows, kết hợp **Btrfs + Snapper** cho khả năng khôi phục hệ thống 1-click và **Kaola Store** theo mô hình cộng đồng đóng góp GitOps có kiểm định an toàn.

## Mục tiêu chiến lược
1. **Tự chủ công nghệ & Sẵn sàng B2G:** Minh bạch mã nguồn, không telemetry ra nước ngoài, hạ tầng Mirror đặt 100% tại Việt Nam, tích hợp sẵn SBOM & chuẩn bảo mật nền tảng.
2. **Xây dựng thương hiệu công nghệ Kaola:** Tạo sân chơi mã nguồn mở cho cộng đồng lập trình viên Việt Nam đóng góp ứng dụng và giải pháp.
3. **Nền tảng cho Hệ sinh thái Kaola:** Tích hợp mượt mà (tùy chọn) với **Kaola Office**, **Kaola Drive**, **Kaola MDM** và **Kaola Security**.

## Cấu trúc thư mục dự án

```text
kaolaOS/
├── docs/                     # Tài liệu kế hoạch, kiến trúc kỹ thuật & quy chuẩn GitOps
├── iso-build/                # Pipeline build ISO tái lập (Debian live-build + Calamares)
├── packages/                 # Mã nguồn đóng gói các gói .deb đặc thù Việt Nam & Kaola
│   ├── kaola-i18n-vi/        # Bộ gõ Fcitx5-Bamboo + Font chữ tương thích MS Office
│   ├── kaola-printers-vn/    # Driver máy in VN (Canon LBP 2900 udev, HP, Brother, POS)
│   ├── kaola-gov-pki/        # Root CA Quốc gia + PKCS#11 USB Token
│   ├── kaola-desktop-cinnamon/ # Giao diện & phím tắt chuẩn Windows
│   ├── kaola-security-baseline/ # AppArmor, Firewall & Hardening chuẩn B2G
│   └── kaola-ecosystem-connector/ # Kết nối Kaola ID (SSO), Drive, Office & MDM (tắt mặc định)
├── store-recipes/            # Kho GitOps tiếp nhận ứng dụng do cộng đồng đóng góp
└── .github/workflows/        # CI/CD tự động build gói, build ISO, quét CVE & sinh SBOM
```

## Tài liệu chính
- [Kế hoạch tổng thể dự án (18 tháng)](docs/01-project-plan.md)
- [Kiến trúc kỹ thuật chi tiết Giai đoạn 1](docs/02-phase1-architecture.md)
- [Đặc tả Kaola Store & Quy trình GitOps cộng đồng](docs/03-kaola-store-gitops.md)
- [Kiến trúc Kaola ID (SSO) & Tích hợp Hệ sinh thái Kaola](docs/04-kaola-ecosystem-integration.md)

## Bắt đầu nhanh (Dành cho kỹ sư)
Xem hướng dẫn build ISO trong [`iso-build/README.md`](iso-build/README.md) và hướng dẫn đóng gói `.deb` trong [`packages/README.md`](packages/README.md).
