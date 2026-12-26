#!/usr/bin/env bash
# ==============================================================================
# Build Kaola Office 3.0 Desktop (Rust + Tauri v2, Zero ONLYOFFICE) as a
# Debian 12 Bookworm .deb inside /root/debian-builder chroot.
# Prerequisite: frontend dist is built at C:\laragon\www\kaolaoffice-destop\apps\desktop\dist
# ==============================================================================
set -euo pipefail

CHROOT="/root/debian-builder"
SRC_WIN="/mnt/c/laragon/www/kaolaoffice-destop"
OUT_DIR="/mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs"
BUILD_IN_CHROOT="/root/kaola-office-src"

if [ ! -d "$CHROOT" ]; then
  echo "[ERROR] Debian Bookworm chroot not found at $CHROOT"
  exit 1
fi

if [ ! -d "$SRC_WIN/apps/desktop/dist" ]; then
  echo "[ERROR] Frontend dist not found at $SRC_WIN/apps/desktop/dist. Run npm --workspace=@kaola/desktop run build first."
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

echo "==> [2/4] Syncing Kaola Office desktop (dist + src-tauri) into chroot..."
mkdir -p "$CHROOT$BUILD_IN_CHROOT/apps/desktop"
rsync -a --delete \
  --exclude 'src-tauri/target/' \
  --exclude 'node_modules/' \
  "$SRC_WIN/apps/desktop/" "$CHROOT$BUILD_IN_CHROOT/apps/desktop/"

echo "==> [3/4] Building Kaola Office 3.0 .deb (release) in Bookworm chroot..."
chroot "$CHROOT" /bin/bash -euo pipefail -c '
  export PATH="/root/.cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
  cd /root/kaola-office-src/apps/desktop/src-tauri
  cargo tauri build --bundles deb --config '\''{"build":{"beforeBuildCommand":""}}'\''
'

echo "==> [4/4] Copying .deb artifact to $OUT_DIR..."
mkdir -p "$OUT_DIR"
DEB_FILES=("$CHROOT$BUILD_IN_CHROOT"/apps/desktop/src-tauri/target/release/bundle/deb/*.deb)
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
  echo "------------------------------------------------------------"
  echo "BUILT: $OUT_DIR/$BASENAME"
  ls -lh "$OUT_DIR/$BASENAME"
  dpkg-deb -I "$OUT_DIR/$BASENAME" | grep -E "Package:|Version:|Architecture:|Depends:|Description:" || true
  sha256sum "$OUT_DIR/$BASENAME"
  echo "------------------------------------------------------------"
done

echo "==> DONE!"
