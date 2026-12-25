#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# KaolaOS Canon CAPT Auto-Register Helper (Phase 1 PoC)
# Tự động đăng ký hàng đợi CUPS và nạp ccpd khi cắm Canon LBP 2900 qua USB
# ==============================================================================

PRINTER_NAME="${1:-LBP2900}"
PPD_FILE="/usr/share/cups/model/CNCUPSLBP2900CAPTK.ppd"
USB_DEV="/dev/usb/lp0"

if [ ! -f "${PPD_FILE}" ]; then
    logger -t kaola-canon "Chưa tìm thấy driver Canon CAPT (${PPD_FILE}). Vui lòng cài gói kaola-driver-canon-capt."
    exit 0
fi

# Tìm thiết bị /dev/usb/lp* hiện có
for dev in /dev/usb/lp*; do
    if [ -e "$dev" ]; then
        USB_DEV="$dev"
        break
    fi
done

if ! lpstat -p "${PRINTER_NAME}" >/dev/null 2>&1; then
    lpadmin -p "${PRINTER_NAME}" -m "$(basename "${PPD_FILE}")" -v "ccp://localhost:59687" -E || true
    ccpdadmin -p "${PRINTER_NAME}" -o "${USB_DEV}" || true
fi

systemctl restart ccpd.service || true
logger -t kaola-canon "Đã tự động cấu hình máy in ${PRINTER_NAME} tại ${USB_DEV}"
