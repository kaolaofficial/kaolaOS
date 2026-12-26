# Third-Party Licenses & Notices (KaolaOS)

KaolaOS is an open-source Linux distribution built upon Debian GNU/Linux and
community open-source projects. Original source code authored by Kaola Official
in this repository is licensed under the MIT License (see `LICENSE`). All
upstream packages, themes, icons, fonts, and drivers included in KaolaOS
binary images retain their respective licenses and copyrights below.

## 1. Base Operating System & Desktop Environment

| Component | Upstream Project | License | Source / Notes |
| :--- | :--- | :--- | :--- |
| Base OS & Packages | Debian GNU/Linux 12 (Bookworm) | DFSG-compliant (GPL, LGPL, MIT, BSD, Apache-2.0, etc.) | https://www.debian.org/ — Per-package copyright files are preserved in `/usr/share/doc/<package>/copyright`. |
| Linux Kernel | The Linux Kernel Organization | GPL-2.0-only | https://www.kernel.org/ |
| Desktop Environment | Cinnamon Desktop (Linux Mint) | GPL-2.0 / LGPL-2.1 | https://github.com/linuxmint/cinnamon |
| System Installer | Calamares | GPL-3.0-or-later | https://calamares.io/ |
| Vietnamese Input Method | Fcitx5 & `fcitx5-unikey` | LGPL-2.1 / GPL-2.0 | https://github.com/fcitx/fcitx5-unikey |

## 2. Themes, Icons & Metric-Compatible Fonts

| Component | Upstream Project | License | Source |
| :--- | :--- | :--- | :--- |
| GTK Theme | Fluent-gtk-theme (vinceliuice) | GPL-3.0 | https://github.com/vinceliuice/Fluent-gtk-theme |
| Icon Theme (Primary) | Win11-icon-theme (yeyushengfan258) | GPL-3.0 | https://github.com/yeyushengfan258/Win11-icon-theme |
| Icon Theme (Fallback) | Papirus Icon Theme | GPL-3.0 | https://github.com/PapirusDevelopmentTeam/papirus-icon-theme |
| Metric-Compatible Fonts | Liberation Fonts, Carlito, Caladea, Noto | SIL OFL 1.1 / Apache-2.0 | Open-source metric-compatible replacements; no proprietary Microsoft `.ttf` font files are bundled. |

## 3. Hardware Firmware & Optional Non-Free Drivers

To ensure out-of-the-box Wi-Fi and hardware compatibility on a wide range of
laptops (including Intel-based MacBook Air/Pro and enterprise PCs), KaolaOS ISO
images include unmodified Debian `non-free` and `non-free-firmware` packages
such as `firmware-linux-nonfree` and `broadcom-sta-dkms`. Their original
redistribution licenses are preserved verbatim under `/usr/share/doc/*/copyright`.

## 4. Kaola Ecosystem Applications

- **Kaola Store, Kaola Welcome, Kaola Files, Kaola Settings**: Original KaolaOS
  applications in this repository (MIT License).
- **Kaola Chat Desktop & Kaola Drive Desktop**: Authored by Kaola Official;
  distributed as optional `.deb` packages via Kaola APT Repository.
- **Kaola Office**: Customization overlay for ONLYOFFICE Desktop Editors
  (AGPL-3.0). When distributing modified builds, full AGPL-3.0 compliance or an
  appropriate upstream commercial OEM license from Ascensio System SIA applies.

## 5. Software Bill of Materials (SBOM)

Every KaolaOS ISO build generates a full CycloneDX SBOM (`*.sbom.json`) listing
all installed Debian packages, versions, and licenses for audit and B2G
compliance.

## 6. Trademark Notice

- **Kaola** and **KaolaOS** are trademarks of Kaola Official.
- **Debian** is a registered trademark of Software in the Public Interest, Inc.
- **Linux** is a registered trademark of Linus Torvalds.
- **Windows** and **Microsoft** are registered trademarks of Microsoft Corporation.
- **macOS** and **MacBook** are registered trademarks of Apple Inc.
- All third-party product names and trademarks are used solely for descriptive
  compatibility references and do not imply endorsement or affiliation.
