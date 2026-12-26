import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Cloud,
  FileSpreadsheet,
  Globe,
  Keyboard,
  Layout,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  BROWSERS,
  generateProvisionCommands,
  INPUT_METHODS,
  OFFICE_SUITES,
  VN_UTILITIES,
  WALLPAPER_OPTIONS,
  type DesktopLayout,
  type WelcomeConfig,
} from './catalog';
import DesktopPreview from './components/DesktopPreview';

const STEPS = [
  { id: 1, label: 'Giao diện' },
  { id: 2, label: 'Chọn phần mềm' },
  { id: 3, label: 'Kaola ID' },
  { id: 4, label: 'Hoàn tất' },
];

const LAYOUT_OPTIONS: { id: DesktopLayout; name: string; desc: string; badge?: string }[] = [
  {
    id: 'win11',
    name: 'Hiện đại (Thanh giữa)',
    desc: 'Taskbar căn giữa, bo góc mềm kính mờ, phong cách Fluent hiện đại.',
    badge: 'Mặc định',
  },
  {
    id: 'win10',
    name: 'Cổ điển (Thanh trái)',
    desc: 'Start Menu góc trái quen thuộc, tối ưu siêu nhẹ cho máy RAM 4GB.',
  },
  {
    id: 'minimal',
    name: 'Kaola Tối giản',
    desc: 'Thanh dock nổi gọn gàng ở đáy màn hình, tối đa không gian làm việc.',
  },
];

export default function App() {
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<WelcomeConfig>({
    layout: 'win11',
    theme: 'light',
    wallpaper: 'auto-24h',
    inputMethod: 'fcitx5-bamboo',
    browsers: ['firefox-esr'],
    office: 'kaola-office',
    vnUtilities: ['zalo-pwa', 'kaola-printers-vn'],
    kaolaIdMode: 'offline',
    kaolaEmail: '',
    onPremIssuer: 'https://id.coquan.gov.vn',
  });

  const [showCmds, setShowCmds] = useState(false);
  const [applying, setApplying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTask, setCurrentTask] = useState('');
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', config.theme);
  }, [config.theme]);

  const commands = useMemo(() => generateProvisionCommands(config), [config]);

  const toggleMulti = (field: 'browsers' | 'vnUtilities', id: string) => {
    setConfig((prev) => {
      const list = prev[field];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...prev, [field]: next };
    });
  };

  const handleApply = async () => {
    setApplying(true);
    setProgress(15);
    setCurrentTask('Áp dụng bố cục giao diện & tông màu KaolaOS...');

    const isNativeHost =
      typeof window !== 'undefined' &&
      window.location.hostname === '127.0.0.1' &&
      window.location.port !== '1421';

    if (isNativeHost) {
      try {
        setProgress(45);
        setCurrentTask('Đang thực thi cấu hình hệ thống & cài đặt lựa chọn của bạn...');
        await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
        });
        setProgress(100);
        setCurrentTask('Hoàn tất thiết lập KaolaOS!');
      } catch {
        setCurrentTask('Đã áp dụng cấu hình giao diện cơ bản.');
        setProgress(100);
      }
      setApplying(false);
      setFinished(true);
      return;
    }

    const stages = [
      'Áp dụng bố cục giao diện & bộ biểu tượng Fluent...',
      'Cấu hình bộ gõ tiếng Việt & ánh xạ font văn phòng tương thích...',
      'Tải và cài đặt trình duyệt & bộ văn phòng đã chọn...',
      'Thiết lập tiện ích Việt Nam & hồ sơ Kaola ID...',
      'Hoàn tất tối ưu hệ thống!',
    ];
    for (let i = 0; i < stages.length; i++) {
      setCurrentTask(stages[i]);
      setProgress(Math.round(((i + 1) / stages.length) * 100));
      await new Promise((r) => setTimeout(r, 650));
    }
    setApplying(false);
    setFinished(true);
  };

  return (
    <div className="oobe-shell">
      <div className="oobe-window">
        {/* Header */}
        <header className="oobe-header">
          <div className="brand-row">
            <div className="brand-mark">K</div>
            <div>
              <div className="brand-name">KaolaOS</div>
              <div className="brand-ver">Trợ lý thiết lập ban đầu (OOBE)</div>
            </div>
          </div>

          <div className="stepper">
            {STEPS.map((s) => {
              const isDone = finished || step > s.id;
              const isActive = !finished && step === s.id;
              return (
                <button
                  key={s.id}
                  className={`step-pill ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                  onClick={() => !applying && !finished && setStep(s.id)}
                >
                  <span className="step-num">{isDone ? <Check size={12} /> : s.id}</span>
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Body */}
        <div className="oobe-body">
          {finished ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', maxWidth: 540, margin: '0 auto' }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: '50%',
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 18px',
                }}
              >
                <CheckCircle2 size={38} />
              </div>
              <h1 className="step-heading">Chào mừng bạn đến với KaolaOS!</h1>
              <p className="step-sub">
                Hệ thống đã được tinh chỉnh theo đúng lựa chọn của bạn — sạch sẽ, không phần mềm
                rác và sẵn sàng làm việc ngay lập tức.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setFinished(false);
                    setStep(1);
                  }}
                >
                  Thiết lập lại
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    if (window.location.hostname === '127.0.0.1' && window.location.port !== '1421') {
                      fetch('/api/close', { method: 'POST' }).catch(() => {});
                    } else {
                      alert('Trên KaolaOS thật, cửa sổ này sẽ đóng và đưa bạn vào Desktop!');
                    }
                  }}
                >
                  <Sparkles size={16} /> Bắt đầu sử dụng KaolaOS
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <>
              <h1 className="step-heading">Chọn giao diện quen thuộc với bạn</h1>
              <p className="step-sub">
                Chuyển từ Windows sang KaolaOS không cần học lại từ đầu. Bạn có thể thay đổi lại bất
                kỳ lúc nào.
              </p>

              <div className="layout-split">
                <div>
                  <DesktopPreview
                    layout={config.layout}
                    theme={config.theme}
                    wallpaper={config.wallpaper}
                  />
                  <div className="theme-toggle-row">
                    <button
                      className={`choice-card ${config.theme === 'light' ? 'selected' : ''}`}
                      onClick={() => setConfig((p) => ({ ...p, theme: 'light' }))}
                    >
                      <div>
                        <div className="choice-title">
                          <Sun size={16} /> Chế độ Sáng
                        </div>
                        <div className="choice-desc">Tươi sáng, rõ nét cho văn phòng</div>
                      </div>
                    </button>
                    <button
                      className={`choice-card ${config.theme === 'dark' ? 'selected' : ''}`}
                      onClick={() => setConfig((p) => ({ ...p, theme: 'dark' }))}
                    >
                      <div>
                        <div className="choice-title">
                          <Moon size={16} /> Chế độ Tối
                        </div>
                        <div className="choice-desc">Dịu mắt khi làm việc ban đêm</div>
                      </div>
                    </button>
                  </div>

                  {/* Chọn hình nền (4 ảnh + tự đổi mỗi 24 giờ) */}
                  <div style={{ marginTop: 14 }}>
                    <div className="sw-section-title" style={{ marginBottom: 8 }}>
                      Hình nền (Mặc định tự đổi sau mỗi 24 giờ)
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                      {WALLPAPER_OPTIONS.map((wp) => {
                        const active = config.wallpaper === wp.id;
                        return (
                          <button
                            key={wp.id}
                            onClick={() => setConfig((p) => ({ ...p, wallpaper: wp.id }))}
                            style={{
                              border: active ? '2px solid var(--primary)' : '1px solid var(--border)',
                              borderRadius: 9,
                              padding: 3,
                              background: 'var(--surface)',
                              cursor: 'pointer',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                height: 42,
                                borderRadius: 6,
                                backgroundImage: `url(${wp.preview})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }}
                            />
                            <div
                              style={{
                                fontSize: 10,
                                fontWeight: active ? 700 : 500,
                                color: active ? 'var(--primary)' : 'var(--text-muted)',
                                marginTop: 3,
                                textAlign: 'center',
                              }}
                            >
                              {wp.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="option-stack">
                  <div className="sw-section-title">
                    <Layout size={14} /> Bố cục thanh tác vụ & Start Menu
                  </div>
                  {LAYOUT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`choice-card ${config.layout === opt.id ? 'selected' : ''}`}
                      onClick={() => setConfig((p) => ({ ...p, layout: opt.id }))}
                    >
                      <div>
                        <div className="choice-title">
                          {opt.name}
                          {opt.badge && <span className="choice-badge">{opt.badge}</span>}
                        </div>
                        <div className="choice-desc">{opt.desc}</div>
                      </div>
                      {config.layout === opt.id && <CheckCircle2 size={18} color="var(--primary)" />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : step === 2 ? (
            <>
              <h1 className="step-heading">Bạn muốn cài đặt những gì?</h1>
              <p className="step-sub">
                KaolaOS giữ lõi hệ điều hành tinh gọn — <strong>không cài sẵn phần mềm rác</strong>.
                Chỉ chọn đúng những công cụ bạn cần dùng:
              </p>

              <div className="sw-section">
                <div className="sw-section-title">
                  <Keyboard size={14} /> 1. Bộ gõ Tiếng Việt (Chọn 1)
                </div>
                <div className="choice-grid">
                  {INPUT_METHODS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`choice-card ${config.inputMethod === opt.id ? 'selected' : ''}`}
                      onClick={() => setConfig((p) => ({ ...p, inputMethod: opt.id }))}
                    >
                      <div>
                        <div className="choice-title">
                          {opt.name}
                          {opt.badge && <span className="choice-badge">{opt.badge}</span>}
                        </div>
                        <div className="choice-desc">{opt.subtitle}</div>
                      </div>
                      {config.inputMethod === opt.id && (
                        <CheckCircle2 size={17} color="var(--primary)" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sw-section">
                <div className="sw-section-title">
                  <Globe size={14} /> 2. Trình duyệt Web (Có thể chọn nhiều)
                </div>
                <div className="choice-grid">
                  {BROWSERS.map((opt) => {
                    const checked = config.browsers.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        className={`choice-card ${checked ? 'selected' : ''}`}
                        onClick={() => toggleMulti('browsers', opt.id)}
                      >
                        <div>
                          <div className="choice-title">
                            {opt.name}
                            {opt.badge && <span className="choice-badge">{opt.badge}</span>}
                          </div>
                          <div className="choice-desc">{opt.subtitle}</div>
                        </div>
                        {checked && <CheckCircle2 size={17} color="var(--primary)" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sw-section">
                <div className="sw-section-title">
                  <FileSpreadsheet size={14} /> 3. Bộ công cụ Văn phòng (Chọn 1)
                </div>
                <div className="choice-grid">
                  {OFFICE_SUITES.map((opt) => (
                    <button
                      key={opt.id}
                      className={`choice-card ${config.office === opt.id ? 'selected' : ''}`}
                      onClick={() => setConfig((p) => ({ ...p, office: opt.id }))}
                    >
                      <div>
                        <div className="choice-title">
                          {opt.name}
                          {opt.badge && <span className="choice-badge">{opt.badge}</span>}
                        </div>
                        <div className="choice-desc">{opt.subtitle}</div>
                      </div>
                      {config.office === opt.id && (
                        <CheckCircle2 size={17} color="var(--primary)" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sw-section" style={{ marginBottom: 0 }}>
                <div className="sw-section-title">
                  <Wrench size={14} /> 4. Tiện ích đặc thù Việt Nam (Tùy chọn)
                </div>
                <div className="choice-grid">
                  {VN_UTILITIES.map((opt) => {
                    const checked = config.vnUtilities.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        className={`choice-card ${checked ? 'selected' : ''}`}
                        onClick={() => toggleMulti('vnUtilities', opt.id)}
                      >
                        <div>
                          <div className="choice-title">
                            {opt.name}
                            {opt.badge && <span className="choice-badge">{opt.badge}</span>}
                          </div>
                          <div className="choice-desc">{opt.subtitle}</div>
                        </div>
                        {checked && <CheckCircle2 size={17} color="var(--primary)" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : step === 3 ? (
            <>
              <h1 className="step-heading">Kết nối tài khoản Kaola ID (Tùy chọn)</h1>
              <p className="step-sub">
                Dùng 1 tài khoản duy nhất để đồng bộ <strong>Kaola Drive</strong> &{' '}
                <strong>Kaola Office</strong>, hoặc bỏ qua để dùng hoàn toàn Offline.
              </p>

              <div className="id-grid">
                <button
                  className={`choice-card ${config.kaolaIdMode === 'offline' ? 'selected' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, kaolaIdMode: 'offline' }))}
                >
                  <div>
                    <div className="choice-title">
                      <WifiOff size={16} /> Dùng Offline
                    </div>
                    <div className="choice-desc">
                      Không đăng nhập, 100% tài khoản cục bộ trên máy, Zero Telemetry.
                    </div>
                  </div>
                </button>

                <button
                  className={`choice-card ${config.kaolaIdMode === 'cloud' ? 'selected' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, kaolaIdMode: 'cloud' }))}
                >
                  <div>
                    <div className="choice-title">
                      <Cloud size={16} /> Kaola ID Cloud
                    </div>
                    <div className="choice-desc">
                      Đăng nhập <code>id.kaola.vn</code> để gắn ổ đĩa Kaola Drive & Office.
                    </div>
                  </div>
                </button>

                <button
                  className={`choice-card ${config.kaolaIdMode === 'onprem' ? 'selected' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, kaolaIdMode: 'onprem' }))}
                >
                  <div>
                    <div className="choice-title">
                      <Building2 size={16} /> Cơ quan / B2G
                    </div>
                    <div className="choice-desc">
                      Kết nối máy chủ Kaola ID On-Premise & chính sách Kaola MDM nội bộ.
                    </div>
                  </div>
                </button>
              </div>

              {config.kaolaIdMode === 'cloud' && (
                <div className="input-box">
                  <div>
                    <label className="field-label">Email tài khoản Kaola ID</label>
                    <input
                      type="email"
                      className="text-input"
                      placeholder="vd: trung.nguyen@kaola.vn"
                      value={config.kaolaEmail}
                      onChange={(e) => setConfig((p) => ({ ...p, kaolaEmail: e.target.value }))}
                    />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Xác thực an toàn qua chuẩn mở <strong>OpenID Connect (OIDC)</strong>, token lưu
                    mã hóa trong OS Keyring.
                  </div>
                </div>
              )}

              {config.kaolaIdMode === 'onprem' && (
                <div className="input-box">
                  <div>
                    <label className="field-label">Địa chỉ máy chủ Kaola ID nội bộ (Issuer URL)</label>
                    <input
                      type="url"
                      className="text-input"
                      value={config.onPremIssuer}
                      onChange={(e) => setConfig((p) => ({ ...p, onPremIssuer: e.target.value }))}
                    />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 6 }}>
                    <ShieldCheck size={15} color="var(--primary)" />
                    <span>
                      Dữ liệu định danh nằm 100% tại máy chủ cơ quan, hỗ trợ tự động áp chính sách
                      Kaola MDM.
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <h1 className="step-heading">Sẵn sàng thiết lập KaolaOS của bạn</h1>
              <p className="step-sub">
                Kiểm tra lại danh sách bên dưới trước khi hệ thống tự động cấu hình và cài đặt.
              </p>

              <div className="summary-grid">
                <div className="summary-item">
                  <div className="summary-k">Giao diện & Tông màu</div>
                  <div className="summary-v">
                    {LAYOUT_OPTIONS.find((x) => x.id === config.layout)?.name} ·{' '}
                    {config.theme === 'light' ? 'Sáng (Light)' : 'Tối (Dark)'}
                  </div>
                </div>
                <div className="summary-item">
                  <div className="summary-k">Bộ gõ Tiếng Việt</div>
                  <div className="summary-v">
                    {INPUT_METHODS.find((x) => x.id === config.inputMethod)?.name}
                  </div>
                </div>
                <div className="summary-item">
                  <div className="summary-k">Trình duyệt & Văn phòng</div>
                  <div className="summary-v">
                    {config.browsers.length > 0
                      ? config.browsers
                          .map((id) => BROWSERS.find((b) => b.id === id)?.name)
                          .join(', ')
                      : 'Không cài'}{' '}
                    / {OFFICE_SUITES.find((o) => o.id === config.office)?.name}
                  </div>
                </div>
                <div className="summary-item">
                  <div className="summary-k">Tiện ích VN & Kaola ID</div>
                  <div className="summary-v">
                    {config.vnUtilities.length} tiện ích ·{' '}
                    {config.kaolaIdMode === 'offline'
                      ? 'Offline (Local)'
                      : config.kaolaIdMode === 'cloud'
                        ? 'Kaola ID Cloud'
                        : 'On-Premise B2G'}
                  </div>
                </div>
              </div>

              <button
                className="btn btn-ghost"
                style={{ fontSize: 12, padding: '7px 12px' }}
                onClick={() => setShowCmds((s) => !s)}
              >
                <Terminal size={14} />{' '}
                {showCmds ? 'Ẩn lệnh hệ thống' : 'Xem lệnh hệ thống sẽ thực thi (Minh bạch 100%)'}
              </button>

              {showCmds && (
                <pre className="cmd-preview">{commands.map((c) => `$ ${c}`).join('\n')}</pre>
              )}

              {applying && (
                <div style={{ marginTop: 18 }}>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
                    {currentTask} ({progress}%)
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!finished && (
          <footer className="oobe-footer">
            <button
              className="btn btn-ghost"
              disabled={step === 1 || applying}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft size={16} /> Quay lại
            </button>

            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Bước {step} / {STEPS.length}
            </div>

            {step < 4 ? (
              <button className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
                Tiếp tục <ArrowRight size={16} />
              </button>
            ) : (
              <button className="btn btn-primary" disabled={applying} onClick={handleApply}>
                <Sparkles size={16} /> {applying ? 'Đang thiết lập...' : 'Áp dụng & Hoàn tất'}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
