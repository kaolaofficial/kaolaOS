# KaolaOS ISO Build Pipeline (`live-build`)

Thư mục này chứa toàn bộ cấu hình để build ra file **KaolaOS ISO** theo cơ chế tái lập (**Reproducible Build**) sử dụng `debian live-build` chạy trong Docker container.

## Yêu cầu
- Máy chủ/máy trạm Linux có cài Docker (hoặc Podman) và hỗ trợ `--privileged` để mount chroot/squashfs.
- Dung lượng đĩa trống tối thiểu 20 GB.

## Cách build ISO cục bộ
```bash
cd iso-build
docker build -t kaolaos-builder .
docker run --rm --privileged -v "$PWD:/workspace" kaolaos-builder ./build-iso.sh
```

## Đầu ra sau khi build
- `kaolaos-alpha-amd64.iso` — File ảnh cài đặt boot được (UEFI + Legacy BIOS).
- `kaolaos-alpha-amd64.iso.sha256` — Mã băm kiểm toàn vẹn.
- `kaolaos-alpha-amd64.sbom.json` — Bảng kê thành phần phần mềm chuẩn CycloneDX (phục vụ kiểm định ATTT B2G).
