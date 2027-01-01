import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Film,
  Gamepad2,
  GitPullRequest,
  Globe,
  Landmark,
  Layers,
  Lock,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Terminal,
  Trash2,
  UserCircle2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  buildInstallCommand,
  executeInstall,
  executeLaunch,
  executeUninstall,
  fetchRemoteCatalog,
  getInitialMdmPolicy,
  isTauriRuntime,
  loadStoreRecipes,
  type CatalogSource,
} from './services/kaolaBridge';
import type { AppCategory, MdmStorePolicy, StoreRecipe, TrustTier } from './types';

const CATEGORY_META: Record<
  AppCategory | 'all',
  { label: string; icon: React.ReactNode }
> = {
  all: { label: 'Tất cả ứng dụng', icon: <Layers size={16} /> },
  ai: { label: 'Trợ lý AI', icon: <Sparkles size={16} /> },
  office: { label: 'Văn phòng', icon: <FileSpreadsheet size={16} /> },
  business: { label: 'Kinh doanh & POS', icon: <Store size={16} /> },
  'gov-finance': { label: 'Hành chính & Thuế', icon: <Landmark size={16} /> },
  communication: { label: 'Giao tiếp', icon: <MessageSquare size={16} /> },
  utilities: { label: 'Tiện ích & Driver', icon: <Wrench size={16} /> },
  developer: { label: 'Lập trình viên', icon: <Code2 size={16} /> },
  media: { label: 'Đa phương tiện', icon: <Film size={16} /> },
  games: { label: 'Giải trí & Game', icon: <Gamepad2 size={16} /> },
  education: { label: 'Giáo dục', icon: <Globe size={16} /> },
};

const TIER_LABEL: Record<TrustTier, { label: string; desc: string; icon: React.ReactNode }> = {
  official: {
    label: 'Kaola Official',
    desc: 'Do Kaola phát triển & bảo hành chính thức',
    icon: <ShieldCheck size={12} />,
  },
  verified: {
    label: 'Đã kiểm định (B2G)',
    desc: 'Đã rà soát mã nguồn & đạt chuẩn ATTT',
    icon: <BadgeCheck size={12} />,
  },
  community: {
    label: 'Cộng đồng đóng góp',
    desc: 'Đóng góp qua GitOps PR, chạy sandbox cô lập',
    icon: <Users size={12} />,
  },
};

export default function App() {
  const [allRecipes, setAllRecipes] = useState<StoreRecipe[]>(() => loadStoreRecipes());
  const [catalogSource, setCatalogSource] = useState<CatalogSource>('bundled');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  const [activeSection, setActiveSection] = useState<'apps' | 'games'>('apps');
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'all'>('all');
  const [selectedTier, setSelectedTier] = useState<TrustTier | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mdmPolicy, setMdmPolicy] = useState<MdmStorePolicy>('all');
  const [kaolaUser, setKaolaUser] = useState<string | null>(null);
  const [installedIds, setInstalledIds] = useState<Record<string, boolean>>({
    'vn.kaola.office': true,
    'vn.kaola.drive': true,
    'vn.kaola.printers-vn': true,
    'org.mozilla.firefox': true,
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeApp, setActiveApp] = useState<StoreRecipe | null>(null);
  const [showContribute, setShowContribute] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3600);
  };

  const refreshCatalog = async (notify = false) => {
    setSyncingCatalog(true);
    try {
      const result = await fetchRemoteCatalog();
      setAllRecipes(result.apps);
      setCatalogSource(result.source);
      if (notify) {
        if (result.source === 'online') {
          showToast(`Đã đồng bộ kho ứng dụng trực tuyến (${result.apps.length} ứng dụng).`);
        } else if (result.source === 'cache') {
          showToast(`Đang dùng bản lưu đệm ngoại tuyến (${result.apps.length} ứng dụng).`);
        } else {
          showToast(`Không kết nối được máy chủ kho — đang dùng danh mục tích hợp sẵn.`);
        }
      }
    } finally {
      setSyncingCatalog(false);
    }
  };

  useEffect(() => {
    getInitialMdmPolicy().then(setMdmPolicy);
    refreshCatalog(false);
  }, []);

  // Lọc ứng dụng theo khu vực (Ứng dụng / Trò chơi), chính sách MDM, danh mục, tầng tin cậy và từ khóa
  const visibleRecipes = useMemo(() => {
    return allRecipes.filter((app) => {
      const isGame = app.category === 'games';
      if (activeSection === 'apps' && isGame) return false;
      if (activeSection === 'games' && !isGame) return false;

      if (mdmPolicy === 'verified_only' && app.trust_tier === 'community') {
        return false;
      }
      if (activeSection === 'apps' && selectedCategory !== 'all' && app.category !== selectedCategory) {
        return false;
      }
      if (selectedTier !== 'all' && app.trust_tier !== selectedTier) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          app.name.toLowerCase().includes(q) ||
          app.summary_vi.toLowerCase().includes(q) ||
          app.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allRecipes, activeSection, mdmPolicy, selectedCategory, selectedTier, searchQuery]);

  const sectionCounts = useMemo(() => {
    const allowed = allRecipes.filter(
      (a) => !(mdmPolicy === 'verified_only' && a.trust_tier === 'community')
    );
    const games = allowed.filter((a) => a.category === 'games').length;
    return {
      apps: allowed.length - games,
      games,
    };
  }, [allRecipes, mdmPolicy]);

  const countsByCategory = useMemo(() => {
    const base = allRecipes.filter(
      (a) => a.category !== 'games' && !(mdmPolicy === 'verified_only' && a.trust_tier === 'community')
    );
    const map: Record<string, number> = { all: base.length };
    for (const app of base) {
      map[app.category] = (map[app.category] || 0) + 1;
    }
    return map;
  }, [allRecipes, mdmPolicy]);

  const handleLaunchApp = async (app: StoreRecipe, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const res = await executeLaunch(app);
    showToast(res.message);
  };

  const handleUninstallApp = async (app: StoreRecipe, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (busyId) return;
    setBusyId(app.id);
    try {
      const res = await executeUninstall(app);
      if (res.ok) {
        setInstalledIds((prev) => {
          const next = { ...prev };
          delete next[app.id];
          return next;
        });
      }
      showToast(res.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleInstallApp = async (app: StoreRecipe, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (busyId) return;

    setBusyId(app.id);
    try {
      const res = await executeInstall(app);
      if (res.ok) {
        setInstalledIds((prev) => ({ ...prev, [app.id]: true }));
        showToast(res.message);
      } else {
        showToast(`Lỗi: ${res.message}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const toggleMdmMode = () => {
    const next: MdmStorePolicy = mdmPolicy === 'all' ? 'verified_only' : 'all';
    setMdmPolicy(next);
    if (next === 'verified_only' && selectedTier === 'community') {
      setSelectedTier('all');
    }
    showToast(
      next === 'verified_only'
        ? 'Đã bật Chính sách B2G / Kaola MDM: Ẩn ứng dụng Cộng đồng chưa kiểm định.'
        : 'Đã chuyển về chế độ Cá nhân: Hiển thị đầy đủ kho Cộng đồng.'
    );
  };

  const toggleKaolaId = () => {
    if (kaolaUser) {
      setKaolaUser(null);
      showToast('Đã đăng xuất Kaola ID. Tiếp tục sử dụng ở chế độ Local.');
    } else {
      setKaolaUser('trung.nguyen@kaola.vn');
      showToast('Đã đăng nhập Kaola ID (OIDC). Đồng bộ Kaola Drive & Office sẵn sàng.');
    }
  };

  return (
    <div className="store-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">K</div>
          <div>
            <div className="brand-title">Kaola Store</div>
            <div className="brand-sub">
              {isTauriRuntime() ? 'Native Engine' : 'KaolaOS 1.0 Beta'}
            </div>
          </div>
        </div>

        {/* Chuyển đổi 2 khu vực chính: Ứng dụng & Trò chơi */}
        <div className="section-switcher" role="tablist" aria-label="Khu vực kho">
          <button
            role="tab"
            aria-selected={activeSection === 'apps'}
            className={`section-tab ${activeSection === 'apps' ? 'active' : ''}`}
            onClick={() => {
              setActiveSection('apps');
              setSelectedCategory('all');
            }}
          >
            <Layers size={15} />
            <span>Ứng dụng</span>
            <span className="section-tab-count">{sectionCounts.apps}</span>
          </button>
          <button
            role="tab"
            aria-selected={activeSection === 'games'}
            className={`section-tab ${activeSection === 'games' ? 'active' : ''}`}
            onClick={() => {
              setActiveSection('games');
              setSelectedCategory('games');
            }}
          >
            <Gamepad2 size={15} />
            <span>Trò chơi</span>
            <span className="section-tab-count">{sectionCounts.games}</span>
          </button>
        </div>

        {activeSection === 'apps' ? (
          <div>
            <div className="nav-section-label">Danh mục ứng dụng</div>
            <nav className="nav-list">
              {(
                ['all', 'ai', 'office', 'business', 'gov-finance', 'communication', 'utilities', 'developer', 'media'] as const
              ).map((cat) => (
                <button
                  key={cat}
                  className={`nav-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  <span className="nav-btn-left">
                    {CATEGORY_META[cat].icon}
                    {CATEGORY_META[cat].label}
                  </span>
                  <span className="nav-count">{countsByCategory[cat] || 0}</span>
                </button>
              ))}
            </nav>
          </div>
        ) : (
          <div>
            <div className="nav-section-label">Khu Giải trí</div>
            <nav className="nav-list">
              <button
                className={`nav-btn ${selectedTier === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedTier('all')}
              >
                <span className="nav-btn-left">
                  <Gamepad2 size={16} />
                  Tất cả trò chơi
                </span>
                <span className="nav-count">{sectionCounts.games}</span>
              </button>
              <button
                className={`nav-btn ${selectedTier === 'official' ? 'active' : ''}`}
                onClick={() => setSelectedTier('official')}
              >
                <span className="nav-btn-left">
                  <ShieldCheck size={16} />
                  Kaola Mini Games
                </span>
              </button>
              <button
                className={`nav-btn ${selectedTier === 'verified' ? 'active' : ''}`}
                onClick={() => setSelectedTier('verified')}
              >
                <span className="nav-btn-left">
                  <BadgeCheck size={16} />
                  Mã nguồn mở (B2G)
                </span>
              </button>
            </nav>
          </div>
        )}

        {/* MDM B2G Policy Simulator */}
        <div className="mdm-card">
          <div className="mdm-header">
            <span className="mdm-title">
              <Building2 size={15} /> Chính sách Kaola MDM
            </span>
          </div>
          <p className="mdm-desc">
            {mdmPolicy === 'verified_only'
              ? 'Chế độ B2G / Cơ quan: Chỉ cho phép cài ứng dụng Chính thức & Đã kiểm định.'
              : 'Chế độ Cá nhân: Mở toàn bộ kho ứng dụng cộng đồng (GitOps sandbox).'}
          </p>
          <button
            className={`toggle-btn ${mdmPolicy === 'verified_only' ? 'gov-active' : ''}`}
            onClick={toggleMdmMode}
          >
            {mdmPolicy === 'verified_only' ? (
              <>
                <Lock size={14} /> Đang bật Khóa B2G
              </>
            ) : (
              <>
                <Shield size={14} /> Bật chế độ B2G / MDM
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-area">
        <header className="topbar">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Tìm ứng dụng (vd: Hóa đơn XML, Canon 2900, Zalo, Office...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="topbar-actions">
            <button
              className="pill-btn"
              onClick={() => refreshCatalog(true)}
              disabled={syncingCatalog}
              title={
                catalogSource === 'online'
                  ? 'Đang đồng bộ trực tuyến từ repo.kaola.vn'
                  : catalogSource === 'cache'
                    ? 'Đang dùng bản lưu đệm cục bộ'
                    : 'Đang dùng danh mục tích hợp sẵn (ngoại tuyến)'
              }
            >
              <RefreshCw size={15} className={syncingCatalog ? 'spin' : ''} />
              {syncingCatalog
                ? 'Đang đồng bộ...'
                : catalogSource === 'online'
                  ? 'Làm mới kho'
                  : 'Đồng bộ kho'}
            </button>
            <button className="pill-btn" onClick={() => setShowContribute(true)}>
              <GitPullRequest size={15} />
              Đóng góp ứng dụng
            </button>
            <button className="pill-btn kaola-id" onClick={toggleKaolaId}>
              <UserCircle2 size={16} />
              {kaolaUser ? kaolaUser : 'Đăng nhập Kaola ID'}
            </button>
          </div>
        </header>

        <div className="content-wrap">
          <section className="hero-banner">
            <div>
              <h1>
                {activeSection === 'apps'
                  ? 'Kho ứng dụng chuẩn hóa cho Việt Nam'
                  : 'Khu Giải trí & Trò chơi'}
              </h1>
              <p>
                {activeSection === 'apps'
                  ? 'Tự động điều phối APT, Flatpak Sandbox và PWA từ máy chủ Mirror tại Việt Nam. Mọi gói đều được ký số GPG và phân tầng tin cậy minh bạch.'
                  : 'Tách biệt hoàn toàn khỏi ứng dụng công việc. 100% trò chơi mã nguồn mở & bản quyền sạch, không quảng cáo, cài đặt 1 chạm.'}
              </p>
            </div>
            <div className="hero-stats">
              <div className="stat-chip">
                <strong>{activeSection === 'apps' ? sectionCounts.apps : sectionCounts.games}</strong>
                <span>{activeSection === 'apps' ? 'Ứng dụng' : 'Trò chơi'}</span>
              </div>
              <div className="stat-chip">
                <strong>{Object.keys(installedIds).length}</strong>
                <span>Đã cài đặt</span>
              </div>
            </div>
          </section>

          {mdmPolicy === 'verified_only' && (
            <div className="gov-notice">
              <Lock size={16} />
              <span>
                <strong>Chính sách ATTT đang kích hoạt:</strong> Các ứng dụng nhóm{' '}
                <em>Cộng đồng đóng góp</em> đã bị ẩn bởi <strong>Kaola MDM</strong>.
              </span>
            </div>
          )}

          <div className="filter-bar">
            <div className="tier-filters">
              <button
                className={`filter-chip ${selectedTier === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedTier('all')}
              >
                Tất cả tầng tin cậy
              </button>
              <button
                className={`filter-chip ${selectedTier === 'official' ? 'active' : ''}`}
                onClick={() => setSelectedTier('official')}
              >
                Kaola Official
              </button>
              <button
                className={`filter-chip ${selectedTier === 'verified' ? 'active' : ''}`}
                onClick={() => setSelectedTier('verified')}
              >
                Đã kiểm định (B2G)
              </button>
              {mdmPolicy === 'all' && (
                <button
                  className={`filter-chip ${selectedTier === 'community' ? 'active' : ''}`}
                  onClick={() => setSelectedTier('community')}
                >
                  Cộng đồng đóng góp
                </button>
              )}
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Hiển thị <strong>{visibleRecipes.length}</strong>{' '}
              {activeSection === 'apps' ? 'ứng dụng' : 'trò chơi'}
            </span>
          </div>

          <div className="app-grid">
            {visibleRecipes.map((app) => {
              const isInstalled = Boolean(installedIds[app.id]);
              const isBusy = busyId === app.id;
              const tierInfo = TIER_LABEL[app.trust_tier];

              return (
                <article
                  key={app.id}
                  className="app-card"
                  onClick={() => setActiveApp(app)}
                >
                  <div className="app-card-top">
                    <div className={`app-icon-box ${app.trust_tier}`}>
                      <Package size={22} />
                    </div>
                    <div className="app-title-wrap">
                      <div className="app-name">{app.name}</div>
                      <div className="app-id">{app.id}</div>
                    </div>
                  </div>

                  <p className="app-summary">{app.summary_vi}</p>

                  <div className="badge-row">
                    <span className={`badge ${app.trust_tier}`}>
                      {tierInfo.icon} {tierInfo.label}
                    </span>
                    <span className="badge format">{app.format}</span>
                  </div>

                  <div className="app-card-footer">
                    <span className="license-text">{app.license}</span>
                    {isBusy ? (
                      <button className="action-btn busy" disabled>
                        Đang xử lý...
                      </button>
                    ) : isInstalled ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="action-btn install"
                          onClick={(e) => handleLaunchApp(app, e)}
                        >
                          <ExternalLink size={14} /> Mở ngay
                        </button>
                        <button
                          className="action-btn"
                          style={{
                            background: '#fef2f2',
                            color: '#dc2626',
                            padding: '7px 9px',
                          }}
                          title="Gỡ cài đặt"
                          onClick={(e) => handleUninstallApp(app, e)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="action-btn install"
                        onClick={(e) => handleInstallApp(app, e)}
                      >
                        <Download size={14} /> Cài đặt
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      {/* App Detail Modal */}
      {activeApp && (
        <div className="modal-backdrop" onClick={() => setActiveApp(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: 19, marginBottom: 4 }}>{activeApp.name}</h2>
                <div className="badge-row">
                  <span className={`badge ${activeApp.trust_tier}`}>
                    {TIER_LABEL[activeApp.trust_tier].icon}{' '}
                    {TIER_LABEL[activeApp.trust_tier].label}
                  </span>
                  <span className="badge format">{activeApp.format}</span>
                </div>
              </div>
              <button className="close-btn" onClick={() => setActiveApp(null)}>
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: 14, color: '#334155' }}>{activeApp.summary_vi}</p>

            <div className="meta-grid">
              <div>
                <div className="meta-label">Định danh (App ID)</div>
                <div style={{ fontFamily: 'monospace', fontSize: 12 }}>{activeApp.id}</div>
              </div>
              <div>
                <div className="meta-label">Giấy phép (License)</div>
                <div>{activeApp.license}</div>
              </div>
              <div>
                <div className="meta-label">Đơn vị duy trì</div>
                <div>{activeApp.maintainer}</div>
              </div>
              <div>
                <div className="meta-label">Nguồn phân phối</div>
                <div>{activeApp.source.type}</div>
              </div>
            </div>

            <div className="meta-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Terminal size={13} /> Lệnh thực thi tầng hệ thống (Kaola Rust Backend)
            </div>
            <div className="cmd-box">$ {buildInstallCommand(activeApp)}</div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="pill-btn" onClick={() => setActiveApp(null)}>
                Đóng
              </button>
              {installedIds[activeApp.id] ? (
                <>
                  <button
                    className="pill-btn"
                    style={{ color: '#dc2626', borderColor: '#fecaca' }}
                    onClick={() => handleUninstallApp(activeApp)}
                  >
                    <Trash2 size={14} /> Gỡ cài đặt
                  </button>
                  <button
                    className="action-btn install"
                    onClick={() => handleLaunchApp(activeApp)}
                  >
                    <ExternalLink size={14} /> Mở ứng dụng
                  </button>
                </>
              ) : (
                <button
                  className="action-btn install"
                  onClick={() => handleInstallApp(activeApp)}
                >
                  <Download size={14} /> Cài đặt ngay
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GitOps Contribute Modal */}
      {showContribute && (
        <div className="modal-backdrop" onClick={() => setShowContribute(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: 18 }}>Đóng góp ứng dụng cho Kaola Store (GitOps)</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Dành cho cộng đồng lập trình viên & đối tác phần mềm Việt Nam
                </p>
              </div>
              <button className="close-btn" onClick={() => setShowContribute(false)}>
                <X size={18} />
              </button>
            </div>

            <ol style={{ paddingLeft: 18, fontSize: 13, color: '#334155', display: 'grid', gap: 8 }}>
              <li>
                Fork kho mã nguồn <code>kaolaOS</code> và tạo tệp{' '}
                <code>store-recipes/apps/&lt;app-id&gt;/recipe.yaml</code>.
              </li>
              <li>
                Khai báo nguồn mở hoặc link tải chính chủ (Flatpak / PWA / APT) —{' '}
                <strong>không upload file nhị phân trực tiếp</strong>.
              </li>
              <li>
                Mở Pull Request: CI sẽ tự động kiểm tra JSON Schema, quét lỗ hổng CVE và ký GPG
                trước khi xuất bản lên Kaola Store.
              </li>
            </ol>

            <div className="cmd-box">
              {`id: vn.kaola.community.my-app\nname: Tên Ứng Dụng\nformat: flatpak # hoặc pwa / deb\ntrust_tier: community\nsource:\n  type: pwa_url\n  url: "https://example.vn"`}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="action-btn install" onClick={() => setShowContribute(false)}>
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="toast">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
