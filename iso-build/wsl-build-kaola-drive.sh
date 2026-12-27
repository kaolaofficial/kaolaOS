#!/usr/bin/env bash
# ==============================================================================
# Build Kaola Drive 2.0.0 Desktop (Rust + Tauri v2) as a Debian 12 Bookworm .deb
# Replaces the legacy 97 MB Electron build with a tiny native Rust binary.
# ==============================================================================
set -euo pipefail

CHROOT="/root/debian-builder"
SRC_WIN="/mnt/c/laragon/www/Kaola-Drive-Destop"
OUT_DIR="/mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs"
REPO_UPLOAD="/mnt/c/laragon/www/kaolaOS/iso-build/out/repo-upload"
BUILD_IN_CHROOT="/root/kaola-drive-src"

if [ ! -d "$CHROOT" ]; then
  echo "[ERROR] Debian Bookworm chroot not found at $CHROOT"
  exit 1
fi

echo "==> [1/4] Preparing Debian 12 Bookworm chroot mounts..."
cleanup() {
  umount -lf "$CHROOT/dev/pts" 2>/dev/null || true
  umount -lf "$CHROOT/dev" 2>/dev/null || true
  umount -lf "$CHROOT/sys" 2>/dev/null || true
  umount -lf "$CHROOT/proc" 2>/dev/null || true
}
trap cleanup EXIT

mountpoint -q "$CHROOT/proc" || mount -t proc proc "$CHROOT/proc"
mountpoint -q "$CHROOT/sys" || mount -t sysfs sys "$CHROOT/sys"
mountpoint -q "$CHROOT/dev" || mount --bind /dev "$CHROOT/dev"
mountpoint -q "$CHROOT/dev/pts" || mount --bind /dev/pts "$CHROOT/dev/pts"
cp -L /etc/resolv.conf "$CHROOT/etc/resolv.conf" 2>/dev/null || true

echo "==> [2/4] Syncing Kaola Drive Rust source into chroot..."
mkdir -p "$CHROOT$BUILD_IN_CHROOT"
rsync -a --delete \
  --exclude 'target/' \
  --exclude 'dist/' \
  --exclude 'KaolaDrive/' \
  --exclude '.git/' \
  "$SRC_WIN/" "$CHROOT$BUILD_IN_CHROOT/"

echo "==> [3/4] Building Kaola Drive 2.0.0 .deb (release) in Bookworm chroot..."
chroot "$CHROOT" /bin/bash -euo pipefail -c '
  export PATH="/root/.cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
  cd /root/kaola-drive-src/crates/kaola-drive-desktop
  cargo tauri build --bundles deb
'

echo "==> [4/4] Replacing legacy 1.0.2 Electron .deb with 2.0.0 Rust .deb..."
mkdir -p "$OUT_DIR" "$REPO_UPLOAD"
rm -f "$OUT_DIR"/kaola-drive_1.0.2_amd64.deb "$REPO_UPLOAD"/kaola-drive_1.0.2_amd64.deb

DEB_FILES=("$CHROOT$BUILD_IN_CHROOT"/target/release/bundle/deb/*.deb)
if [ ! -e "${DEB_FILES[0]}" ]; then
  echo "[ERROR] No .deb file generated!"
  exit 1
fi

for deb in "${DEB_FILES[@]}"; do
  PKG_NAME="$(dpkg-deb -f "$deb" Package)"
  PKG_VER="$(dpkg-deb -f "$deb" Version)"
  PKG_ARCH="$(dpkg-deb -f "$deb" Architecture)"
  BASENAME="${PKG_NAME}_${PKG_VER}_${PKG_ARCH}.deb"
  cp -f "$deb" "$OUT_DIR/$BASENAME"
  cp -f "$deb" "$REPO_UPLOAD/$BASENAME"
  echo "------------------------------------------------------------"
  echo "BUILT: $OUT_DIR/$BASENAME"
  ls -lh "$OUT_DIR/$BASENAME"
  dpkg-deb -I "$OUT_DIR/$BASENAME" | grep -E "Package:|Version:|Architecture:|Depends:|Description:" || true
  sha256sum "$OUT_DIR/$BASENAME"
  echo "------------------------------------------------------------"
done

echo "==> DONE!"
