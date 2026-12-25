# KaolaOS Core Packages (`packages/`)

Thư mục này chứa mã nguồn đóng gói `.deb` cho các thành phần đặc thù của KaolaOS.

## Danh sách các gói
1. **`kaola-i18n-vi`**: Bộ gõ tiếng Việt (`fcitx5-bamboo`), biến môi trường IM và cấu hình ánh xạ font tương thích Microsoft Office.
2. **`kaola-printers-vn`**: Driver máy in phổ thông tại Việt Nam (HP, Brother, POS, Scan) + udev rule tự nhận diện máy in **Canon LBP 2900 (CAPT)**.
3. **`kaola-gov-pki`**: Nạp Root CA Quốc gia và cấu hình tự nhận diện USB Token PKCS#11 (VNPT-CA, Viettel-CA, FPT-CA, BKAV-CA).
4. **`kaola-desktop-cinnamon`**: Giao diện mặc định giống Windows 10 và bộ phím tắt Windows (`Win+E`, `Win+D`, `Win+L`, `Win+Shift+S`).
5. **`kaola-security-baseline`**: Cấu hình bảo mật nền chuẩn B2G (AppArmor, `ufw`, sysctl hardening, tắt telemetry).
6. **`kaola-ecosystem-connector`**: Cấu hình kết nối **Kaola ID (OIDC SSO)** (hỗ trợ Cloud & On-Premise), tích hợp Kaola Drive/Office và hook Kaola MDM (tắt mặc định trên bản cá nhân).

## Cách build thử 1 gói `.deb` trên Linux
```bash
cd packages/kaola-i18n-vi
dpkg-buildpackage -us -uc -b
```
