#!/usr/bin/env bash
set -euo pipefail

# Khởi tạo khóa GPG và kho APT kaola-main (chỉ chạy 1 lần khi dựng server)
if ! gpg --list-secret-keys "KaolaOS Repository" >/dev/null 2>&1; then
    gpg --batch --passphrase '' --quick-gen-key "KaolaOS Repository <repo@kaolaos.vn>" default default never
fi

mkdir -p /var/www/kaola-repo
gpg --export "KaolaOS Repository" > /var/www/kaola-repo/kaolaos-archive-keyring.gpg

aptly repo create -distribution=bookworm -component=main kaola-main || true
echo "[KaolaRepo] Đã khởi tạo khóa GPG & kho kaola-main thành công."
