import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Folder,
  FolderPlus,
  HardDrive,
  Home,
  Image,
  LayoutGrid,
  List,
  Monitor,
  Music,
  Pencil,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';

interface FsItem {
  name: string;
  path: string;
  isDir: boolean;
  ext: string;
  size: number;
  mtime: number;
}

interface DriveInfo {
  name: string;
  mount: string;
  kind: 'system' | 'data' | 'usb' | 'cloud';
  total: number;
  free: number;
}

interface ExplorerTab {
  id: string;
  title: string;
  location: string; // 'quick-access' | 'kaola-drive' | 'documents' | 'downloads' | ... | real path
  history: string[];
  historyIdx: number;
}

const SIDEBAR_LOCATIONS: {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  sub?: string;
}[] = [
  { id: 'quick-access', label: 'Trang chủ', icon: <Home size={17} />, color: '#20498B', bg: '#e7effa' },
  {
    id: 'kaola-drive',
    label: 'Kaola Drive',
    icon: <Cloud size={17} />,
    color: '#0284c7',
    bg: '#e0f2fe',
    sub: 'Đám mây Kaola ID',
  },
  { id: 'desktop', label: 'Màn hình nền', icon: <Monitor size={17} />, color: '#2563eb', bg: '#dbeafe', sub: 'Lưu cục bộ' },
  { id: 'documents', label: 'Tài liệu', icon: <FileText size={17} />, color: '#20498B', bg: '#e7effa', sub: 'Lưu cục bộ' },
  { id: 'downloads', label: 'Tải xuống', icon: <Download size={17} />, color: '#059669', bg: '#d1fae5', sub: 'Lưu cục bộ' },
  { id: 'pictures', label: 'Hình ảnh', icon: <Image size={17} />, color: '#7c3aed', bg: '#ede9fe', sub: 'Lưu cục bộ' },
  { id: 'music', label: 'Nhạc', icon: <Music size={17} />, color: '#db2777', bg: '#fce7f3', sub: 'Lưu cục bộ' },
  { id: 'videos', label: 'Phim', icon: <Film size={17} />, color: '#ea580c', bg: '#ffedd5', sub: 'Lưu cục bộ' },
  { id: 'home', label: 'Máy tính của tôi', icon: <HardDrive size={17} />, color: '#475569', bg: '#f1f5f9' },
  { id: 'trash', label: 'Thùng rác', icon: <Trash2 size={17} />, color: '#64748b', bg: '#f1f5f9' },
];

function getLabelForLocation(loc: string): string {
  const found = SIDEBAR_LOCATIONS.find((s) => s.id === loc);
  if (found) return found.label;
  const parts = loc.split(/[/\\]/).filter(Boolean);
  return parts[parts.length - 1] || loc;
}

function formatSize(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatGb(bytes: number): string {
  if (!bytes) return '0 GB';
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function renderFileIcon(item: FsItem, size = 34) {
  if (item.isDir) return <Folder size={size} fill="#f5b935" color="#d99714" />;
  if (['.xml'].includes(item.ext)) return <FileCode2 size={size} color="#059669" />;
  if (['.xlsx', '.xls', '.csv'].includes(item.ext)) return <FileSpreadsheet size={size} color="#16a34a" />;
  if (['.png', '.jpg', '.jpeg', '.svg', '.webp'].includes(item.ext)) return <Image size={size} color="#7c3aed" />;
  return <FileText size={size} color="#20498B" />;
}

export default function App() {
  const [tabs, setTabs] = useState<ExplorerTab[]>([
    { id: 'tab-1', title: 'Trang chủ', location: 'quick-access', history: ['quick-access'], historyIdx: 0 },
    { id: 'tab-2', title: 'Tài liệu', location: 'documents', history: ['documents'], historyIdx: 0 },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [items, setItems] = useState<FsItem[]>([]);
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  };

  const fetchLocation = async (loc: string) => {
    if (loc === 'quick-access' || loc === 'trash') {
      setItems([]);
      return;
    }
    if (loc === 'home') {
      setItems([]);
      try {
        const resp = await fetch('/api/fs/drives');
        const data = (await resp.json()) as { drives?: DriveInfo[] };
        setDrives(data.drives || []);
      } catch {
        setDrives([]);
      }
      return;
    }
    try {
      const resp = await fetch(`/api/fs/list?path=${encodeURIComponent(loc)}`);
      const data = (await resp.json()) as { items?: FsItem[] };
      setItems(data.items || []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    setSelectedPath(null);
    setSearch('');
    fetchLocation(activeTab.location);
  }, [activeTab.id, activeTab.location]);

  const navigateTab = (newLoc: string) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextHistory = [...t.history.slice(0, t.historyIdx + 1), newLoc];
        return {
          ...t,
          location: newLoc,
          title: getLabelForLocation(newLoc),
          history: nextHistory,
          historyIdx: nextHistory.length - 1,
        };
      })
    );
  };

  const openNewTab = (loc = 'quick-access') => {
    const id = `tab-${Date.now()}`;
    setTabs((prev) => [
      ...prev,
      { id, title: getLabelForLocation(loc), location: loc, history: [loc], historyIdx: 0 },
    ]);
    setActiveTabId(id);
  };

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    const idx = tabs.findIndex((t) => t.id === id);
    const nextTabs = tabs.filter((t) => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      setActiveTabId(nextTabs[Math.max(0, idx - 1)].id);
    }
  };

  const goBack = () => {
    if (activeTab.historyIdx <= 0) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const idx = t.historyIdx - 1;
        const loc = t.history[idx];
        return { ...t, historyIdx: idx, location: loc, title: getLabelForLocation(loc) };
      })
    );
  };

  const goForward = () => {
    if (activeTab.historyIdx >= activeTab.history.length - 1) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const idx = t.historyIdx + 1;
        const loc = t.history[idx];
        return { ...t, historyIdx: idx, location: loc, title: getLabelForLocation(loc) };
      })
    );
  };

  const handleNewFolder = async () => {
    if (activeTab.location === 'quick-access' || activeTab.location === 'kaola-drive' || activeTab.location === 'trash') {
      notify('Hãy mở một thư mục cục bộ (vd: Tài liệu, Tải xuống) để tạo thư mục mới.');
      return;
    }
    const name = window.prompt('Nhập tên thư mục mới:', 'Thư mục mới');
    if (!name?.trim()) return;
    await fetch('/api/fs/mkdir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parentPath: activeTab.location, name: name.trim() }),
    });
    notify(`Đã tạo thư mục "${name.trim()}".`);
    fetchLocation(activeTab.location);
  };

  const filteredItems = items.filter((it) =>
    search.trim() ? it.name.toLowerCase().includes(search.toLowerCase()) : true
  );

  const selectedItem = items.find((i) => i.path === selectedPath) || null;

  return (
    <div className="explorer-root">
      {/* HÀNG 1: THANH TAB TRÊN CÙNG CHUẨN WINDOWS 11 */}
      <div className="tabbar">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`tab-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTabId(tab.id)}
            >
              {tab.location === 'quick-access' ? (
                <Home size={14} color={isActive ? '#20498B' : '#64748b'} />
              ) : tab.location === 'kaola-drive' ? (
                <Cloud size={14} color="#0284c7" />
              ) : (
                <Folder size={14} fill="#f5b935" color="#d99714" />
              )}
              <span className="tab-title">{tab.title}</span>
              {tabs.length > 1 && (
                <button className="tab-close" onClick={(e) => closeTab(tab.id, e)} title="Đóng tab">
                  <X size={13} />
                </button>
              )}
            </div>
          );
        })}

        <button className="tab-add-btn" onClick={() => openNewTab('quick-access')} title="Mở tab mới (Ctrl+T)">
          <Plus size={16} />
        </button>
      </div>

      {/* HÀNG 2: ĐIỀU HƯỚNG + THANH ĐỊA CHỈ + TÌM KIẾM */}
      <div className="navbar">
        <button className="nav-icon-btn" disabled={activeTab.historyIdx <= 0} onClick={goBack} title="Quay lại">
          <ArrowLeft size={16} />
        </button>
        <button
          className="nav-icon-btn"
          disabled={activeTab.historyIdx >= activeTab.history.length - 1}
          onClick={goForward}
          title="Tiến tới"
        >
          <ArrowRight size={16} />
        </button>
        <button className="nav-icon-btn" onClick={() => navigateTab('quick-access')} title="Về Trang chủ">
          <ArrowUp size={16} />
        </button>
        <button className="nav-icon-btn" onClick={() => fetchLocation(activeTab.location)} title="Làm mới">
          <RefreshCw size={15} />
        </button>

        <div className="breadcrumb-bar">
          <button className="crumb-btn" onClick={() => navigateTab('quick-access')}>
            <Home size={14} /> Trang chủ
          </button>
          {activeTab.location !== 'quick-access' && (
            <>
              <ChevronRight size={14} color="#94a3b8" />
              <button className="crumb-btn current">{activeTab.title}</button>
            </>
          )}
        </div>

        <div className="search-wrap">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder={`Tìm trong ${activeTab.title}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* HÀNG 3: THANH CÔNG CỤ THAO TÁC NHANH */}
      <div className="cmdbar">
        <div className="cmd-group">
          <button className="cmd-btn primary" onClick={handleNewFolder}>
            <FolderPlus size={15} /> Mới
          </button>
          <div className="cmd-divider" />
          <button className="cmd-btn" disabled={!selectedItem} onClick={() => notify(`Đã cắt "${selectedItem?.name}"`)}>
            <Scissors size={15} />
          </button>
          <button className="cmd-btn" disabled={!selectedItem} onClick={() => notify(`Đã sao chép "${selectedItem?.name}"`)}>
            <Copy size={15} />
          </button>
          <button className="cmd-btn" disabled={!selectedItem} onClick={() => notify(`Đổi tên "${selectedItem?.name}"`)}>
            <Pencil size={15} />
          </button>
          <button className="cmd-btn" disabled={!selectedItem} onClick={() => notify(`Đã chuyển "${selectedItem?.name}" vào Thùng rác`)}>
            <Trash2 size={15} />
          </button>

          {selectedItem && !selectedItem.isDir && (
            <>
              <div className="cmd-divider" />
              <button
                className="cmd-btn kaola-accent"
                onClick={() => notify(`Đang mở chia sẻ Kaola Drive cho "${selectedItem.name}"`)}
              >
                <Share2 size={14} /> Kaola Drive
              </button>
              <button
                className="cmd-btn kaola-accent"
                onClick={() => notify(`Đang gọi USB Token PKCS#11 ký số tệp "${selectedItem.name}"`)}
              >
                <ShieldCheck size={14} /> Ký số
              </button>
            </>
          )}
        </div>

        <div className="cmd-group">
          <button
            className="cmd-btn"
            onClick={() => setViewMode((v) => (v === 'grid' ? 'list' : 'grid'))}
          >
            {viewMode === 'grid' ? <List size={15} /> : <LayoutGrid size={15} />}
            {viewMode === 'grid' ? 'Danh sách' : 'Biểu tượng lớn'}
          </button>
        </div>
      </div>

      {/* NỘI DUNG CHÍNH: THANH BÊN THOÁNG + VÙNG TỆP */}
      <div className="workspace">
        <aside className="sidebar">
          {SIDEBAR_LOCATIONS.slice(0, 2).map((loc) => (
            <button
              key={loc.id}
              className={`side-btn ${activeTab.location === loc.id ? 'active' : ''}`}
              onClick={() => navigateTab(loc.id)}
              onAuxClick={(e) => e.button === 1 && openNewTab(loc.id)}
            >
              <span style={{ color: loc.color, display: 'grid' }}>{loc.icon}</span>
              <span>{loc.label}</span>
            </button>
          ))}

          <div className="sidebar-sep" />

          {SIDEBAR_LOCATIONS.slice(2, 8).map((loc) => (
            <button
              key={loc.id}
              className={`side-btn ${activeTab.location === loc.id ? 'active' : ''}`}
              onClick={() => navigateTab(loc.id)}
              onAuxClick={(e) => e.button === 1 && openNewTab(loc.id)}
            >
              <span style={{ color: loc.color, display: 'grid' }}>{loc.icon}</span>
              <span>{loc.label}</span>
            </button>
          ))}

          <div className="sidebar-sep" />

          {SIDEBAR_LOCATIONS.slice(8).map((loc) => (
            <button
              key={loc.id}
              className={`side-btn ${activeTab.location === loc.id ? 'active' : ''}`}
              onClick={() => navigateTab(loc.id)}
            >
              <span style={{ color: loc.color, display: 'grid' }}>{loc.icon}</span>
              <span>{loc.label}</span>
            </button>
          ))}
        </aside>

        <section className="file-pane" onClick={() => setSelectedPath(null)}>
          {activeTab.location === 'quick-access' ? (
            <>
              <div className="section-header">Truy cập nhanh</div>
              <div className="quick-grid">
                {SIDEBAR_LOCATIONS.slice(1, 8).map((loc) => (
                  <div
                    key={loc.id}
                    className="quick-card"
                    onClick={() => navigateTab(loc.id)}
                    onAuxClick={(e) => e.button === 1 && openNewTab(loc.id)}
                  >
                    <div className="folder-badge" style={{ background: loc.bg, color: loc.color }}>
                      {loc.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{loc.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{loc.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Mẹo: Nhấp chuột giữa vào bất kỳ thư mục nào hoặc bấm dấu <strong>+</strong> trên
                cùng để mở thêm Tab mới trong cùng một cửa sổ.
              </div>
            </>
          ) : activeTab.location === 'home' ? (
            <>
              <div className="section-header">Thiết bị và ổ đĩa ({drives.length})</div>
              <div className="drive-grid">
                {drives.map((drv) => {
                  const used = Math.max(0, drv.total - drv.free);
                  const pct = drv.total > 0 ? Math.min(100, Math.round((used / drv.total) * 100)) : 0;
                  return (
                    <div
                      key={drv.mount}
                      className="drive-card"
                      onDoubleClick={() => navigateTab(drv.mount)}
                      onClick={() => navigateTab(drv.mount)}
                      onAuxClick={(e) => e.button === 1 && openNewTab(drv.mount)}
                    >
                      <div
                        className="folder-badge"
                        style={{
                          background: drv.kind === 'cloud' ? '#e0f2fe' : '#e7effa',
                          color: drv.kind === 'cloud' ? '#0284c7' : '#20498B',
                        }}
                      >
                        {drv.kind === 'cloud' ? <Cloud size={22} /> : <HardDrive size={22} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {drv.name}
                        </div>
                        <div className="drive-bar-track">
                          <div
                            className={`drive-bar-fill ${pct > 88 ? 'warn' : ''}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          Còn trống {formatGb(drv.free)} / {formatGb(drv.total)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Cắm USB hoặc ổ cứng rời vào máy tính sẽ tự động hiển thị tại đây.
              </div>
            </>
          ) : activeTab.location === 'trash' ? (
            <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
              <Trash2 size={42} style={{ marginBottom: 10, opacity: 0.4 }} />
              <div>Thùng rác hiện đang trống.</div>
            </div>
          ) : filteredItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
              Thư mục này chưa có tệp nào.
            </div>
          ) : viewMode === 'grid' ? (
            <div className="items-grid">
              {filteredItems.map((item) => (
                <div
                  key={item.path}
                  className={`grid-item ${selectedPath === item.path ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPath(item.path);
                  }}
                  onDoubleClick={() => {
                    if (item.isDir && !item.path.startsWith('kaola-drive/')) {
                      navigateTab(item.path);
                    } else {
                      notify(`Đang mở "${item.name}"...`);
                    }
                  }}
                >
                  {renderFileIcon(item, 42)}
                  <span className="grid-item-name">{item.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <table className="items-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Loại</th>
                  <th>Kích thước</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr
                    key={item.path}
                    className={selectedPath === item.path ? 'selected' : ''}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPath(item.path);
                    }}
                    onDoubleClick={() => {
                      if (item.isDir && !item.path.startsWith('kaola-drive/')) {
                        navigateTab(item.path);
                      } else {
                        notify(`Đang mở "${item.name}"...`);
                      }
                    }}
                  >
                    <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {renderFileIcon(item, 18)}
                      <span>{item.name}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {item.isDir ? 'Thư mục' : item.ext ? `Tệp ${item.ext.toUpperCase()}` : 'Tệp'}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {item.isDir ? '—' : formatSize(item.size)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* THANH TRẠNG THÁI */}
      <footer className="statusbar">
        <span>
          {activeTab.location === 'quick-access'
            ? '7 mục Truy cập nhanh'
            : `${filteredItems.length} mục`}
          {selectedItem ? ` · Đã chọn: ${selectedItem.name}` : ''}
        </span>
        <span>Kaola Files · KaolaOS</span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
