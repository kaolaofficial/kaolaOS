#!/usr/bin/env bash
# ==============================================================================
# Build Kaola Chat Desktop (Rust + Tauri v2) as a Debian 12 Bookworm .deb
# Runs inside the /root/debian-builder Bookworm chroot so glibc (2.36) and
# libwebkit2gtk-4.1 match KaolaOS 0.8-Alpha 100%.
# ==============================================================================
set -euo pipefail

CHROOT="/root/debian-builder"
SRC_WIN="/mnt/c/laragon/www/kaola-chat-destop"
OUT_DIR="/mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs"
BUILD_IN_CHROOT="/root/kaola-chat-src"

if [ ! -d "$CHROOT" ]; then
  echo "[ERROR] Debian Bookworm chroot not found at $CHROOT"
  exit 1
fi

if [ ! -d "$SRC_WIN" ]; then
  echo "[ERROR] Kaola Chat source not found at $SRC_WIN"
  exit 1
fi

echo "==> [1/5] Preparing Debian 12 Bookworm chroot mounts..."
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

echo "==> [2/5] Syncing Kaola Chat source into chroot (excluding Windows target/)..."
mkdir -p "$CHROOT$BUILD_IN_CHROOT"
rsync -a --delete \
  --exclude 'target/' \
  --exclude 'node_modules/' \
  --exclude '.git/' \
  "$SRC_WIN/" "$CHROOT$BUILD_IN_CHROOT/"

echo "==> [3/5] Installing Bookworm Tauri v2 build dependencies + Rust stable + tauri-cli..."
chroot "$CHROOT" /bin/bash -euo pipefail -c '
  export DEBIAN_FRONTEND=noninteractive
  export PATH="/root/.cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

  apt-get update -qq
  apt-get install -y -qq --no-install-recommends \
    build-essential curl ca-certificates pkg-config file patchelf \
    libssl-dev libgtk-3-dev libwebkit2gtk-4.1-dev \
    libayatana-appindicator3-dev librsvg2-dev

  if ! command -v cargo >/dev/null 2>&1; then
    echo "    Installing Rust stable via rustup..."
    curl --proto "=https" --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain stable --profile minimal
  fi

  rustc --version
  cargo --version

  if ! cargo tauri --version >/dev/null 2>&1; then
    echo "    Installing tauri-cli v2..."
    cargo install tauri-cli --version "^2" --locked
  fi
  cargo tauri --version
'

echo "==> [4/5] Building Kaola Chat Desktop .deb (release)..."
chroot "$CHROOT" /bin/bash -euo pipefail -c '
  export PATH="/root/.cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
  cd /root/kaola-chat-src/crates/kaola-chat-desktop
  cargo tauri build --bundles deb
'

echo "==> [5/5] Copying .deb artifact to $OUT_DIR..."
mkdir -p "$OUT_DIR"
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
  echo "------------------------------------------------------------"
  echo "BUILT: $OUT_DIR/$BASENAME"
  ls -lh "$OUT_DIR/$BASENAME"
  dpkg-deb -I "$OUT_DIR/$BASENAME" | grep -E "Package:|Version:|Architecture:|Depends:|Description:" || true
  sha256sum "$OUT_DIR/$BASENAME"
  echo "------------------------------------------------------------"
done

echo "==> DONE!"
