import React, { useEffect, useState } from 'react';
import {
  Bell,
  Bluetooth,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cloud,
  Cpu,
  Download,
  Globe,
  HardDrive,
  Home,
  KeyRound,
  Keyboard,
  LayoutGrid,
  Lock,
  Monitor,
  Mouse,
  Network,
  Palette,
  Power,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  Volume2,
  Wifi,
} from 'lucide-react';

type SectionId =
  | 'home'
  | 'system'
  | 'devices'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'language'
  | 'security'
  | 'update';

type UpgradablePkg = {
  name: string;
  suite: string;
  currentVersion: string;
  newVersion: string;
  arch: string;
  isKaola: boolean;
};

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Trang chủ', icon: <Home size={18} /> },
  { id: 'system', label: 'Hệ thống', icon: <Monitor size={18} /> },
  { id: 'devices', label: 'Bluetooth & Thiết bị', icon: <Bluetooth size={18} /> },
  { id: 'network', label: 'Mạng & Internet', icon: <Wifi size={18} /> },
  { id: 'personalization', label: 'Cá nhân hóa', icon: <Palette size={18} /> },
  { id: 'apps', label: 'Ứng dụng', icon: <LayoutGrid size={18} /> },
  { id: 'accounts', label: 'Tài khoản Kaola ID', icon: <User size={18} /> },
  { id: 'language', label: 'Thời gian & Ngôn ngữ', icon: <Clock size={18} /> },
  { id: 'security', label: 'Bảo mật & Riêng tư', icon: <ShieldCheck size={18} /> },
  { id: 'update', label: 'Cập nhật KaolaOS', icon: <RefreshCw size={18} /> },
];

const WALLPAPERS = [
  'kaola-wallpaper-01.jpg',
  'kaola-wallpaper-02.jpg',
  'kaola-wallpaper-03.jpg',
  'kaola-wallpaper-04.jpg',
];

export default function App() {
  const [section, setSection] = useState<SectionId>('system');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Interactive states
  const [nightLight, setNightLight] = useState(false);
  const [volume, setVolume] = useState(75);
  const [bluetoothOn, setBluetoothOn] = useState(true);
  const [wifiOn, setWifiOn] = useState(true);
  const [hotspotOn, setHotspotOn] = useState(false);
  const [airplaneOn, setAirplaneOn] = useState(false);
  const [autoRotate24h, setAutoRotate24h] = useState(true);
  const [selectedWp, setSelectedWp] = useState('kaola-wallpaper-01.jpg');
  const [layoutPreset, setLayoutPreset] = useState<'win11' | 'win10'>('win11');
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
  const [inputEngine, setInputEngine] = useState('fcitx5-unikey');
  const [typingStyle, setTypingStyle] = useState('Telex');
  const [firewallOn, setFirewallOn] = useState(true);
  const [mdmB2g, setMdmB2g] = useState(false);
  const [kaolaMode, setKaolaMode] = useState<'offline' | 'cloud' | 'onprem'>('cloud');

  // Kaola Update states
  const [osVersion, setOsVersion] = useState('KaolaOS 0.8-Alpha (Debian 12 Bookworm)');
  const [repoUrl, setRepoUrl] = useState('https://repo.kaola.vn');
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [upgradablePkgs, setUpgradablePkgs] = useState<UpgradablePkg[]>([]);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateLog, setUpdateLog] = useState<string>('');

  useEffect(() => {
    fetch('/api/update/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.ok) return;
        if (data.osVersion) setOsVersion(data.osVersion);
        if (data.repoUrl) setRepoUrl(data.repoUrl);
        if (typeof data.autoUpdate === 'boolean') setAutoUpdate(data.autoUpdate);
        if (data.checkedAt) setLastChecked(data.checkedAt);
        if (Array.isArray(data.packages)) setUpgradablePkgs(data.packages);
      })
      .catch(() => {});
  }, []);

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateLog('');
    try {
      const res = await fetch('/api/update/check', { method: 'POST' });
      const data = await res.json();
      if (!data.ok) {
        setUpdateLog(data.error || 'Không thể kiểm tra cập nhật.');
        notify('Không thể kết nối kho cập nhật — xem chi tiết nhật ký bên dưới.');
      } else {
        setLastChecked(data.checkedAt || null);
        setUpgradablePkgs(data.packages || []);
        setUpdateLog(data.log || '');
        if ((data.packages || []).length > 0) {
          notify(`Tìm thấy ${data.packages.length} gói cập nhật mới cho KaolaOS!`);
        } else {
          notify('KaolaOS của bạn đã ở phiên bản mới nhất.');
        }
      }
    } catch {
      notify('Chế độ xem trước: Kết nối backend APT chỉ chạy trực tiếp trên KaolaOS.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallUpdates = async () => {
    setInstallingUpdate(true);
    setUpdateLog('Đang tải và cài đặt các bản cập nhật qua APT...');
    try {
      const res = await fetch('/api/update/upgrade', { method: 'POST' });
      const data = await res.json();
      setUpdateLog(data.log || '');
      if (data.ok) {
        setUpgradablePkgs([]);
        notify('Đã cập nhật KaolaOS thành công!');
      } else {
        notify('Quá trình cập nhật gặp lỗi — vui lòng xem nhật ký bên dưới.');
      }
    } catch {
      notify('Không thể gọi trình cài đặt APT trong chế độ xem trước.');
    } finally {
      setInstallingUpdate(false);
    }
  };

  const handleFastKaolaUpdate = async () => {
    setInstallingUpdate(true);
    setUpdateLog('Đang cập nhật nhanh riêng các gói Kaola & An Browser (~10 giây)...');
    try {
      const res = await fetch('/api/update/upgrade-kaola', { method: 'POST' });
      const data = await res.json();
      setUpdateLog(data.log || '');
      if (data.ok) {
        notify('Đã cập nhật nhanh các gói Kaola thành công!');
      } else {
        notify('Cập nhật nhanh gặp lỗi — vui lòng xem nhật ký bên dưới.');
      }
    } catch {
      notify('Chức năng này chỉ chạy trực tiếp trên KaolaOS.');
    } finally {
      setInstallingUpdate(false);
    }
  };

  const handleSaveUpdateConfig = async (nextAuto = autoUpdate, nextRepo = repoUrl) => {
    try {
      const res = await fetch('/api/update/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoUrl: nextRepo, autoUpdate: nextAuto }),
      });
      const data = await res.json();
      if (data.ok) {
        if (data.repoUrl) setRepoUrl(data.repoUrl);
        if (typeof data.autoUpdate === 'boolean') setAutoUpdate(data.autoUpdate);
        notify('Đã lưu cấu hình kho cập nhật KaolaOS.');
      } else {
        setUpdateLog(data.log || '');
        notify('Chưa lưu được cấu hình (cần xác thực quyền quản trị).');
      }
    } catch {
      notify('Đã lưu tạm cấu hình (chế độ xem trước).');
    }
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  };

  const applyPersonalization = (
    nextLayout = layoutPreset,
    nextMode = colorMode,
    nextWp = autoRotate24h ? 'auto-24h' : selectedWp
  ) => {
    fetch('/api/settings/layout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ layout: nextLayout, theme: nextMode, wallpaper: nextWp }),
    }).catch(() => {});
  };

  const filteredNav = NAV_ITEMS.filter((n) =>
    search.trim() ? n.label.toLowerCase().includes(search.toLowerCase()) : true
  );

  return (
    <div className="settings-shell">
      {/* Sidebar chuẩn Windows 11 */}
      <aside className="sidebar">
        <div className="account-card" onClick={() => setSection('accounts')}>
          <div className="avatar-circle">K</div>
          <div>
            <div className="account-name">
              {kaolaMode === 'offline' ? 'Người dùng cục bộ' : 'Nguyễn Bảo Trung'}
            </div>
            <div className="account-email">
              {kaolaMode === 'offline'
                ? 'Chế độ Offline (Local)'
                : kaolaMode === 'cloud'
                  ? 'trung.nguyen@kaola.vn'
                  : 'On-Premise B2G'}
            </div>
          </div>
        </div>

        <div className="search-box">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            placeholder="Tìm một cài đặt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <nav className="nav-list">
          {filteredNav.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${section === item.id ? 'active' : ''}`}
              onClick={() => setSection(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-pane">
        <div className="content-container">
          {section === 'home' && (
            <>
              <h1 className="page-title">Trang chủ</h1>
              <div className="hero-status">
                <div className="hero-left">
                  <div className="hero-icon-big">
                    <Cpu size={28} />
                  </div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>KaolaOS 0.6 Alpha</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Nền tảng Debian Bookworm · Giao diện Windows 11 · Zero Telemetry
                    </div>
                  </div>
                </div>
                <span className="badge-pill">Miễn phí 100% · Đã mở khóa</span>
              </div>

              <div className="card-stack">
                <div className="setting-row clickable" onClick={() => setSection('personalization')}>
                  <div className="row-left">
                    <span className="row-icon"><Palette size={20} /></span>
                    <div>
                      <div className="row-title">Cá nhân hóa giao diện & Hình nền</div>
                      <div className="row-desc">
                        Bố cục {layoutPreset === 'win11' ? 'Windows 11' : 'Windows 10'} ·{' '}
                        {autoRotate24h ? 'Tự đổi 4 ảnh nền sau mỗi 24 giờ' : selectedWp}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => setSection('devices')}>
                  <div className="row-left">
                    <span className="row-icon"><KeyRound size={20} /></span>
                    <div>
                      <div className="row-title">USB Token Chữ ký số & Máy in Việt Nam</div>
                      <div className="row-desc">
                        Sẵn sàng PKCS#11 (VNPT, Viettel, FPT, BKAV) & Canon LBP 2900/HP/Brother
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => setSection('security')}>
                  <div className="row-left">
                    <span className="row-icon"><ShieldCheck size={20} /></span>
                    <div>
                      <div className="row-title">Bảo mật chuẩn B2G & Khôi phục 1-click</div>
                      <div className="row-desc">
                        Tường lửa UFW đang {firewallOn ? 'Bật' : 'Tắt'} · AppArmor Enforce · SBOM CycloneDX
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>
              </div>
            </>
          )}

          {section === 'system' && (
            <>
              <h1 className="page-title">Hệ thống</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Monitor size={20} /></span>
                    <div>
                      <div className="row-title">Màn hình & Ánh sáng ban đêm</div>
                      <div className="row-desc">Độ phân giải, tỉ lệ hiển thị, lọc ánh sáng xanh</div>
                    </div>
                  </div>
                  <div className="row-right">
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ánh sáng đêm</span>
                    <button
                      className={`switch ${nightLight ? 'on' : ''}`}
                      onClick={() => {
                        setNightLight(!nightLight);
                        notify(!nightLight ? 'Đã bật Ánh sáng ban đêm.' : 'Đã tắt Ánh sáng ban đêm.');
                      }}
                    />
                  </div>
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Volume2 size={20} /></span>
                    <div>
                      <div className="row-title">Âm thanh</div>
                      <div className="row-desc">Mức âm lượng đầu ra, micro, thiết bị âm thanh</div>
                    </div>
                  </div>
                  <div className="row-right">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      style={{ accentColor: '#20498B' }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 600, width: 36 }}>{volume}%</span>
                  </div>
                </div>

                <div className="setting-row clickable" onClick={() => notify('Đã mở cài đặt Thông báo hệ thống.')}>
                  <div className="row-left">
                    <span className="row-icon"><Bell size={20} /></span>
                    <div>
                      <div className="row-title">Thông báo</div>
                      <div className="row-desc">Thông báo từ ứng dụng, chế độ Không làm phiền</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => notify('Chế độ Cân bằng (Balanced) đang được áp dụng.')}>
                  <div className="row-left">
                    <span className="row-icon"><Power size={20} /></span>
                    <div>
                      <div className="row-title">Pin & Nguồn</div>
                      <div className="row-desc">Tắt màn hình, chế độ ngủ, tiết kiệm năng lượng</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => notify('Ổ hệ thống: Trống 32.4 GB · Kaola Drive: Sẵn sàng.')}>
                  <div className="row-left">
                    <span className="row-icon"><HardDrive size={20} /></span>
                    <div>
                      <div className="row-title">Lưu trữ & Kaola Drive</div>
                      <div className="row-desc">Dung lượng ổ đĩa, dọn tệp tạm và đồng bộ đám mây</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => notify('Đang mở KDE Connect để chia sẻ tệp với điện thoại...')}>
                  <div className="row-left">
                    <span className="row-icon"><Share2 size={20} /></span>
                    <div>
                      <div className="row-title">Chia sẻ nhanh (KDE Connect)</div>
                      <div className="row-desc">Gửi tệp, ảnh, clipboard trực tiếp qua điện thoại Android/iOS</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><RotateCcw size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Khôi phục hệ thống 1-click (Btrfs Snapper)</div>
                      <div className="row-desc">Quay lại trạng thái ổn định trước đó nếu gặp lỗi cập nhật</div>
                    </div>
                  </div>
                  <button
                    className="btn-kaola"
                    onClick={() => notify('Đã tạo điểm khôi phục Btrfs Snapshot mới thành công!')}
                  >
                    Tạo điểm khôi phục
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'devices' && (
            <>
              <h1 className="page-title">Bluetooth & Thiết bị</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Bluetooth size={20} /></span>
                    <div>
                      <div className="row-title">Bluetooth</div>
                      <div className="row-desc">Hiển thị với tên "KAOLAOS-PC"</div>
                    </div>
                  </div>
                  <div className="row-right">
                    <span style={{ fontSize: 13 }}>{bluetoothOn ? 'Bật' : 'Tắt'}</span>
                    <button
                      className={`switch ${bluetoothOn ? 'on' : ''}`}
                      onClick={() => setBluetoothOn(!bluetoothOn)}
                    />
                  </div>
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Printer size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Máy in & Máy quét Việt Nam</div>
                      <div className="row-desc">Tự nhận Canon LBP 2900/6030, HP, Brother, POS & Scan</div>
                    </div>
                  </div>
                  <button
                    className="btn-kaola"
                    onClick={() => notify('Đang quét máy in USB/LAN và kích hoạt driver kaola-printers-vn...')}
                  >
                    Thêm máy in
                  </button>
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><KeyRound size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">USB Token & Chữ ký số (PKCS#11)</div>
                      <div className="row-desc">
                        Root CA Quốc gia (NEAC) đã cài · Hỗ trợ VNPT-CA, Viettel-CA, FPT-CA, BKAV-CA
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-outline"
                    onClick={() => notify('Dịch vụ pcscd & p11-kit đang hoạt động. Cắm USB Token để kiểm tra chứng thư số.')}
                  >
                    Kiểm tra Token
                  </button>
                </div>

                <div className="setting-row clickable" onClick={() => notify('Mở KDE Connect ghép nối điện thoại.')}>
                  <div className="row-left">
                    <span className="row-icon"><Smartphone size={20} /></span>
                    <div>
                      <div className="row-title">Thiết bị di động</div>
                      <div className="row-desc">Nhận thông báo và gửi tệp tức thì từ điện thoại</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row clickable" onClick={() => notify('Mở cấu hình Chuột & Touchpad.')}>
                  <div className="row-left">
                    <span className="row-icon"><Mouse size={20} /></span>
                    <div>
                      <div className="row-title">Chuột & Bàn phím</div>
                      <div className="row-desc">Tốc độ con trỏ, cuộn tự nhiên, phím tắt chuẩn Windows</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>
              </div>
            </>
          )}

          {section === 'network' && (
            <>
              <h1 className="page-title">Mạng & Internet</h1>
              <div className="hero-status">
                <div className="hero-left">
                  <div className="hero-icon-big">
                    <Network size={28} />
                  </div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>Ethernet (Kaola LAN)</div>
                    <div style={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>● Đã kết nối Internet</div>
                  </div>
                </div>
                <button className="btn-outline" onClick={() => notify('IP cục bộ: 192.168.1.105 · DNS: Tự động')}>
                  Thuộc tính mạng
                </button>
              </div>

              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Wifi size={20} /></span>
                    <div>
                      <div className="row-title">Wi-Fi</div>
                      <div className="row-desc">Kết nối, quản lý mạng đã lưu (Realtek/Intel/MediaTek)</div>
                    </div>
                  </div>
                  <button className={`switch ${wifiOn ? 'on' : ''}`} onClick={() => setWifiOn(!wifiOn)} />
                </div>

                <div className="setting-row clickable" onClick={() => notify('Hỗ trợ OpenVPN, WireGuard & IPSec cho mạng cơ quan.')}>
                  <div className="row-left">
                    <span className="row-icon"><Shield size={20} /></span>
                    <div>
                      <div className="row-title">VPN cơ quan / doanh nghiệp</div>
                      <div className="row-desc">Thêm và kết nối WireGuard, OpenVPN, IPSec nội bộ</div>
                    </div>
                  </div>
                  <ChevronRight size={18} color="#9ca3af" />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Share2 size={20} /></span>
                    <div>
                      <div className="row-title">Phát Wi-Fi (Mobile Hotspot)</div>
                      <div className="row-desc">Chia sẻ kết nối mạng cho điện thoại hoặc máy tính khác</div>
                    </div>
                  </div>
                  <button className={`switch ${hotspotOn ? 'on' : ''}`} onClick={() => setHotspotOn(!hotspotOn)} />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Globe size={20} /></span>
                    <div>
                      <div className="row-title">Chế độ máy bay</div>
                      <div className="row-desc">Tạm ngắt toàn bộ kết nối không dây Wi-Fi & Bluetooth</div>
                    </div>
                  </div>
                  <button className={`switch ${airplaneOn ? 'on' : ''}`} onClick={() => setAirplaneOn(!airplaneOn)} />
                </div>
              </div>
            </>
          )}

          {section === 'personalization' && (
            <>
              <h1 className="page-title">Cá nhân hóa</h1>

              <div className="info-banner">
                <Sparkles size={17} />
                <span>
                  <strong>KaolaOS miễn phí vĩnh viễn:</strong> Toàn bộ tính năng Cá nhân hóa, ảnh nền và chủ đề đều mở khóa 100%, không yêu cầu mã kích hoạt.
                </span>
              </div>

              <div className="wp-grid">
                {WALLPAPERS.map((wp, idx) => (
                  <div
                    key={wp}
                    className={`wp-thumb ${!autoRotate24h && selectedWp === wp ? 'selected' : ''}`}
                    style={{ backgroundImage: `url(/wallpapers/${wp})` }}
                    onClick={() => {
                      setAutoRotate24h(false);
                      setSelectedWp(wp);
                      applyPersonalization(layoutPreset, colorMode, wp);
                      notify(`Đã áp dụng hình nền KaolaOS 0${idx + 1}.`);
                    }}
                  />
                ))}
              </div>

              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><RefreshCw size={20} /></span>
                    <div>
                      <div className="row-title">Tự động đổi hình nền sau mỗi 24 giờ</div>
                      <div className="row-desc">Luân phiên 4 ảnh nền KaolaOS mỗi ngày (mặc định)</div>
                    </div>
                  </div>
                  <button
                    className={`switch ${autoRotate24h ? 'on' : ''}`}
                    onClick={() => {
                      const next = !autoRotate24h;
                      setAutoRotate24h(next);
                      applyPersonalization(layoutPreset, colorMode, next ? 'auto-24h' : selectedWp);
                      notify(next ? 'Đã bật tự động đổi hình nền mỗi 24 giờ.' : 'Đã chuyển sang dùng hình nền cố định.');
                    }}
                  />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><LayoutGrid size={20} /></span>
                    <div>
                      <div className="row-title">Bố cục Taskbar & Start Menu</div>
                      <div className="row-desc">Màu nền Taskbar chuẩn #EEEEEE · Màu nhấn Kaola #20498B</div>
                    </div>
                  </div>
                  <select
                    className="select-box"
                    value={layoutPreset}
                    onChange={(e) => {
                      const val = e.target.value as 'win11' | 'win10';
                      setLayoutPreset(val);
                      applyPersonalization(val, colorMode);
                      notify(`Đã chuyển sang bố cục ${val === 'win11' ? 'Windows 11 (Căn giữa)' : 'Windows 10 (Góc trái)'}.`);
                    }}
                  >
                    <option value="win11">Windows 11 (Căn giữa)</option>
                    <option value="win10">Windows 10 (Góc trái)</option>
                  </select>
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Palette size={20} /></span>
                    <div>
                      <div className="row-title">Chế độ màu sắc</div>
                      <div className="row-desc">Chuyển nhanh giữa giao diện Sáng văn phòng và Tối dịu mắt</div>
                    </div>
                  </div>
                  <select
                    className="select-box"
                    value={colorMode}
                    onChange={(e) => {
                      const val = e.target.value as 'light' | 'dark';
                      setColorMode(val);
                      applyPersonalization(layoutPreset, val);
                      notify(`Đã áp dụng giao diện ${val === 'light' ? 'Sáng (Light)' : 'Tối (Dark)'}.`);
                    }}
                  >
                    <option value="light">Sáng (Light)</option>
                    <option value="dark">Tối (Dark)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {section === 'apps' && (
            <>
              <h1 className="page-title">Ứng dụng</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><LayoutGrid size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Kaola Store — Kho ứng dụng</div>
                      <div className="row-desc">Cài/gỡ ứng dụng APT, Flatpak Sandbox & PWA có kiểm định 3 cấp</div>
                    </div>
                  </div>
                  <button className="btn-kaola" onClick={() => notify('Đang mở Kaola Store...')}>
                    Mở Kaola Store
                  </button>
                </div>
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><CheckCircle2 size={20} color="#16a34a" /></span>
                    <div>
                      <div className="row-title">Ứng dụng mặc định</div>
                      <div className="row-desc">Trình duyệt: Firefox ESR · Quản lý tệp: Kaola Files · Văn phòng: LibreOffice</div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {section === 'accounts' && (
            <>
              <h1 className="page-title">Tài khoản Kaola ID</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Cloud size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Chế độ định danh Kaola ID</div>
                      <div className="row-desc">1 tài khoản duy nhất cho Kaola Drive, Kaola Office & Kaola MDM</div>
                    </div>
                  </div>
                  <select
                    className="select-box"
                    value={kaolaMode}
                    onChange={(e) => {
                      const val = e.target.value as 'offline' | 'cloud' | 'onprem';
                      setKaolaMode(val);
                      notify(`Đã chuyển chế độ Kaola ID sang: ${val.toUpperCase()}.`);
                    }}
                  >
                    <option value="offline">Offline (Tài khoản cục bộ)</option>
                    <option value="cloud">Kaola ID Cloud (id.kaola.vn)</option>
                    <option value="onprem">Cơ quan / B2G On-Premise</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {section === 'language' && (
            <>
              <h1 className="page-title">Thời gian & Ngôn ngữ</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Globe size={20} /></span>
                    <div>
                      <div className="row-title">Ngôn ngữ hiển thị & Múi giờ</div>
                      <div className="row-desc">Tiếng Việt (Việt Nam) · UTC+07:00 Asia/Ho_Chi_Minh</div>
                    </div>
                  </div>
                  <span className="badge-pill">Chuẩn VN</span>
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Keyboard size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Bộ gõ Tiếng Việt</div>
                      <div className="row-desc">Phím chuyển nhanh: Ctrl + Space · Bảng mã Unicode</div>
                    </div>
                  </div>
                  <div className="row-right">
                    <select
                      className="select-box"
                      value={inputEngine}
                      onChange={(e) => {
                        setInputEngine(e.target.value);
                        notify(`Đã chọn bộ gõ ${e.target.value}.`);
                      }}
                    >
                      <option value="fcitx5-unikey">Fcitx5-Unikey</option>
                      <option value="fcitx5-bamboo">Fcitx5-Bamboo</option>
                    </select>
                    <select
                      className="select-box"
                      value={typingStyle}
                      onChange={(e) => {
                        setTypingStyle(e.target.value);
                        notify(`Đã đổi kiểu gõ sang ${e.target.value}.`);
                      }}
                    >
                      <option value="Telex">Telex</option>
                      <option value="VNI">VNI</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {section === 'security' && (
            <>
              <h1 className="page-title">Bảo mật & Cập nhật KaolaOS</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><ShieldCheck size={20} color="#16a34a" /></span>
                    <div>
                      <div className="row-title">Tường lửa hệ thống (UFW) & AppArmor</div>
                      <div className="row-desc">Mặc định chặn kết nối lạ, Zero Telemetry ra nước ngoài</div>
                    </div>
                  </div>
                  <button
                    className={`switch ${firewallOn ? 'on' : ''}`}
                    onClick={() => {
                      setFirewallOn(!firewallOn);
                      notify(!firewallOn ? 'Đã bật tường lửa UFW.' : 'Cảnh báo: Đã tạm tắt tường lửa.');
                    }}
                  />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Building2 size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Chính sách quản trị B2G (Kaola MDM)</div>
                      <div className="row-desc">Khóa kho ứng dụng cộng đồng & đồng bộ chính sách cơ quan</div>
                    </div>
                  </div>
                  <button
                    className={`switch ${mdmB2g ? 'on' : ''}`}
                    onClick={() => {
                      setMdmB2g(!mdmB2g);
                      notify(!mdmB2g ? 'Đã kích hoạt chính sách Kaola MDM B2G.' : 'Đã tắt chính sách MDM (chế độ cá nhân).');
                    }}
                  />
                </div>

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><Lock size={20} /></span>
                    <div>
                      <div className="row-title">Cập nhật KaolaOS & Hồ sơ SBOM</div>
                      <div className="row-desc">Kho Mirror Việt Nam ({repoUrl}) · {osVersion}</div>
                    </div>
                  </div>
                  <button
                    className="btn-kaola"
                    onClick={() => setSection('update')}
                  >
                    Mở Kaola Update
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'update' && (
            <>
              <h1 className="page-title">Cập nhật KaolaOS</h1>
              <div className="card-stack">
                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon">
                      {upgradablePkgs.length > 0 ? (
                        <Download size={22} color="#374151" />
                      ) : (
                        <CheckCircle2 size={22} color="#16a34a" />
                      )}
                    </span>
                    <div>
                      <div className="row-title">
                        {checkingUpdate
                          ? 'Đang kiểm tra bản cập nhật từ kho KaolaOS...'
                          : installingUpdate
                            ? 'Đang tải và cài đặt bản cập nhật...'
                            : upgradablePkgs.length > 0
                              ? `Có ${upgradablePkgs.length} bản cập nhật sẵn sàng cài đặt`
                              : 'Hệ thống KaolaOS đang ở phiên bản mới nhất'}
                      </div>
                      <div className="row-desc">
                        {osVersion}
                        {lastChecked ? ` · Kiểm tra lần cuối: ${lastChecked}` : ' · Chưa kiểm tra trong phiên này'}
                      </div>
                    </div>
                  </div>
                  <div className="row-right" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      className="btn-kaola"
                      disabled={checkingUpdate || installingUpdate}
                      onClick={handleCheckUpdates}
                    >
                      {checkingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật'}
                    </button>
                    <button
                      className="btn-kaola"
                      style={{ backgroundColor: '#111827' }}
                      disabled={checkingUpdate || installingUpdate}
                      onClick={handleFastKaolaUpdate}
                    >
                      {installingUpdate ? 'Đang cập nhật...' : 'Cập nhật nhanh Kaola (~10s)'}
                    </button>
                    {upgradablePkgs.length > 0 && (
                      <button
                        className="btn-kaola"
                        style={{ backgroundColor: '#16a34a' }}
                        disabled={checkingUpdate || installingUpdate}
                        onClick={handleInstallUpdates}
                      >
                        {installingUpdate ? 'Đang cài đặt...' : 'Cập nhật toàn bộ OS'}
                      </button>
                    )}
                  </div>
                </div>

                {upgradablePkgs.length > 0 && (
                  <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                    <div className="row-title">Danh sách gói có phiên bản mới ({upgradablePkgs.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                      {upgradablePkgs.map((pkg) => (
                        <div
                          key={pkg.name}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            borderRadius: 8,
                            background: pkg.isKaola ? 'rgba(32, 73, 139, 0.08)' : 'rgba(0,0,0,0.03)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong>{pkg.name}</strong>
                            {pkg.isKaola && (
                              <span
                                style={{
                                  fontSize: 11,
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                  background: '#20498B',
                                  color: '#fff',
                                  fontWeight: 600,
                                }}
                              >
                                Kaola Official
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, opacity: 0.8 }}>
                            {pkg.currentVersion} → <strong>{pkg.newVersion}</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="setting-row">
                  <div className="row-left">
                    <span className="row-icon"><RefreshCw size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Tự động cập nhật nền (Unattended Upgrades)</div>
                      <div className="row-desc">Tự động kiểm tra và cài đặt bản vá bảo mật & gói Kaola mới mỗi ngày</div>
                    </div>
                  </div>
                  <button
                    className={`switch ${autoUpdate ? 'on' : ''}`}
                    onClick={() => {
                      const next = !autoUpdate;
                      setAutoUpdate(next);
                      handleSaveUpdateConfig(next, repoUrl);
                    }}
                  />
                </div>

                <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                  <div className="row-left">
                    <span className="row-icon"><Server size={20} color="#374151" /></span>
                    <div>
                      <div className="row-title">Máy chủ kho cập nhật (APT Repo / Mirror nội bộ B2G & LAN)</div>
                      <div className="row-desc">
                        Mặc định dùng https://repo.kaola.vn hoặc trỏ về địa chỉ Mirror nội bộ cơ quan / LAN
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      placeholder="https://repo.kaola.vn"
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    />
                    <button
                      className="btn-kaola"
                      onClick={() => handleSaveUpdateConfig(autoUpdate, repoUrl)}
                    >
                      Lưu nguồn kho
                    </button>
                  </div>
                </div>

                <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div className="row-title">Mẹo: Lệnh cập nhật nhanh qua Terminal (~10 giây)</div>
                      <div className="row-desc">Dành cho quản trị IT muốn chỉ nâng cấp riêng các gói Kaola &amp; An Browser đang cài sẵn</div>
                    </div>
                    <button
                      className="btn-kaola"
                      style={{ backgroundColor: '#111827', padding: '6px 12px', fontSize: 12 }}
                      onClick={() => {
                        navigator.clipboard?.writeText("sudo apt update && sudo apt install --only-upgrade -y 'kaola-*' an-browser");
                        notify('Đã copy lệnh cập nhật nhanh vào bộ nhớ tạm!');
                      }}
                    >
                      Copy lệnh
                    </button>
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: '#0f172a',
                      color: '#e2e8f0',
                      fontSize: 12,
                      overflowX: 'auto',
                    }}
                  >
                    sudo apt update &amp;&amp; sudo apt install --only-upgrade -y &apos;kaola-*&apos; an-browser
                  </pre>
                </div>

                {updateLog && (
                  <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                    <div className="row-title">Nhật ký cập nhật (APT Log)</div>
                    <pre
                      style={{
                        margin: 0,
                        padding: 10,
                        borderRadius: 8,
                        background: '#0f172a',
                        color: '#e2e8f0',
                        fontSize: 11.5,
                        maxHeight: 180,
                        overflow: 'auto',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {updateLog}
                    </pre>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
