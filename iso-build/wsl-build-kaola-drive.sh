#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
echo "[KaolaDrive] Checking Node.js & Linux build deps in WSL2..."
apt-get update -qq
apt-get install -y -qq nodejs npm libsecret-1-dev python3 make g++ rpm fakeroot

SRC="/mnt/c/laragon/www/Kaola-Drive-Destop"
WORK="/root/kaola-drive-linux-build"
OUT="/mnt/c/laragon/www/kaolaOS/iso-build/out/extra-debs"

rm -rf "${WORK}"
mkdir -p "${WORK}" "${OUT}"
cp -r "${SRC}/src" "${SRC}/engine" "${SRC}/assets" "${SRC}/package.json" "${WORK}/"
[ -f "${SRC}/package-lock.json" ] && cp "${SRC}/package-lock.json" "${WORK}/"

cd "${WORK}"
sed -i 's/\r$//' package.json
echo "[KaolaDrive] Installing Linux dependencies (including keytar/libsecret)..."
npm install --no-audit --no-fund
echo "[KaolaDrive] Building Linux .deb package..."
npm run build:deb

cp dist/*.deb "${OUT}/"
ls -lh "${OUT}"/*.deb
