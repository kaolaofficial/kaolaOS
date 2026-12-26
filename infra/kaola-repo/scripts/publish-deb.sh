#!/usr/bin/env bash
set -euo pipefail

# Nạp toàn bộ file .deb mới trong /incoming vào kho kaola-main, ký số GPG và xuất bản
if ! ls /incoming/*.deb >/dev/null 2>&1; then
    echo "[KaolaRepo] Không có file .deb mới trong /incoming."
    exit 0
fi

aptly repo add kaola-main /incoming/*.deb
rm -f /incoming/*.deb

# Luôn đảm bảo cấu hình FileSystemPublishEndpoints tồn tại kể cả khi container vừa recreate
cat << 'EOF' > /root/.aptly.conf
{
  "FileSystemPublishEndpoints": {
    "public": {
      "rootDir": "/var/www/kaola-repo",
      "linkMethod": "copy"
    }
  }
}
EOF

if aptly publish list -raw | grep -q "bookworm"; then
    aptly publish update -batch -passphrase='' bookworm filesystem:public:apt
else
    aptly publish repo -batch -passphrase='' -architectures="amd64,all" kaola-main filesystem:public:apt
fi

echo "[KaolaRepo] Đã ký số GPG và xuất bản bản cập nhật lên repo.kaolaos.vn thành công!"
