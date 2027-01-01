export type DesktopLayout = 'win11' | 'win10' | 'minimal';
export type ColorScheme = 'light' | 'dark';
export type WallpaperChoice =
  | 'auto-24h'
  | 'kaola-wallpaper-01.jpg'
  | 'kaola-wallpaper-02.jpg'
  | 'kaola-wallpaper-03.jpg'
  | 'kaola-wallpaper-04.jpg';

export const WALLPAPER_OPTIONS: { id: WallpaperChoice; label: string; preview: string }[] = [
  { id: 'auto-24h', label: 'Tự đổi 24h', preview: '/wallpapers/kaola-wallpaper-01.jpg' },
  { id: 'kaola-wallpaper-01.jpg', label: 'Ảnh 1', preview: '/wallpapers/kaola-wallpaper-01.jpg' },
  { id: 'kaola-wallpaper-02.jpg', label: 'Ảnh 2', preview: '/wallpapers/kaola-wallpaper-02.jpg' },
  { id: 'kaola-wallpaper-03.jpg', label: 'Ảnh 3', preview: '/wallpapers/kaola-wallpaper-03.jpg' },
  { id: 'kaola-wallpaper-04.jpg', label: 'Ảnh 4', preview: '/wallpapers/kaola-wallpaper-04.jpg' },
];

export interface ChoiceOption {
  id: string;
  name: string;
  subtitle: string;
  badge?: string;
  installCmd?: string;
}

export interface WelcomeConfig {
  layout: DesktopLayout;
  theme: ColorScheme;
  wallpaper: WallpaperChoice;
  inputMethod: string;
  browsers: string[];
  office: string;
  vnUtilities: string[];
  kaolaIdMode: 'offline' | 'cloud' | 'onprem';
  kaolaEmail: string;
  onPremIssuer: string;
}

export const INPUT_METHODS: ChoiceOption[] = [
  {
    id: 'fcitx5-bamboo',
    name: 'Fcitx5-Bamboo',
    subtitle: 'Gõ Telex/VNI mượt trên trình duyệt, Electron & Office',
    badge: 'Khuyên dùng',
    installCmd: 'apt-get install -y fcitx5 fcitx5-bamboo',
  },
  {
    id: 'ibus-bamboo',
    name: 'IBus-Bamboo',
    subtitle: 'Bộ gõ tiếng Việt phổ biến, ổn định cho ứng dụng GTK',
    installCmd: 'apt-get install -y ibus ibus-bamboo',
  },
  {
    id: 'fcitx5-unikey',
    name: 'Fcitx5-Unikey',
    subtitle: 'Gọn nhẹ, quen thuộc kiểu Unikey truyền thống',
    installCmd: 'apt-get install -y fcitx5 fcitx5-unikey',
  },
  {
    id: 'none',
    name: 'Không cài đặt',
    subtitle: 'Giữ bàn phím chuẩn, tự cài sau qua Kaola Store',
  },
];

export const BROWSERS: ChoiceOption[] = [
  {
    id: 'an-browser',
    name: 'An Browser',
    subtitle: 'Trình duyệt mặc định của KaolaOS — nhanh, riêng tư, tích hợp sẵn hệ sinh thái Kaola',
    badge: 'Đã cài sẵn · Mặc định',
    installCmd: 'apt-get install -y an-browser',
  },
  {
    id: 'firefox-esr',
    name: 'Firefox ESR',
    subtitle: 'Tích hợp sẵn Root CA Quốc gia & USB Token PKCS#11',
    badge: 'Chuẩn B2G',
    installCmd: 'apt-get install -y firefox-esr firefox-esr-l10n-vi',
  },
  {
    id: 'google-chrome',
    name: 'Google Chrome',
    subtitle: 'Phổ biến nhất, đồng bộ tài khoản Google mượt mà',
    installCmd: 'flatpak install -y flathub com.google.Chrome',
  },
  {
    id: 'microsoft-edge',
    name: 'Microsoft Edge',
    subtitle: 'Quen thuộc với người dùng chuyển từ Windows 10/11',
    installCmd: 'flatpak install -y flathub com.microsoft.Edge',
  },
  {
    id: 'brave',
    name: 'Brave Browser',
    subtitle: 'Tập trung quyền riêng tư, chặn quảng cáo mặc định',
    installCmd: 'flatpak install -y flathub com.brave.Browser',
  },
];

export const OFFICE_SUITES: ChoiceOption[] = [
  {
    id: 'kaola-office',
    name: 'Kaola Office 3.0',
    subtitle: 'Bộ văn phòng thuần Rust siêu nhẹ, tối ưu tiếng Việt & đồng bộ Kaola Drive',
    badge: 'Kaola Official',
    installCmd: 'apt-get install -y kaola-office',
  },
  {
    id: 'onlyoffice',
    name: 'ONLYOFFICE Desktop',
    subtitle: 'Giao diện & định dạng .docx/.xlsx giống MS Office 99%',
    badge: 'Giống MS Office',
    installCmd: 'flatpak install -y flathub org.onlyoffice.desktopeditors',
  },
  {
    id: 'libreoffice',
    name: 'LibreOffice',
    subtitle: 'Bộ văn phòng mã nguồn mở phổ biến, hỗ trợ tốt ODF',
    installCmd: 'apt-get install -y libreoffice libreoffice-l10n-vi',
  },
  {
    id: 'none',
    name: 'Không cài đặt',
    subtitle: 'Chỉ dùng bản Web (Google Docs / Office 365) hoặc cài sau',
  },
];

export const VN_UTILITIES: ChoiceOption[] = [
  {
    id: 'zalo-pwa',
    name: 'Zalo (Ứng dụng cửa sổ PWA)',
    subtitle: 'Gắn biểu tượng Zalo lên Start Menu & Taskbar, nhận thông báo',
    installCmd: 'kaola-pwa-install --id vn.kaola.community.zalo-web --url https://chat.zalo.me',
  },
  {
    id: 'kaola-xml-viewer',
    name: 'Kaola XML Viewer (Hóa đơn TT78)',
    subtitle: 'Đọc, in bản thể hiện & xác thực chữ ký số hóa đơn điện tử',
    badge: 'Kế toán VN',
    installCmd: 'apt-get install -y kaola-xml-viewer',
  },
  {
    id: 'kaola-printers-vn',
    name: 'Bộ Driver Máy in Việt Nam',
    subtitle: 'Cắm là chạy Canon LBP 2900/6030, HP, Brother, máy in POS',
    installCmd: 'apt-get install -y kaola-printers-vn',
  },
  {
    id: 'kaola-gov-pki',
    name: 'Chữ ký số USB Token & Root CA VN',
    subtitle: 'Hỗ trợ PKCS#11 (VNPT, Viettel, FPT, BKAV) & cổng eTax/BHXH',
    badge: 'Hành chính công',
    installCmd: 'apt-get install -y kaola-gov-pki',
  },
  {
    id: 'kaola-pos',
    name: 'Kaola POS (Bán hàng Offline)',
    subtitle: 'Quản lý bán hàng, tồn kho & in bill POS lưu dữ liệu ngay trên máy',
    badge: 'Miễn phí Offline',
    installCmd: 'apt-get install -y kaola-pos',
  },
  {
    id: 'kaola-crm',
    name: 'Kaola CRM (Quản lý Khách hàng Offline)',
    subtitle: 'Lưu hồ sơ khách hàng, công nợ & chăm sóc bán hàng cục bộ',
    badge: 'Miễn phí Offline',
    installCmd: 'apt-get install -y kaola-crm',
  },
];

export function generateProvisionCommands(cfg: WelcomeConfig): string[] {
  const cmds: string[] = [];

  // 1. Giao diện, Bố cục & Hình nền (dconf / gsettings)
  const gtkTheme = cfg.theme === 'dark' ? 'Fluent-round-teal-Dark' : 'Fluent-round-teal-Light';
  cmds.push(`gsettings set org.cinnamon.desktop.interface gtk-theme '${gtkTheme}'`);
  cmds.push(`gsettings set org.cinnamon.desktop.interface icon-theme 'Win11'`);
  cmds.push(`kaola-layout-apply ${cfg.layout} ${cfg.theme} ${cfg.wallpaper}`);

  // 2. Bộ gõ
  const im = INPUT_METHODS.find((x) => x.id === cfg.inputMethod);
  if (im?.installCmd) cmds.push(`pkexec ${im.installCmd}`);

  // 3. Trình duyệt
  for (const bId of cfg.browsers) {
    const b = BROWSERS.find((x) => x.id === bId);
    if (b?.installCmd) cmds.push(b.installCmd.startsWith('apt') ? `pkexec ${b.installCmd}` : b.installCmd);
  }

  // 4. Văn phòng
  const off = OFFICE_SUITES.find((x) => x.id === cfg.office);
  if (off?.installCmd) cmds.push(off.installCmd.startsWith('apt') ? `pkexec ${off.installCmd}` : off.installCmd);

  // 5. Tiện ích Việt Nam
  for (const uId of cfg.vnUtilities) {
    const u = VN_UTILITIES.find((x) => x.id === uId);
    if (u?.installCmd) cmds.push(u.installCmd.startsWith('apt') ? `pkexec ${u.installCmd}` : u.installCmd);
  }

  // 6. Kaola ID
  if (cfg.kaolaIdMode === 'cloud') {
    cmds.push(`kaola-id-cli login --issuer https://id.kaola.vn --user "${cfg.kaolaEmail || 'user@kaola.vn'}"`);
  } else if (cfg.kaolaIdMode === 'onprem') {
    cmds.push(`kaola-id-cli login --issuer "${cfg.onPremIssuer || 'https://id.coquan.gov.vn'}" --mode enterprise`);
  } else {
    cmds.push(`# Chế độ Offline (Local Account) — Không kết nối máy chủ Kaola ID`);
  }

  return cmds;
}
