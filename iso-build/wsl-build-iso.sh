#!/usr/bin/env bash
set -euo pipefail

BUILDER_DIR="/root/debian-builder"
WORK_DIR="${BUILDER_DIR}/workspace"
OUT_WIN="/mnt/c/laragon/www/kaolaOS/iso-build/out"

cleanup() {
    umount -lf "${BUILDER_DIR}/dev/pts" 2>/dev/null || true
    umount -lf "${BUILDER_DIR}/dev" 2>/dev/null || true
    umount -lf "${BUILDER_DIR}/proc" 2>/dev/null || true
    umount -lf "${BUILDER_DIR}/sys" 2>/dev/null || true
}
trap cleanup EXIT

if [ ! -f "${BUILDER_DIR}/usr/bin/lb" ]; then
    echo "[KaolaOS] Bootstrapping clean Debian Bookworm live-build environment..."
    rm -rf "${BUILDER_DIR}"
    debootstrap --arch=amd64 bookworm "${BUILDER_DIR}" http://deb.debian.org/debian
    cp /etc/resolv.conf "${BUILDER_DIR}/etc/resolv.conf"
    mount --bind /dev "${BUILDER_DIR}/dev"
    mount --bind /dev/pts "${BUILDER_DIR}/dev/pts"
    mount -t proc proc "${BUILDER_DIR}/proc"
    mount -t sysfs sysfs "${BUILDER_DIR}/sys"
    chroot "${BUILDER_DIR}" /bin/bash -c "
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -qq
        apt-get install -y -qq live-build debootstrap squashfs-tools xorriso isolinux syslinux-common grub-pc-bin grub-efi-amd64-bin mtools dosfstools ca-certificates gnupg
    "
else
    cp /etc/resolv.conf "${BUILDER_DIR}/etc/resolv.conf"
    mount --bind /dev "${BUILDER_DIR}/dev"
    mount --bind /dev/pts "${BUILDER_DIR}/dev/pts"
    mount -t proc proc "${BUILDER_DIR}/proc"
    mount -t sysfs sysfs "${BUILDER_DIR}/sys"
fi

# Copy Syft binary into builder so build-iso.sh can generate CycloneDX SBOM
cp /usr/local/bin/syft "${BUILDER_DIR}/usr/local/bin/syft"
chmod +x "${BUILDER_DIR}/usr/local/bin/syft"

echo "[KaolaOS] Syncing iso-build + Kaola .deb packages (preserving packages.chroot cache only)..."
mkdir -p "${BUILDER_DIR}/lb-pkg-cache"
if [ -d "${WORK_DIR}/cache/packages.chroot" ]; then
    cp -an "${WORK_DIR}/cache/packages.chroot/"* "${BUILDER_DIR}/lb-pkg-cache/" 2>/dev/null || true
fi
rm -rf "${WORK_DIR}"
cp -r /root/kaolaos-build/iso-build "${WORK_DIR}"
mkdir -p "${WORK_DIR}/cache/packages.chroot"
cp -a "${BUILDER_DIR}/lb-pkg-cache/"* "${WORK_DIR}/cache/packages.chroot/" 2>/dev/null || true
chmod +x "${WORK_DIR}/build-iso.sh"

echo "[KaolaOS] Running Debian Bookworm live-build (kaolaos-0.8-alpha-amd64.iso)..."
chroot "${BUILDER_DIR}" /bin/bash -c "cd /workspace && KAOLA_VERSION=0.8-alpha ./build-iso.sh"

mkdir -p "${OUT_WIN}"
cp "${WORK_DIR}"/kaolaos-0.8-alpha-amd64.iso* "${OUT_WIN}/"
echo "[KaolaOS] ISO build finished and copied to ${OUT_WIN}:"
ls -lh "${OUT_WIN}"/kaolaos-0.8-alpha-amd64.iso*
