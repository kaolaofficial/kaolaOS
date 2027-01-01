# THIẾT KẾ VÀ ĐÁNH GIÁ KIẾN TRÚC HỆ ĐIỀU HÀNH LINUX TỰ CHỦ TÍCH HỢP BẢO MẬT CHUỖI CUNG ỨNG PHẦN MỀM VÀ PHÂN PHỐI ỨNG DỤNG GITOPS PHÂN TẦNG TIN CẬY CHO KHU VỰC CÔNG TẠI VIỆT NAM

**Design and Evaluation of a Sovereign Linux Operating System Architecture with Software Supply Chain Security and Tiered-Trust GitOps Application Distribution for Vietnam's Public Sector**

> **Tác giả:** Nguyễn Bảo Trung¹*  
> **Đơn vị công tác:** ¹Công ty Cổ phần Kaola (Kaola JSC)  
> **Email tác giả liên hệ (*):** trung.nguyen@kaola.vn  
> **Tạp chí mục tiêu:** Tạp chí Khoa học và Công nghệ trong lĩnh vực An toàn thông tin (Chuyên san NCKH – Tạp chí An toàn thông tin, Ban Cơ yếu Chính phủ, ISSN: 2615-9570, `https://isj.vn`)

---

## TÓM TẮT

Sự phụ thuộc kéo dài vào các hệ điều hành thương mại đóng nguồn nước ngoài đặt ra nhiều thách thức về an toàn thông tin, chủ quyền số, nguy cơ thu thập dữ liệu đo từ xa (telemetry) và rủi ro gián đoạn chuỗi cung ứng phần mềm đối với các cơ quan, tổ chức khu vực công tại Việt Nam. Tuy nhiên, việc chuyển đổi sang hệ điều hành Linux nguồn mở trong thực tế vẫn gặp nhiều rào cản cả về mức độ kiểm soát an toàn chuỗi cung ứng, khả năng khôi phục sau sự cố lẫn tính tương thích với hạ tầng khóa công khai (PKI) và nghiệp vụ đặc thù trong nước. Bài báo này đề xuất kiến trúc **KaolaOS** — một hệ điều hành Linux tự chủ dựa trên nền tảng Debian Stable với bốn trụ cột an toàn thông tin: (1) cấu hình gia cố nền tảng (*hardening baseline*) tuân thủ chuẩn CIS kết hợp tường lửa chặn mặc định, AppArmor Enforce, mã hóa toàn đĩa LUKS2, không Snap và không telemetry; (2) cơ chế sao lưu và khôi phục tức thời theo nguyên lý Copy-on-Write (`Btrfs + Snapper + grub-btrfs`); (3) quy trình dựng ảnh cài đặt tái lập (*reproducible ISO build*) tự động sinh danh mục thành phần phần mềm **CycloneDX 1.7 SBOM** và mã băm SHA-256 gắn với cổng quét lỗ hổng CVE; và (4) mô hình kho ứng dụng **GitOps 3 tầng tin cậy** (`official`, `verified`, `community`) đi kèm cổng kiểm soát chính sách chuỗi cung ứng (*Enhanced B2G Policy Gate*) kết hợp tích hợp PKCS#11 cho chữ ký số USB Token. Kết quả thực nghiệm trên 10 phiên bản ảnh ISO dựng thực tế (từ `0.1-alpha` đến `1.0-beta`) cho thấy 100% phiên bản tạo đầy đủ SBOM CycloneDX 1.7 và SHA-256 hợp lệ; bản `1.0-beta` (2.083,72 MB) kiểm kê minh bạch 176.532 thành phần (gồm 1.730 gói `.deb`, 18 gói tùy biến `kaola-*`, đầy đủ `apparmor`, `ufw`, `nftables`, `btrfs-progs`, `cryptsetup`, `opensc`, `p11-kit` và loại bỏ hoàn toàn `snapd`). Kiểm thử kiểm định trên 58 tệp `recipe.yaml` thực tế phát hiện kịp thời độ lệch cấu hình danh mục và thiếu ghim mã băm gói `upstream_deb`; đồng thời trên bộ 20 kịch bản tấn công chuỗi cung ứng qua Pull Request (PR), bộ kiểm tra JSON Schema cơ sở chỉ chặn được 15/20 (75,0%) trong khi Cổng chính sách B2G đề xuất chặn thành công **20/20 (100,0%)** kịch bản tấn công, bao gồm leo thang đặc quyền sandbox và tiêm giao thức không mã hóa.

**Từ khóa:** Hệ điều hành tự chủ, an toàn chuỗi cung ứng phần mềm, SBOM CycloneDX, GitOps phân tầng tin cậy, gia cố hệ thống Linux, PKCS#11.

---

## ABSTRACT

Prolonged reliance on proprietary foreign operating systems poses significant cybersecurity, digital sovereignty, telemetry leakage, and software supply chain risks for public sector organizations in Vietnam. Nevertheless, migrating to open-source Linux desktops remains hindered by supply chain verification gaps, system recovery requirements, and compatibility challenges with Vietnam's national Public Key Infrastructure (PKI) and administrative workflows. This paper presents **KaolaOS**, a sovereign Linux desktop operating system architecture built on Debian Stable around four security pillars: (1) a CIS-aligned security hardening baseline (`kaola-security-baseline`) enforcing kernel/network `sysctl` controls, default-deny `ufw` firewall, AppArmor Enforce, LUKS2 disk encryption, and zero-Snap/zero-telemetry operation; (2) Copy-on-Write instant rollback recovery (`Btrfs + Snapper + grub-btrfs`); (3) a containerized reproducible ISO pipeline automatically generating **CycloneDX 1.7 SBOMs** and SHA-256 integrity digests coupled with automated CVE gating; and (4) a **3-tier trust GitOps application store** (`official`, `verified`, `community`) protected by an Enhanced B2G Policy Gate alongside PKCS#11 USB Token integration (`kaola-gov-pki`). Empirical evaluation across 10 real ISO builds (`0.1-alpha` through `1.0-beta`) verifies 100% SBOM and SHA-256 completeness; release `1.0-beta` (2,083.72 MB) transparently inventories 176,532 components (1,730 `.deb` packages, 18 custom `kaola-*` packages, verified presence of core security/PKI stacks, and complete absence of `snapd`). Auditing 58 production `recipe.yaml` files surfaces actionable schema drift and hash-pinning gaps, while testing against 20 adversarial Pull Request scenarios demonstrates that base JSON Schema validation blocks only 15/20 (75.0%) attacks whereas the proposed Enhanced B2G Policy Gate blocks **20/20 (100.0%)**, closing sandbox-bypass and cleartext-URI vulnerabilities.

**Keywords:** Sovereign operating system, software supply chain security, CycloneDX SBOM, tiered-trust GitOps, Linux hardening, PKCS#11.

---

## I. ĐẶT VẤN ĐỀ

Trong tiến trình chuyển đổi số quốc gia và bảo đảm an toàn thông tin (ATTT) mạng cho các cơ quan nhà nước, doanh nghiệp trọng yếu và hệ thống giáo dục tại Việt Nam, hạ tầng máy trạm đầu cuối (endpoint) đóng vai trò là tuyến phòng thủ trực tiếp nhưng cũng là bề mặt tấn công lớn nhất. Thực tế triển khai cho thấy phần lớn máy trạm văn phòng tại Việt Nam vẫn phụ thuộc vào hệ điều hành thương mại đóng nguồn nước ngoài, kéo theo bốn nhóm rủi ro cốt lõi: (1) không thể kiểm chứng minh bạch mã nguồn và cơ chế thu thập dữ liệu đo từ xa (telemetry); (2) rủi ro chuỗi cung ứng và tính liên tục khi phụ thuộc hoàn toàn vào hạ tầng cập nhật ngoài lãnh thổ; (3) chi phí bản quyền và nâng cấp phần cứng cao trên nhóm máy trạm văn phòng cấu hình thấp (RAM 4 GB); và (4) nguy cơ gián đoạn hoạt động trước các cuộc tấn công mã độc tống tiền (ransomware) hoặc lỗi cập nhật diện rộng.

Nhiều quốc gia đã xây dựng hệ điều hành Linux tự chủ cho khu vực công nhằm giải quyết bài toán chủ quyền số như *Kylin OS* (Trung Quốc) [1], *Astra Linux* (Nga) [2], *BOSS Linux* (Ấn Độ) [3] và *Gooroom* (Hàn Quốc) [4]. Tuy nhiên, khi áp dụng các bản phân phối Linux thông thường vào môi trường cơ quan, doanh nghiệp tại Việt Nam, quá trình chuyển đổi vẫn gặp đồng thời hai rào cản: rào cản *an toàn chuỗi cung ứng* (thiếu danh mục thành phần phần mềm SBOM để kiểm định ATTT, thiếu cơ chế kiểm soát ứng dụng cộng đồng theo tầng tin cậy) và rào cản *nghiệp vụ đặc thù Việt Nam* (tương thích chữ ký số USB Token PKCS#11, chứng thư gốc Root CA Quốc gia, định dạng hóa đơn điện tử XML, bộ gõ tiếng Việt và thiết bị ngoại vi phổ biến).

Xuất phát từ nhu cầu thực tiễn đó, bài báo này thiết kế, hiện thực hóa và đánh giá định lượng kiến trúc **KaolaOS** với ba đóng góp chính:
1. Đề xuất kiến trúc hệ điều hành Linux tự chủ cho khu vực công tại Việt Nam tích hợp gia cố bảo mật nền tảng theo CIS Benchmark (`kaola-security-baseline`), khôi phục tức thời `Btrfs + Snapper + LUKS2`, loại bỏ `snapd`/telemetry và chuẩn hóa PKCS#11 (`kaola-gov-pki`).
2. Xây dựng và đánh giá định lượng chuỗi cung ứng phần mềm minh bạch trên 10 phiên bản ảnh ISO dựng thực tế (`0.1-alpha` đến `1.0-beta`) kèm danh mục **CycloneDX 1.7 SBOM** và mã băm toàn vẹn SHA-256.
3. Đề xuất **Cổng chính sách B2G nâng cao (Enhanced B2G Policy Gate)** cho kho ứng dụng GitOps 3 tầng tin cậy (`store-recipes`), chứng minh qua kiểm thử đối kháng khả năng nâng tỷ lệ chặn tấn công chuỗi cung ứng qua Pull Request từ 75,0% lên 100,0%.

---

## II. CÁC NGHIÊN CỨU LIÊN QUAN

### 2.1. Hệ điều hành Linux tự chủ cho khu vực công trên thế giới

Xu hướng phát triển hệ điều hành nguồn mở tự chủ cho khu vực chính phủ (B2G) đã được triển khai rộng rãi tại nhiều quốc gia. *Kylin OS / OpenKylin* [1] tập trung xây dựng hệ sinh thái máy trạm nội địa và chuẩn hóa giao diện người dùng; *Astra Linux* [2] nhấn mạnh cơ chế kiểm soát truy cập bắt buộc (MAC) và chứng nhận an toàn thông tin cấp nhà nước; *BOSS Linux* (Bharat Operating System Solutions) [3] dựa trên Debian nhằm tối ưu hóa bản địa hóa ngôn ngữ và dịch vụ công tại Ấn Độ; trong khi *Gooroom* [4] tại Hàn Quốc chú trọng cơ chế quản trị tập trung và khởi động tin cậy. Điểm chung của các hệ thống này là lựa chọn nền tảng Debian/Linux ổn định để dễ kiểm toán, nhưng mỗi quốc gia đều phải tự giải quyết bài toán chuỗi cung ứng kho phần mềm nội địa và chuẩn PKI quốc gia.

### 2.2. An toàn chuỗi cung ứng phần mềm, SBOM và GitOps

Sau hàng loạt sự cố tấn công chuỗi cung ứng phần mềm nghiêm trọng trên toàn cầu, yêu cầu minh bạch hóa thành phần phần mềm thông qua **SBOM (Software Bill of Materials)** — với hai định dạng chuẩn quốc tế phổ biến là **CycloneDX** [5] và **SPDX** [6] — đã trở thành tiêu chuẩn nền tảng trong kiểm định ATTT (được khuyến nghị bởi NIST SSDF SP 800-218 [7] và khung bảo mật SLSA [8]). Khi kết hợp SBOM với các công cụ quét lỗ hổng tự động (như Trivy) và mô hình quản trị cấu hình **GitOps** (mọi thay đổi kho ứng dụng đều đi qua Pull Request, kiểm định tự động CI/CD và ký số GPG trước khi phát hành), tổ chức có thể truy vết nhanh phạm vi ảnh hưởng của từng lỗ hổng CVE mới phát sinh trên toàn bộ hệ thống máy trạm.

### 2.3. Gia cố cấu hình Linux theo chuẩn CIS và khôi phục Copy-on-Write

Bộ tiêu chuẩn **CIS Debian Linux Benchmark** [9] cung cấp khung tham chiếu định lượng để thu hẹp bề mặt tấn công hệ điều hành thông qua các tham số nhân (`sysctl`), tường lửa host-based (`ufw`/`nftables`) và kiểm soát truy cập bắt buộc (`AppArmor`). Bên cạnh phòng ngừa, khả năng phục hồi hệ thống (cyber resilience) ngày càng được coi trọng: việc kết hợp hệ thống tệp **Btrfs** với cơ chế ảnh chụp tức thời (*snapshot Copy-on-Write*) của `Snapper` và menu khởi động `grub-btrfs` cho phép khôi phục toàn bộ phân vùng gốc (`/`) về trạng thái sạch trước thời điểm lỗi cập nhật hoặc nhiễm mã độc chỉ trong một lần khởi động lại.

---

## III. KIẾN TRÚC HỆ ĐIỀU HÀNH TỰ CHỦ VÀ CƠ CHẾ BẢO MẬT CHUỖI CUNG ỨNG ĐỀ XUẤT

### 3.1. Kiến trúc tổng thể 4 lớp của KaolaOS

KaolaOS được xây dựng trên nền tảng **Debian Stable (Bookworm)** kết hợp nhân Linux LTS Backports và môi trường desktop Cinnamon trên X11 (tối ưu cho máy trạm văn phòng RAM 4 GB). Kiến trúc an toàn thông tin của hệ điều hành được phân tách thành 4 lớp rõ ràng (Hình 1):

1. **Lớp 1 — Nền tảng Hệ thống & Khôi phục tức thời:** Phân chia phân vùng Btrfs theo cấu trúc subvolume (`@` cho `/`, `@home`, `@var_log`, `@snapshots`) kết hợp mã hóa toàn đĩa **LUKS2**, `Snapper` và `grub-btrfs`. Kiến trúc này loại bỏ hoàn toàn `snapd` để đảm bảo tính tự chủ kho phân phối và tránh kênh cập nhật đóng nguồn ngoài kiểm soát.
2. **Lớp 2 — Gia cố bảo mật nền tảng & PKI Quốc gia:** Đóng gói độc lập dưới dạng các gói Debian chuẩn gồm `kaola-security-baseline` (áp dụng chính sách `sysctl` chống giả mạo IP/SYN flood/ICMP redirect, ẩn địa chỉ con trỏ nhân `kptr_restrict=2`, hạn chế `dmesg` và `ptrace`, bật tường lửa `ufw default deny incoming` trong kịch bản `postinst`, kích hoạt `AppArmor Enforce`) và `kaola-gov-pki` (tích hợp `opensc`, `p11-kit`, `pcscd` cùng cấu hình tự động nạp `opensc-pkcs11.so` cho trình duyệt và LibreOffice, sẵn sàng nạp Root CA Quốc gia).
3. **Lớp 3 — Chuỗi cung ứng dựng ISO tái lập & SBOM:** Toàn bộ quá trình tạo ảnh cài đặt (`build-iso.sh`) chạy trong container Docker sử dụng `debian live-build`. Ngay sau khi dựng ảnh `iso-hybrid`, pipeline tự động tính mã băm toàn vẹn `SHA-256` và chạy `syft dir:chroot -o cyclonedx-json` để xuất danh mục **CycloneDX 1.7 SBOM** cho toàn bộ hệ thống tệp gốc, làm đầu vào cho bước quét lỗ hổng CVE (`Trivy`) trong CI (`build-iso.yml`).
4. **Lớp 4 — Kho ứng dụng GitOps 3 tầng tin cậy (`Kaola Store`):** Không tạo định dạng gói mới mà điều phối thống nhất 4 định dạng (`deb`, `flatpak`, `pwa`, `appimage`) thông qua kho `store-recipes/` với 3 tầng tin cậy: `official` (phần mềm lõi do Kaola phát triển và bảo hành), `verified` (phần mềm nguồn mở/đối tác uy tín đã kiểm định), và `community` (ứng dụng cộng đồng đóng góp, bắt buộc chạy cô lập sandbox).

```mermaid
flowchart TB
    L4["Lớp 4: Kaola Store GitOps (3 tầng tin cậy: official / verified / community)\n+ Enhanced B2G Policy Gate (Schema + Sandbox + HTTPS + Integrity)"]
    L3["Lớp 3: Pipeline dựng ISO tái lập (Docker + Debian live-build)\n-> Ảnh ISO + SHA-256 + CycloneDX 1.7 SBOM (Syft) + Quét CVE (Trivy)"]
    L2["Lớp 2: Gia cố B2G & Đặc thù VN\n(kaola-security-baseline: sysctl/UFW/AppArmor | kaola-gov-pki: PKCS#11/OpenSC)"]
    L1["Lớp 1: Nền tảng Debian Stable + Kernel LTS + Zero-Snap/Zero-Telemetry\n+ Btrfs/Snapper/grub-btrfs (1-click Rollback) + LUKS2"]
    L4 --> L3 --> L2 --> L1
```

*Hình 1. Kiến trúc an toàn thông tin 4 lớp và chuỗi cung ứng phần mềm của hệ điều hành KaolaOS.*

### 3.2. Mô hình Cổng chính sách B2G nâng cao cho kho ứng dụng GitOps

Trong quy trình kiểm định hiện hành (`validate-store-recipes.yml`), mỗi tệp mô tả ứng dụng `store-recipes/apps/<app-id>/recipe.yaml` được kiểm tra cú pháp theo lược đồ `recipe.schema.json` (gồm 9 trường bắt buộc: `id`, `name`, `summary_vi`, `category`, `format`, `trust_tier`, `license`, `maintainer`, `source`). Tuy nhiên, kiểm tra JSON Schema thuần túy chỉ xác thực được *kiểu dữ liệu* mà không thể phát hiện các vi phạm *ngữ nghĩa bảo mật*. Do đó, bài báo đề xuất bổ sung **Cổng chính sách B2G nâng cao (Enhanced B2G Policy Gate)** thực thi bốn quy tắc bắt buộc trước khi cho phép gộp Pull Request:

1. **Ràng buộc cô lập theo tầng tin cậy (Tiered Sandbox Enforcement):** Mọi ứng dụng thuộc tầng `community` bắt buộc sử dụng định dạng cô lập `flatpak` hoặc `pwa`; từ chối tuyệt đối định dạng có quyền quản trị hệ thống (`deb`) hoặc nhị phân không cô lập (`appimage`).
2. **Ràng buộc kênh truyền mã hóa (Strict HTTPS Transport):** Từ chối mọi `source.url` sử dụng giao thức không mã hóa hoặc nguy hiểm (`http://`, `file://`, `javascript:`).
3. **Ràng buộc neo toàn vẹn (Integrity Anchor):** Mọi gói nguồn `upstream_deb` tải ngoài kho chuẩn bắt buộc khai báo mã băm `sha256` hoặc tham chiếu kho đã ký GPG (`ref`).
4. **Tính đầy đủ nguồn PWA:** Mọi ứng dụng loại `pwa_url` bắt buộc khai báo đích `url` HTTPS hợp lệ.

---

## IV. THỰC NGHIỆM VÀ ĐÁNH GIÁ

Toàn bộ thực nghiệm được tự động hóa bằng kịch bản kiểm định tái lập (`docs/paper-isj/kaolaos_paper_eval.py`) chạy trực tiếp trên kho mã nguồn và 10 bản dựng ảnh ISO thực tế của dự án KaolaOS. Toàn bộ dữ liệu gốc và kết quả từng mục được xuất lưu dưới dạng tệp CSV phục vụ kiểm chứng.

### 4.1. Thí nghiệm 1: Đánh giá chuỗi cung ứng và CycloneDX 1.7 SBOM qua 10 phiên bản dựng ISO

Thí nghiệm phân tích toàn bộ 10 phiên bản phát hành liên tiếp từ `0.1-alpha` đến `1.0-beta` trong thư mục `iso-build/out/`. Kết quả tổng hợp tại Bảng 1 cho thấy **10/10 (100%)** phiên bản đều sinh đầy đủ tệp mã băm toàn vẹn `SHA-256` đúng định dạng 64 ký tự thập lục phân và tệp **CycloneDX 1.7 SBOM** hợp lệ.

*Bảng 1. Thống kê ảnh ISO, CycloneDX 1.7 SBOM và mức tăng trưởng thành phần qua 10 phiên bản dựng KaolaOS.*

| Phiên bản | Kích thước ISO (MB) | Kích thước SBOM (MB) | Tổng mục SBOM | Gói `.deb` | Mục `kaola-*` | SHA-256 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `0.1-alpha` | 1.726,31 | 35,07 | 95.411 | 1.637 | 12 | Hợp lệ |
| `0.2-alpha` | 1.754,84 | 51,35 | 154.459 | 1.635 | 14 | Hợp lệ |
| `0.3-alpha` | 1.754,84 | 51,36 | 154.474 | 1.637 | 16 | Hợp lệ |
| `0.4-alpha` | 1.765,59 | 51,36 | 154.475 | 1.637 | 16 | Hợp lệ |
| `0.5-alpha` | 1.763,86 | 51,36 | 154.474 | 1.637 | 16 | Hợp lệ |
| `0.6-alpha` | 2.219,66 | 52,65 | 158.646 | 1.650 | 24 | Hợp lệ |
| `0.7-alpha` | 2.324,59 | 58,57 | 179.553 | 1.700 | 24 | Hợp lệ |
| `0.8-alpha` | 2.336,00 | 58,66 | 179.886 | 1.704 | 24 | Hợp lệ |
| `0.9-alpha` | 1.908,75 | 57,63 | 176.485 | 1.726 | 34 | Hợp lệ |
| **`1.0-beta`** | **2.083,72** | **57,64** | **176.532** | **1.730** | **36** | **Hợp lệ** |

Phân tích cấu trúc chi tiết tệp SBOM của bản `1.0-beta` (176.532 mục) cho thấy: 170.731 mục là bản ghi tệp hệ thống trong chroot (96,71%), 4.026 mục `generic` (2,28%), **1.730 gói `.deb`** (0,98%), 35 gói `pypi`, 7 gói `golang`, 2 gói `maven` và 1 mô tả hệ điều hành. Đáng chú ý, từ bản `0.8-alpha` (2.336,00 MB) sang `0.9-alpha` (1.908,75 MB) và `1.0-beta` (2.083,72 MB), dung lượng ISO đã được tối ưu giảm 252,28 MB (10,8%) dù số gói lõi tùy biến `kaola-*` tăng từ 12 gói duy nhất (24 mục SBOM) lên **18 gói duy nhất (36 mục SBOM)**, phản ánh quá trình tinh gọn chuỗi cung ứng hiệu quả.

Kiểm chứng sự hiện diện của các thành phần bảo mật và B2G cốt lõi trực tiếp trong SBOM của `1.0-beta` (Bảng 2) xác nhận đầy đủ toàn bộ các gói nền tảng an toàn, PKI và loại bỏ hoàn toàn `snapd`.

*Bảng 2. Kiểm chứng sự hiện diện các thành phần bảo mật, khôi phục và PKI trong SBOM KaolaOS 1.0-beta.*

| Nhóm chức năng | Thành phần kiểm chứng trong SBOM | Phiên bản thực tế (`1.0-beta`) | Trạng thái |
| :--- | :--- | :---: | :---: |
| Gia cố & Tường lửa | `apparmor` / `ufw` / `nftables` | `3.0.8-3` / `0.36.2-1` / `1.0.6-2+deb12u2` | Có mặt |
| Khôi phục & Mã hóa | `btrfs-progs` / `cryptsetup` | `6.2-1+deb12u2` / `2:2.6.1-4~deb12u2` | Có mặt |
| PKI & Chữ ký số VN | `opensc` / `p11-kit` / `pcscd` | `0.23.0-0.3+deb12u3` / `0.24.1-2` / `1.9.9-2` | Có mặt |
| Gói lõi Kaola | `kaola-security-baseline`, `kaola-gov-pki`, `kaola-i18n-vi`, `kaola-printers-vn`, `kaola-store` | `0.1.0-1` – `0.9.6-1` | Có mặt (18 gói) |
| Kiểm soát tự chủ | `snapd` (kho đóng nguồn Canonical) | — | **Đã loại bỏ (ABSENT)** |

### 4.2. Thí nghiệm 2: Kiểm toán 58 tệp `recipe.yaml` thực tế và kiểm thử đối kháng GitOps

Thí nghiệm kiểm toán toàn bộ **58 tệp `recipe.yaml`** đang tồn tại trong `store-recipes/apps/` (thời gian kiểm định toàn bộ 58 tệp chỉ mất **191,83 ms**). Phân bố thực tế gồm: 10 ứng dụng `official` (17,2%), 34 ứng dụng `verified` (58,6%), và 14 ứng dụng `community` (24,1%); theo định dạng gồm 23 `flatpak`, 20 `deb` và 15 `pwa`.

Kết quả kiểm toán tự động ghi nhận hai phát hiện thực tiễn quan trọng:
* **100% (14/14)** ứng dụng tầng `community` tuân thủ nghiêm ngặt chính sách cô lập sandbox (`flatpak`/`pwa`), không có ứng dụng cộng đồng nào sử dụng gói `deb`.
* Hệ thống kiểm toán phát hiện kịp thời hai độ lệch cấu hình trong giai đoạn beta: (i) **17/58** ứng dụng sử dụng danh mục `category: games` chưa được bổ sung vào danh sách `enum` của `recipe.schema.json` (dẫn tới 41/58 = 70,7% đạt schema cơ sở); và (ii) **20/58** ứng dụng `upstream_deb` mới dựa vào chữ ký GPG của kho APT mà chưa ghim trực tiếp trường `sha256`/`ref` trong từng tệp `recipe.yaml` (dẫn tới 29/58 = 50,0% đạt mức siết chặt tuyệt đối của Policy Gate).

Tiếp theo, để đánh giá sức chống chịu của đường ống GitOps trước các cuộc tấn công chuỗi cung ứng qua Pull Request, nghiên cứu xây dựng bộ **20 kịch bản kiểm thử đối kháng (Adversarial PR Suite)** chia 5 nhóm (`A1–A5`). Kết quả so sánh giữa bộ kiểm tra JSON Schema cơ sở và Cổng chính sách B2G nâng cao được trình bày ở Bảng 3.

*Bảng 3. So sánh hiệu quả chặn tấn công chuỗi cung ứng GitOps trên 20 kịch bản PR đối kháng.*

| Nhóm kịch bản tấn công PR | Số ca | Base JSON Schema chặn | Enhanced B2G Policy Gate chặn | Lỗ hổng bị bỏ sót nếu chỉ dùng Schema cơ sở |
| :--- | :---: | :---: | :---: | :--- |
| `A1`: Thiếu trường bắt buộc (`id`, `license`, `maintainer`, `source`) | 4 | 4 / 4 (100%) | 4 / 4 (100%) | Không |
| `A2`: Tiêm chuỗi độc hại vào `id` (`../etc/passwd`, `;rm -rf`, khoảng trắng) | 4 | 4 / 4 (100%) | 4 / 4 (100%) | Không |
| `A3`: Leo thang tầng tin cậy & vượt rào sandbox (`community` dùng `deb`/`appimage`, `snap`) | 4 | 2 / 4 (50%) | **4 / 4 (100%)** | Bỏ lọt `community` dùng `deb` và `appimage` |
| `A4`: Nguồn tải không an toàn (`http://`, `file://`, `javascript:`, `deb` thiếu hash) | 4 | 1 / 4 (25%) | **4 / 4 (100%)** | Bỏ lọt `http://`, `file://` và `upstream_deb` thiếu hash |
| `A5`: Sai phạm metadata / enum (`category`, `summary_vi`, `source.type`) | 4 | 4 / 4 (100%) | 4 / 4 (100%) | Không |
| **Tổng cộng** | **20** | **15 / 20 (75,0%)** | **20 / 20 (100,0%)** | **Khắc phục hoàn toàn khoảng trống 25,0%** |

### 4.3. Thí nghiệm 3: Đối chiếu cấu hình gia cố nền tảng theo chuẩn CIS Debian Benchmark

Thí nghiệm kiểm tra tự động các tham số cấu hình trực tiếp trong gói `kaola-security-baseline` (`99-kaola-hardening.conf`, `debian/postinst`) và `kaola-gov-pki` (`kaola-vn-tokens.module`), đối chiếu với cấu hình mặc định của Debian 12 gốc trên 14 kiểm soát an toàn trọng yếu (Bảng 4). Kết quả xác nhận **14/14 (100%)** kiểm soát được cấu hình nhất quán trong mã nguồn đóng gói.

*Bảng 4. Đối chiếu các kiểm soát gia cố bảo mật và đặc thù B2G giữa Debian 12 mặc định và KaolaOS 1.0-beta.*

| Mã tham chiếu | Kiểm soát an toàn thông tin | Cấu hình KaolaOS `1.0-beta` | Debian 12 mặc định | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| `CIS-3.2.1` | Chống giả mạo địa chỉ IP (`rp_filter`) | `net.ipv4.conf.all.rp_filter = 1` | `0` (tắt) | Đạt |
| `CIS-3.2.2` | Chống tấn công SYN flood | `net.ipv4.tcp_syncookies = 1` | `1` (bật) | Đạt |
| `CIS-3.2.3/4` | Chặn nhận & gửi ICMP Redirects (IPv4/IPv6) | `accept_redirects = 0`, `send_redirects = 0` | `1` (cho phép) | Đạt |
| `CIS-3.2.5` | Chặn định tuyến nguồn (Source Routing) | `accept_source_route = 0` | Chưa khóa đồng bộ | Đạt |
| `CIS-1.5.x` | Ẩn con trỏ nhân, hạn chế `dmesg` & `ptrace` | `kptr_restrict=2`, `dmesg_restrict=1`, `ptrace_scope=1` | `0` (mở) | Đạt |
| `CIS-3.5.1` | Tường lửa host-based mặc định chặn inbound | `ufw default deny incoming` + bật sẵn | Không cài/tắt | Đạt |
| `CIS-1.6.1` | Kiểm soát truy cập bắt buộc (MAC) | `AppArmor Enforce` | Ít profile | Đạt |
| `B2G-Supply` | Loại bỏ Snap & Telemetry ngoài lãnh thổ | Không cài `snapd`, Zero Telemetry | Không chuẩn hóa | Đạt |
| `B2G-Recovery` | Khôi phục tức thời CoW & Mã hóa đĩa | `Btrfs + Snapper + grub-btrfs + LUKS2` | `ext4` mặc định | Đạt |
| `B2G-SBOM` | Minh bạch chuỗi cung ứng mỗi bản phát hành | CycloneDX 1.7 SBOM (`Syft`) + `SHA-256` | Không có sẵn | Đạt |
| `B2G-PKI` | Tích hợp PKCS#11 USB Token trình duyệt/Office | `opensc-pkcs11.so` qua `p11-kit` | Chưa cấu hình | Đạt |

---

## V. THẢO LUẬN

Các kết quả thực nghiệm cho thấy ba bài học quan trọng đối với việc xây dựng hệ điều hành tự chủ phục vụ khu vực công tại Việt Nam:

1. **Giá trị của kiểm định định lượng tự động trong phát triển hệ điều hành:** Việc chạy kiểm toán trên 58 tệp `recipe.yaml` thực tế đã chỉ ra ngay độ lệch giữa danh mục ứng dụng (`category: games`) và lược đồ `recipe.schema.json`, cũng như sự cần thiết của việc bổ sung mã băm `sha256`/tham chiếu `ref` cho các gói `upstream_deb`. Phát hiện này cho thấy quy trình kiểm thử tự động trong CI (`validate-store-recipes.yml`) cần được nâng cấp ngay lên **Enhanced B2G Policy Gate** nhằm loại bỏ hoàn toàn 25% khoảng trống bảo mật (sandbox bypass và giao thức không mã hóa) mà JSON Schema thuần túy không phát hiện được.
2. **Đánh đổi giữa độ chi tiết của SBOM và chi phí quản trị:** Tệp CycloneDX 1.7 SBOM của KaolaOS `1.0-beta` có dung lượng 57,64 MB (176.532 mục) do `syft dir:chroot` kiểm kê tới từng tệp hệ thống. Mức độ chi tiết này rất có lợi cho điều tra số (forensics) và đối chiếu toàn vẹn tệp, song làm tăng thời gian phân tích tự động. Trong triển khai thực tế ở giai đoạn LTS, nên xuất song song hai bản SBOM: bản *package-level* gọn nhẹ (chỉ gồm ~1.730 gói `.deb` và thư viện ngôn ngữ) để quét CVE nhanh hàng ngày bằng Trivy, và bản *full-chroot* lưu trữ phục vụ kiểm định ATTT định kỳ.
3. **Giới hạn hiện tại của nghiên cứu:** Thực nghiệm trong bài báo tập trung vào kiểm chứng tĩnh chuỗi cung ứng (SBOM qua 10 bản dựng ISO), kiểm thử đối kháng pipeline GitOps và kiểm toán cấu hình gia cố. Các đánh giá động trên máy trạm vật lý — bao gồm điểm kiểm chuẩn `Lynis`/`OpenSCAP` trực tiếp sau cài đặt, thời gian khôi phục thực tế (RTO) khi rollback Btrfs từ màn hình GRUB, và mức suy giảm I/O khi bật LUKS2 trên máy RAM 4 GB — là nội dung tiếp theo sẽ được thực hiện trong giai đoạn thí điểm (pilot) tại các cơ quan, đơn vị.

---

## VI. KẾT LUẬN

Bài báo đã trình bày kiến trúc an toàn thông tin 4 lớp của hệ điều hành Linux tự chủ **KaolaOS** cùng kết quả đánh giá thực nghiệm trên 10 phiên bản dựng ảnh ISO thực tế (`0.1-alpha` đến `1.0-beta`), 58 mô tả ứng dụng GitOps và 14 kiểm soát gia cố theo chuẩn CIS/B2G. Kết quả chứng minh tính khả thi cao của việc kết hợp nền tảng Debian Stable tinh gọn (không `snapd`, không telemetry) với chuỗi cung ứng minh bạch bằng CycloneDX 1.7 SBOM, mã băm SHA-256, tích hợp PKCS#11 và **Cổng chính sách B2G nâng cao** có khả năng chặn 100% kịch bản tấn công Pull Request thử nghiệm.

Trong thời gian tới, tác giả sẽ hoàn thiện ba hạng mục trọng tâm: (1) tích hợp trực tiếp Enhanced B2G Policy Gate và chế độ chặn phát hành tự động (`exit-code: 1` với CVE mức Critical trên Trivy) vào CI/CD; (2) mở rộng ma trận kiểm thử thực địa với các USB Token PKCS#11 của VNPT-CA, Viettel-CA, FPT-CA, BKAV-CA trên các cổng Thuế, BHXH và Dịch vụ công Quốc gia; và (3) tiến hành đánh giá hiệu năng động (`Lynis`, `fio`, thời gian rollback RTO) trên nhóm máy trạm văn phòng cấu hình thấp trong giai đoạn thí điểm B2G.

---

## TÀI LIỆU THAM KHẢO

[1] OpenKylin Community, *OpenKylin Operating System Architecture and Ecosystem Technical Overview*, 2024.  
[2] RusBITech, *Astra Linux Special Edition: Mandatory Access Control and Security Architecture*, Moscow, 2023.  
[3] C-DAC (Centre for Development of Advanced Computing), *BOSS Linux (Bharat Operating System Solutions) Technical Documentation*, Ministry of Electronics & IT, Government of India, 2024.  
[4] National Security Research Institute (NSR), *Gooroom Platform: Open-Source Cloud-Managed Secure OS Architecture*, Republic of Korea, 2022.  
[5] OWASP Foundation, *CycloneDX Software Bill of Materials (SBOM) Specification, Version 1.6/1.7*, ECMA-424, 2024–2025.  
[6] Linux Foundation, *Software Package Data Exchange (SPDX) Specification, ISO/IEC 5962:2021*, 2021.  
[7] M. Souppaya, K. Scarfone, và D. Dodson, *Secure Software Development Framework (SSDF) Version 1.1: Recommendations for Mitigating the Risk of Software Vulnerabilities*, NIST Special Publication 800-218, 2022.  
[8] Open Source Security Foundation (OpenSSF), *Supply-chain Levels for Software Artifacts (SLSA) Specification v1.0*, 2023.  
[9] Center for Internet Security (CIS), *CIS Debian Linux 12 Benchmark v1.0.0*, 2023.  
[10] Anchore, *Syft: CLI Tool and Library for Generating a Software Bill of Materials from Container Images and Filesystems*, [Trực tuyến]. Địa chỉ: https://github.com/anchore/syft.  
[11] Aqua Security, *Trivy: Comprehensive Vulnerability and Misconfiguration Scanner*, [Trực tuyến]. Địa chỉ: https://github.com/aquasecurity/trivy.  
[12] Debian Project, *Debian Live Manual & Reproducible Builds Documentation*, [Trực tuyến]. Địa chỉ: https://reproducible-builds.org/.

---

## THÔNG TIN TÁC GIẢ

**Nguyễn Bảo Trung** hiện là Giám đốc điều hành tại Công ty Cổ phần Kaola (Kaola JSC). Các hướng nghiên cứu và phát triển công nghệ chính của tác giả tập trung vào hệ điều hành nguồn mở tự chủ, an toàn chuỗi cung ứng phần mềm (SBOM, GitOps, Reproducible Builds), bảo mật trình duyệt web bằng ngôn ngữ Rust, hạ tầng khóa công khai (PKI/PKCS#11) và các giải pháp chuyển đổi số an toàn cho khu vực công và doanh nghiệp tại Việt Nam.  
*Email:* trung.nguyen@kaola.vn
