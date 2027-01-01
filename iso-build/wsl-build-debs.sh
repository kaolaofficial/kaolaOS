#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

echo "[KaolaOS] Installing build toolchain in WSL2..."
apt-get update -qq
apt-get install -y -qq \
    live-build debootstrap squashfs-tools xorriso isolinux syslinux-common \
    grub-pc-bin grub-efi-amd64-bin mtools dosfstools debhelper dpkg-dev \
    build-essential curl ca-certificates gnupg debian-archive-keyring

if ! command -v syft >/dev/null 2>&1; then
    echo "[KaolaOS] Installing Syft (SBOM generator)..."
    curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
fi

echo "[KaolaOS] Syncing workspace to native ext4 (/root/kaolaos-build)..."
rm -rf /root/kaolaos-build
mkdir -p /root/kaolaos-build
cp -r /mnt/c/laragon/www/kaolaOS/packages /root/kaolaos-build/
mkdir -p /root/kaolaos-build/iso-build
rsync -a --exclude 'out/' /mnt/c/laragon/www/kaolaOS/iso-build/ /root/kaolaos-build/iso-build/
mkdir -p /root/kaolaos-build/packages/kaola-store/usr/share/kaola-store
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-store/dist /root/kaolaos-build/packages/kaola-store/usr/share/kaola-store/
mkdir -p /root/kaolaos-build/packages/kaola-welcome/usr/share/kaola-welcome
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-welcome/dist /root/kaolaos-build/packages/kaola-welcome/usr/share/kaola-welcome/
mkdir -p /root/kaolaos-build/packages/kaola-files/usr/share/kaola-files
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-files/dist /root/kaolaos-build/packages/kaola-files/usr/share/kaola-files/
mkdir -p /root/kaolaos-build/packages/kaola-settings/usr/share/kaola-settings
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-settings/dist /root/kaolaos-build/packages/kaola-settings/usr/share/kaola-settings/
mkdir -p /root/kaolaos-build/packages/kaola-xml-viewer/usr/share/kaola-xml-viewer
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-xml-viewer/dist /root/kaolaos-build/packages/kaola-xml-viewer/usr/share/kaola-xml-viewer/
mkdir -p /root/kaolaos-build/packages/kaola-crm/usr/share/kaola-crm
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-crm/dist /root/kaolaos-build/packages/kaola-crm/usr/share/kaola-crm/
mkdir -p /root/kaolaos-build/packages/kaola-pos/usr/share/kaola-pos
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-pos/dist /root/kaolaos-build/packages/kaola-pos/usr/share/kaola-pos/
mkdir -p /root/kaolaos-build/packages/kaola-games/usr/share/kaola-games
cp -r /mnt/c/laragon/www/kaolaOS/apps/kaola-games/dist /root/kaolaos-build/packages/kaola-games/usr/share/kaola-games/

# Chuẩn hóa quyền file (chép từ Windows NTFS sẽ bị 0777) và line endings
find /root/kaolaos-build -type f -exec chmod 644 {} +
find /root/kaolaos-build -type f \( \
    -name '*.sh' -o -name 'rules' -o -name 'postinst' -o -name 'control' \
    -o -name 'changelog' -o -name 'install' -o -name '*.chroot' -o -name '*.conf' \
    -o -name '.hidden' -o -name '*.rules' -o -name '*.module' -o -name '*.toml' \
    -o -name '*.service' -o -name '*.override' -o -name '*.desktop' -o -name '*.desc' \
    -o -name 'kaola-store' -o -name 'kaola-welcome' -o -name 'kaola-files' -o -name 'kaola-settings' -o -name 'kaola-xml-viewer' -o -name 'kaola-crm' -o -name 'kaola-pos' -o -name 'kaola-games' -o -name 'kaola-office' -o -name 'kaola-layout-apply' -o -name 'kaola-init-folders' \
\) -exec sed -i 's/\r$//' {} +
find /root/kaolaos-build -type f \( -name '*.sh' -o -name '*.hook.chroot' -o -name 'kaola-store' -o -name 'kaola-welcome' -o -name 'kaola-files' -o -name 'kaola-settings' -o -name 'kaola-xml-viewer' -o -name 'kaola-crm' -o -name 'kaola-pos' -o -name 'kaola-games' -o -name 'kaola-office' -o -name 'kaola-layout-apply' -o -name 'kaola-init-folders' \) -exec chmod 755 {} +

mkdir -p /root/kaolaos-build/iso-build/config/packages.chroot
mkdir -p /mnt/c/laragon/www/kaolaOS/iso-build/out/debs

for pkg in /root/kaolaos-build/packages/kaola-*; do
    if [ -d "$pkg/debian" ]; then
        echo "=== Building $(basename "$pkg") ==="
        chmod +x "$pkg/debian/rules"
        [ -f "$pkg/debian/postinst" ] && chmod +x "$pkg/debian/postinst"
        (cd "$pkg" && dpkg-buildpackage -us -uc -b)
    fi
done

cp /root/kaolaos-build/packages/*.deb /root/kaolaos-build/iso-build/config/packages.chroot/
cp /root/kaolaos-build/packages/*.deb /mnt/c/laragon/www/kaolaOS/iso-build/out/debs/
if ls /mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs/*.deb >/dev/null 2>&1; then
    cp /mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs/*.deb /root/kaolaos-build/iso-build/config/packages.chroot/
fi

echo "[KaolaOS] Built .deb packages:"
ls -lh /root/kaolaos-build/iso-build/config/packages.chroot/
