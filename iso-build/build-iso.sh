#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# KaolaOS Reproducible ISO Builder (Phase 1 - Debian Bookworm + Backports)
# ==============================================================================

DISTRO_NAME="kaolaos"
DISTRO_VERSION="${KAOLA_VERSION:-0.8-alpha}"
DEBIAN_SUITE="${DEBIAN_SUITE:-bookworm}"
ARCH="amd64"
MIRROR_URL="${KAOLA_MIRROR:-http://deb.debian.org/debian}"
SECURITY_MIRROR="${KAOLA_SECURITY_MIRROR:-http://security.debian.org/debian-security}"

echo "[KaolaOS] Cleaning previous build artifacts (keeping package cache)..."
lb clean || true

echo "[KaolaOS] Configuring Debian live-build..."
lb config \
    --distribution "${DEBIAN_SUITE}" \
    --architectures "${ARCH}" \
    --archive-areas "main contrib non-free non-free-firmware" \
    --backports true \
    --updates true \
    --security true \
    --mirror-bootstrap "${MIRROR_URL}" \
    --mirror-chroot "${MIRROR_URL}" \
    --mirror-chroot-security "${SECURITY_MIRROR}" \
    --mirror-binary "${MIRROR_URL}" \
    --mirror-binary-security "${SECURITY_MIRROR}" \
    --binary-images iso-hybrid \
    --bootloaders "grub-efi,syslinux" \
    --bootappend-live "boot=live components locales=vi_VN timezone=Asia/Ho_Chi_Minh keyboard-layouts=us" \
    --debian-installer none \
    --iso-application "KaolaOS ${DISTRO_VERSION}" \
    --iso-publisher "Kaola Technology (https://kaolaos.vn)" \
    --iso-volume "KAOLAOS_${DISTRO_VERSION}" \
    --apt-recommends true \
    --checksums sha256

echo "[KaolaOS] Building ISO image..."
lb build

OUTPUT_ISO="${DISTRO_NAME}-${DISTRO_VERSION}-${ARCH}.iso"
if [ -f "live-image-${ARCH}.hybrid.iso" ]; then
    mv "live-image-${ARCH}.hybrid.iso" "${OUTPUT_ISO}"
    sha256sum "${OUTPUT_ISO}" > "${OUTPUT_ISO}.sha256"
    echo "[KaolaOS] Generating CycloneDX SBOM from chroot..."
    syft dir:chroot -o cyclonedx-json > "${OUTPUT_ISO}.sbom.json"
    echo "[KaolaOS] Build completed: ${OUTPUT_ISO}"
else
    echo "[KaolaOS] ERROR: Expected ISO output not found!" >&2
    exit 1
fi
