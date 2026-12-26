import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  LayoutDashboard,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Activity,
  ActivityType,
  CompanySettings,
  CrmSnapshot,
  Customer,
  CustomerType,
  Deal,
  DealStage,
  Product,
  Quote,
  QuoteItem,
  QuoteStatus,
} from './types';
import { calcQuoteTotals, exportCustomersCsv, formatVnd, makeId, vndToWords } from './utils';

type TabId = 'dashboard' | 'customers' | 'quotes' | 'deals' | 'products' | 'activities' | 'sync';

const STAGES: { id: DealStage; label: string }[] = [
  { id: 'new', label: 'Mới tiếp nhận' },
  { id: 'quoted', label: 'Đã gửi báo giá' },
  { id: 'negotiating', label: 'Đang đàm phán' },
  { id: 'won', label: 'Chốt thành công' },
  { id: 'lost', label: 'Thất bại' },
];

const QUOTE_STATUS_LABEL: Record<QuoteStatus, { text: string; cls: string }> = {
  draft: { text: 'Bản nháp', cls: 'pill-blue' },
  sent: { text: 'Đã gửi khách', cls: 'pill-amber' },
  approved: { text: 'Khách đồng ý', cls: 'pill-green' },
  rejected: { text: 'Từ chối', cls: 'pill-red' },
};

const DEFAULT_SNAPSHOT: CrmSnapshot = {
  customers: [],
  products: [],
  deals: [],
  quotes: [],
  activities: [],
  pos_summary: {},
  company: {
    company_name: 'CÔNG TY CỔ PHẦN CÔNG NGHỆ KAOLA VIỆT NAM',
    tax_code: '0316888999',
    address: 'TP. Hồ Chí Minh, Việt Nam',
    phone: '028 3899 6868',
    email: 'sales@kaola.vn',
    bank_info: 'Techcombank — STK: 19036868888999',
    rep_name: 'Phòng Kinh Doanh',
    drive_sync_dir: '~/KaolaDrive/KaolaBusiness',
    last_sync_at: '',
  },
};

export default function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [data, setData] = useState<CrmSnapshot>(DEFAULT_SNAPSHOT);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Modals
  const [customerModal, setCustomerModal] = useState<Partial<Customer> | null>(null);
  const [productModal, setProductModal] = useState<Partial<Product> | null>(null);
  const [dealModal, setDealModal] = useState<Partial<Deal> | null>(null);
  const [quoteModal, setQuoteModal] = useState<Partial<Quote> | null>(null);
  const [printQuote, setPrintQuote] = useState<Quote | null>(null);
  const [activityModal, setActivityModal] = useState<Partial<Activity> | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  };

  const refreshAll = async () => {
    try {
      const res = await fetch('/api/crm/snapshot');
      if (res.ok) {
        const snap: CrmSnapshot = await res.json();
        setData(snap);
      }
    } catch {
      // Preview mode outside KaolaOS backend
    }
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const customerMap = useMemo(() => {
    const m: Record<string, Customer> = {};
    for (const c of data.customers) m[c.id] = c;
    return m;
  }, [data.customers]);

  const postApi = async (url: string, body: unknown): Promise<boolean> => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        await refreshAll();
        return true;
      }
    } catch {
      // Fallback local state in preview mode
    }
    return false;
  };

  // --- Save handlers ---
  const saveCustomer = async () => {
    if (!customerModal?.full_name?.trim()) {
      notify('Vui lòng nhập họ tên hoặc tên người liên hệ.');
      return;
    }
    const now = new Date().toISOString();
    const record: Customer = {
      id: customerModal.id || makeId(),
      code: customerModal.code || `KH-${String(data.customers.length + 1).padStart(4, '0')}`,
      type: (customerModal.type as CustomerType) || 'business',
      full_name: customerModal.full_name.trim(),
      company_name: customerModal.company_name || '',
      tax_code: customerModal.tax_code || '',
      phone: customerModal.phone || '',
      zalo: customerModal.zalo || '',
      email: customerModal.email || '',
      address: customerModal.address || '',
      source: customerModal.source || 'Zalo / Giới thiệu',
      segment: customerModal.segment || 'Tiềm năng',
      tags: customerModal.tags || '',
      note: customerModal.note || '',
      created_at: customerModal.created_at || now,
      updated_at: now,
    };
    const ok = await postApi('/api/crm/customers/save', record);
    if (!ok) {
      setData((prev) => ({
        ...prev,
        customers: [record, ...prev.customers.filter((c) => c.id !== record.id)],
      }));
    }
    setCustomerModal(null);
    notify(`Đã lưu khách hàng ${record.full_name}.`);
  };

  const deleteCustomer = async (id: string) => {
    const ok = await postApi('/api/crm/delete', { table: 'customers', id });
    if (!ok) setData((p) => ({ ...p, customers: p.customers.filter((c) => c.id !== id) }));
    notify('Đã xóa khách hàng.');
  };

  const saveProduct = async () => {
    if (!productModal?.name?.trim()) {
      notify('Vui lòng nhập tên sản phẩm / dịch vụ.');
      return;
    }
    const now = new Date().toISOString();
    const record: Product = {
      id: productModal.id || makeId(),
      sku: productModal.sku || `SP-${String(data.products.length + 1).padStart(4, '0')}`,
      name: productModal.name.trim(),
      unit: productModal.unit || 'Cái',
      price: Number(productModal.price || 0),
      vat_rate: Number(productModal.vat_rate ?? 8),
      stock: Number(productModal.stock ?? 0),
      category: productModal.category || 'Chung',
      updated_at: now,
    };
    const ok = await postApi('/api/crm/products/save', record);
    if (!ok) {
      setData((p) => ({ ...p, products: [record, ...p.products.filter((x) => x.id !== record.id)] }));
    }
    setProductModal(null);
    notify(`Đã lưu sản phẩm "${record.name}" (dùng chung với Kaola POS).`);
  };

  const saveDeal = async () => {
    if (!dealModal?.title?.trim()) {
      notify('Vui lòng nhập tên cơ hội bán hàng.');
      return;
    }
    const now = new Date().toISOString();
    const record: Deal = {
      id: dealModal.id || makeId(),
      customer_id: dealModal.customer_id || data.customers[0]?.id || '',
      title: dealModal.title.trim(),
      value_vnd: Number(dealModal.value_vnd || 0),
      stage: (dealModal.stage as DealStage) || 'new',
      expected_close_date: dealModal.expected_close_date || now.slice(0, 10),
      probability: Number(dealModal.probability ?? 50),
      note: dealModal.note || '',
      created_at: dealModal.created_at || now,
      updated_at: now,
    };
    const ok = await postApi('/api/crm/deals/save', record);
    if (!ok) setData((p) => ({ ...p, deals: [record, ...p.deals.filter((d) => d.id !== record.id)] }));
    setDealModal(null);
    notify(`Đã lưu cơ hội "${record.title}".`);
  };

  const moveDealStage = async (deal: Deal, nextStage: DealStage) => {
    const updated: Deal = { ...deal, stage: nextStage, updated_at: new Date().toISOString() };
    const ok = await postApi('/api/crm/deals/save', updated);
    if (!ok) setData((p) => ({ ...p, deals: p.deals.map((d) => (d.id === deal.id ? updated : d)) }));
  };

  const openNewQuote = () => {
    const today = new Date().toISOString().slice(0, 10);
    const valid = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    setQuoteModal({
      quote_number: `BG-${new Date().getFullYear()}-${String(data.quotes.length + 1).padStart(4, '0')}`,
      customer_id: data.customers[0]?.id || '',
      title: 'Báo giá sản phẩm & dịch vụ',
      issue_date: today,
      valid_until: valid,
      status: 'draft',
      items: [
        { id: makeId(), name: '', unit: 'Cái', quantity: 1, unit_price: 0, discount_pct: 0, vat_rate: 8 },
      ],
      note: 'Giá đã bao gồm chi phí giao hàng & hỗ trợ triển khai. Hiệu lực báo giá 15 ngày.',
    });
  };

  const saveQuote = async () => {
    if (!quoteModal?.title?.trim()) {
      notify('Vui lòng nhập tiêu đề báo giá.');
      return;
    }
    const items = (quoteModal.items || []).filter((i) => i.name.trim());
    if (items.length === 0) {
      notify('Vui lòng thêm ít nhất 1 dòng hàng hóa/dịch vụ.');
      return;
    }
    const totals = calcQuoteTotals(items);
    const now = new Date().toISOString();
    const record: Quote = {
      id: quoteModal.id || makeId(),
      quote_number: quoteModal.quote_number || `BG-${new Date().getFullYear()}-0001`,
      customer_id: quoteModal.customer_id || '',
      title: quoteModal.title.trim(),
      issue_date: quoteModal.issue_date || now.slice(0, 10),
      valid_until: quoteModal.valid_until || now.slice(0, 10),
      status: (quoteModal.status as QuoteStatus) || 'draft',
      items,
      ...totals,
      note: quoteModal.note || '',
      created_at: quoteModal.created_at || now,
      updated_at: now,
    };
    const ok = await postApi('/api/crm/quotes/save', record);
    if (!ok) setData((p) => ({ ...p, quotes: [record, ...p.quotes.filter((q) => q.id !== record.id)] }));
    setQuoteModal(null);
    notify(`Đã lưu báo giá ${record.quote_number} (${formatVnd(record.grand_total)} đ).`);
  };

  const convertQuoteToDeal = async (q: Quote) => {
    const now = new Date().toISOString();
    const deal: Deal = {
      id: makeId(),
      customer_id: q.customer_id,
      title: `[${q.quote_number}] ${q.title}`,
      value_vnd: q.grand_total,
      stage: q.status === 'approved' ? 'won' : 'quoted',
      expected_close_date: q.valid_until,
      probability: q.status === 'approved' ? 100 : 60,
      note: `Tạo từ báo giá ${q.quote_number}`,
      created_at: now,
      updated_at: now,
    };
    const ok = await postApi('/api/crm/deals/save', deal);
    if (!ok) setData((p) => ({ ...p, deals: [deal, ...p.deals] }));
    notify(`Đã chuyển báo giá ${q.quote_number} sang Cơ hội bán hàng!`);
    setTab('deals');
  };

  const saveActivity = async () => {
    if (!activityModal?.title?.trim()) {
      notify('Vui lòng nhập nội dung lịch hẹn / chăm sóc.');
      return;
    }
    const now = new Date().toISOString();
    const record: Activity = {
      id: activityModal.id || makeId(),
      customer_id: activityModal.customer_id || data.customers[0]?.id || '',
      type: (activityModal.type as ActivityType) || 'call',
      title: activityModal.title.trim(),
      content: activityModal.content || '',
      due_date: activityModal.due_date || now.slice(0, 10),
      is_done: Boolean(activityModal.is_done),
      created_at: activityModal.created_at || now,
      updated_at: now,
    };
    const ok = await postApi('/api/crm/activities/save', record);
    if (!ok) setData((p) => ({ ...p, activities: [record, ...p.activities.filter((a) => a.id !== record.id)] }));
    setActivityModal(null);
    notify('Đã lưu lịch chăm sóc khách hàng.');
  };

  const toggleActivityDone = async (a: Activity) => {
    const updated = { ...a, is_done: !a.is_done, updated_at: new Date().toISOString() };
    const ok = await postApi('/api/crm/activities/save', updated);
    if (!ok) setData((p) => ({ ...p, activities: p.activities.map((x) => (x.id === a.id ? updated : x)) }));
  };

  const handleDriveSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/crm/sync/kaola-drive', { method: 'POST' });
      const r = await res.json();
      if (r.ok) {
        await refreshAll();
        notify(`Đồng bộ Kaola Drive xong! Đã đẩy ${r.pushed} & gộp ${r.merged} thay đổi từ nhóm.`);
      } else {
        notify(r.error || 'Chưa tìm thấy thư mục Kaola Drive.');
      }
    } catch {
      notify('Chức năng Đồng bộ Kaola Drive chạy trực tiếp trên máy cài KaolaOS.');
    } finally {
      setSyncing(false);
    }
  };

  const handleBackupDb = async () => {
    try {
      const res = await fetch('/api/crm/backup', { method: 'POST' });
      const r = await res.json();
      if (r.ok) notify(`Đã sao lưu nguyên file DB tại: ${r.backupPath}`);
      else notify(r.error || 'Không thể sao lưu DB.');
    } catch {
      notify('Chức năng Sao lưu SQLite chạy trực tiếp trên KaolaOS.');
    }
  };

  const saveCompanySettings = async (next: CompanySettings) => {
    setData((p) => ({ ...p, company: next }));
    const ok = await postApi('/api/crm/company/save', next);
    if (ok) notify('Đã lưu thông tin công ty & thư mục Kaola Drive.');
    else notify('Đã lưu tạm thông tin công ty.');
  };

  // Metrics
  const pipelineVal = data.deals.filter((d) => d.stage !== 'lost' && d.stage !== 'won').reduce((s, d) => s + d.value_vnd, 0);
  const wonVal = data.deals.filter((d) => d.stage === 'won').reduce((s, d) => s + d.value_vnd, 0);
  const pendingTasks = data.activities.filter((a) => !a.is_done);

  const filteredCustomers = data.customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.company_name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.tax_code.includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  return (
    <div className="crm-shell">
      <aside className="sidebar no-print">
        <div className="brand-box">
          <div className="brand-icon">K</div>
          <div>
            <div className="brand-title">Kaola CRM</div>
            <div className="brand-sub">Offline · Liên thông POS</div>
          </div>
        </div>

        <nav className="nav-list">
          <button className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>
            <LayoutDashboard size={17} /> Tổng quan
          </button>
          <button className={`nav-item ${tab === 'customers' ? 'active' : ''}`} onClick={() => setTab('customers')}>
            <Users size={17} /> Khách hàng ({data.customers.length})
          </button>
          <button className={`nav-item ${tab === 'quotes' ? 'active' : ''}`} onClick={() => setTab('quotes')}>
            <FileText size={17} /> Báo giá A4 ({data.quotes.length})
          </button>
          <button className={`nav-item ${tab === 'deals' ? 'active' : ''}`} onClick={() => setTab('deals')}>
            <Briefcase size={17} /> Cơ hội bán hàng
          </button>
          <button className={`nav-item ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
            <Package size={17} /> Sản phẩm &amp; Giá (POS)
          </button>
          <button className={`nav-item ${tab === 'activities' ? 'active' : ''}`} onClick={() => setTab('activities')}>
            <CalendarClock size={17} /> Chăm sóc ({pendingTasks.length})
          </button>
          <button className={`nav-item ${tab === 'sync' ? 'active' : ''}`} onClick={() => setTab('sync')}>
            <Cloud size={17} /> Sync Kaola Drive
          </button>
        </nav>

        <div className="sidebar-footer">
          <div><strong>DB dùng chung POS:</strong></div>
          <div style={{ wordBreak: 'break-all' }}>{data.db_path || '~/.local/share/kaola-business/kaola_business.db'}</div>
        </div>
      </aside>

      <main className="main-area no-print">
        <header className="topbar">
          <div className="page-heading">
            {tab === 'dashboard' && 'Tổng quan kinh doanh'}
            {tab === 'customers' && 'Danh bạ Khách hàng & Đối tác'}
            {tab === 'quotes' && 'Quản lý Báo giá (In A4 / PDF)'}
            {tab === 'deals' && 'Bảng Kanban Cơ hội bán hàng'}
            {tab === 'products' && 'Danh mục Sản phẩm & Bảng giá (Liên thông Kaola POS)'}
            {tab === 'activities' && 'Nhật ký Chăm sóc & Nhắc lịch'}
            {tab === 'sync' && 'Đồng bộ nhóm qua Kaola Drive & Cấu hình'}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={handleDriveSync} disabled={syncing}>
              <RefreshCw size={14} /> {syncing ? 'Đang đồng bộ...' : 'Sync Kaola Drive'}
            </button>
            <button className="btn btn-primary" onClick={openNewQuote}>
              <Plus size={14} /> Tạo Báo giá
            </button>
          </div>
        </header>

        <div className="content-scroll">
          {tab === 'dashboard' && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Tổng khách hàng</div>
                  <div className="kpi-value">{data.customers.length}</div>
                  <div className="kpi-sub">Liên thông danh bạ Kaola POS</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Giá trị đang đàm phán</div>
                  <div className="kpi-value">{formatVnd(pipelineVal)} đ</div>
                  <div className="kpi-sub">{data.deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost').length} cơ hội đang mở</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Doanh số đã chốt (Won)</div>
                  <div className="kpi-value" style={{ color: '#15803d' }}>{formatVnd(wonVal)} đ</div>
                  <div className="kpi-sub">{data.quotes.length} báo giá đã lập</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Việc cần chăm sóc</div>
                  <div className="kpi-value" style={{ color: pendingTasks.length > 0 ? '#b45309' : '#15803d' }}>
                    {pendingTasks.length}
                  </div>
                  <div className="kpi-sub">Nhắc gọi điện / Zalo / Gặp mặt</div>
                </div>
              </div>

              <div className="card">
                <div className="card-title">
                  <span>Việc cần chăm sóc sắp tới</span>
                  <button className="btn btn-sm btn-primary" onClick={() => setActivityModal({ type: 'call', due_date: new Date().toISOString().slice(0, 10) })}>
                    <Plus size={13} /> Thêm lịch hẹn
                  </button>
                </div>
                {pendingTasks.length === 0 ? (
                  <div style={{ color: '#64748b', fontSize: 13 }}>Tuyệt vời! Hiện không có lịch chăm sóc nào bị quá hạn.</div>
                ) : (
                  <table className="table">
                    <thead>
                      <tr><th>Hạn</th><th>Khách hàng</th><th>Nội dung</th><th>Kênh</th><th>Thao tác</th></tr>
                    </thead>
                    <tbody>
                      {pendingTasks.slice(0, 8).map((a) => (
                        <tr key={a.id}>
                          <td><strong>{a.due_date}</strong></td>
                          <td>{customerMap[a.customer_id]?.full_name || '—'}</td>
                          <td>{a.title}</td>
                          <td><span className="pill pill-blue">{a.type}</span></td>
                          <td>
                            <button className="btn btn-sm btn-green" onClick={() => toggleActivityDone(a)}>
                              <CheckCircle2 size={12} /> Xong
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {tab === 'customers' && (
            <div className="card">
              <div className="toolbar-row" style={{ marginBottom: 14 }}>
                <div style={{ position: 'relative', width: 320 }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 32 }}
                    placeholder="Tìm tên, SĐT, MST, mã KH..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn" onClick={() => exportCustomersCsv(filteredCustomers)}>
                    <FileSpreadsheet size={14} /> Xuất Excel (.csv)
                  </button>
                  <button className="btn btn-primary" onClick={() => setCustomerModal({ type: 'business', segment: 'Tiềm năng' })}>
                    <Plus size={14} /> Thêm khách hàng
                  </button>
                </div>
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th>Mã KH</th><th>Khách hàng / Công ty</th><th>MST</th><th>SĐT / Zalo</th><th>Phân khúc</th><th>Mua tại POS</th><th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>Chưa có khách hàng nào. Bấm "Thêm khách hàng" để bắt đầu!</td></tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const pos = data.pos_summary?.[c.id];
                      return (
                        <tr key={c.id}>
                          <td><strong>{c.code}</strong></td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{c.full_name}</div>
                            {c.company_name && <div style={{ fontSize: 12, color: '#64748b' }}>{c.company_name}</div>}
                          </td>
                          <td>{c.tax_code || '—'}</td>
                          <td>{c.phone || '—'}</td>
                          <td><span className="pill pill-blue">{c.segment || c.type}</span></td>
                          <td>
                            {pos ? (
                              <span className="pill pill-green">{pos.order_count} đơn · {formatVnd(pos.total_spent)} đ</span>
                            ) : (
                              <span style={{ color: '#94a3b8', fontSize: 12 }}>0 đơn</span>
                            )}
                          </td>
                          <td style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-sm" onClick={() => setCustomerModal(c)}>Sửa</button>
                            <button className="btn btn-sm btn-danger" onClick={() => deleteCustomer(c.id)}><Trash2 size={12} /></button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'quotes' && (
            <div className="card">
              <div className="toolbar-row" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Lập báo giá chuẩn doanh nghiệp VN, tự tính VAT &amp; đọc số tiền bằng chữ, in khổ A4 và chuyển 1 chạm sang Cơ hội bán hàng.
                </div>
                <button className="btn btn-primary" onClick={openNewQuote}>
                  <Plus size={14} /> Tạo Báo giá mới
                </button>
              </div>
              <table className="table">
                <thead>
                  <tr><th>Số BG</th><th>Tiêu đề</th><th>Khách hàng</th><th>Ngày lập</th><th>Tổng tiền (có VAT)</th><th>Trạng thái</th><th>Thao tác</th></tr>
                </thead>
                <tbody>
                  {data.quotes.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>Chưa có báo giá nào. Bấm "Tạo Báo giá mới" để lập báo giá đầu tiên!</td></tr>
                  ) : (
                    data.quotes.map((q) => {
                      const st = QUOTE_STATUS_LABEL[q.status] || QUOTE_STATUS_LABEL.draft;
                      return (
                        <tr key={q.id}>
                          <td><strong>{q.quote_number}</strong></td>
                          <td>{q.title}</td>
                          <td>{customerMap[q.customer_id]?.company_name || customerMap[q.customer_id]?.full_name || '—'}</td>
                          <td>{q.issue_date}</td>
                          <td><strong style={{ color: '#15803d' }}>{formatVnd(q.grand_total)} đ</strong></td>
                          <td><span className={`pill ${st.cls}`}>{st.text}</span></td>
                          <td style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-sm btn-primary" onClick={() => setPrintQuote(q)}><Printer size={12} /> Xem/In A4</button>
                            <button className="btn btn-sm" onClick={() => setQuoteModal(q)}>Sửa</button>
                            <button className="btn btn-sm btn-green" onClick={() => convertQuoteToDeal(q)}>→ Cơ hội</button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'deals' && (
            <>
              <div className="toolbar-row">
                <div style={{ fontSize: 13, color: '#64748b' }}>Theo dõi tiến trình đàm phán &amp; chốt đơn theo 5 giai đoạn.</div>
                <button className="btn btn-primary" onClick={() => setDealModal({ stage: 'new', probability: 30 })}>
                  <Plus size={14} /> Thêm Cơ hội
                </button>
              </div>
              <div className="kanban-grid">
                {STAGES.map((st) => {
                  const colDeals = data.deals.filter((d) => d.stage === st.id);
                  const colSum = colDeals.reduce((s, d) => s + d.value_vnd, 0);
                  return (
                    <div key={st.id} className="kanban-col">
                      <div className="kanban-head">
                        <span>{st.label} ({colDeals.length})</span>
                        <span>{formatVnd(colSum)} đ</span>
                      </div>
                      {colDeals.map((d) => (
                        <div key={d.id} className="deal-card">
                          <div className="deal-title">{d.title}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {customerMap[d.customer_id]?.company_name || customerMap[d.customer_id]?.full_name || 'Chưa gắn KH'}
                          </div>
                          <div className="deal-val">{formatVnd(d.value_vnd)} đ</div>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                            <select
                              className="select"
                              style={{ padding: '4px 6px', fontSize: 11.5 }}
                              value={d.stage}
                              onChange={(e) => moveDealStage(d, e.target.value as DealStage)}
                            >
                              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'products' && (
            <div className="card">
              <div className="toolbar-row" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Danh mục hàng hóa &amp; dịch vụ dùng chung trực tiếp giữa <strong>Kaola CRM (Báo giá)</strong> và <strong>Kaola POS (Bán hàng)</strong>.
                </div>
                <button className="btn btn-primary" onClick={() => setProductModal({ unit: 'Cái', vat_rate: 8, stock: 10 })}>
                  <Plus size={14} /> Thêm sản phẩm
                </button>
              </div>
              <table className="table">
                <thead>
                  <tr><th>Mã SKU</th><th>Tên hàng hóa / dịch vụ</th><th>ĐVT</th><th>Đơn giá</th><th>VAT</th><th>Tồn kho</th><th>Thao tác</th></tr>
                </thead>
                <tbody>
                  {data.products.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>Chưa có sản phẩm nào.</td></tr>
                  ) : (
                    data.products.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.sku}</strong></td>
                        <td>{p.name}</td>
                        <td>{p.unit}</td>
                        <td><strong>{formatVnd(p.price)} đ</strong></td>
                        <td>{p.vat_rate}%</td>
                        <td>{p.stock}</td>
                        <td><button className="btn btn-sm" onClick={() => setProductModal(p)}>Sửa</button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'activities' && (
            <div className="card">
              <div className="toolbar-row" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 13, color: '#64748b' }}>Lịch sử cuộc gọi, nhắn Zalo, gửi email &amp; lịch nhắc chăm sóc.</div>
                <button className="btn btn-primary" onClick={() => setActivityModal({ type: 'call', due_date: new Date().toISOString().slice(0, 10) })}>
                  <Plus size={14} /> Ghi nhật ký / Hẹn lịch
                </button>
              </div>
              <table className="table">
                <thead>
                  <tr><th>Ngày hẹn</th><th>Khách hàng</th><th>Kênh</th><th>Nội dung</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {data.activities.map((a) => (
                    <tr key={a.id}>
                      <td>{a.due_date}</td>
                      <td>{customerMap[a.customer_id]?.full_name || '—'}</td>
                      <td><span className="pill pill-blue">{a.type}</span></td>
                      <td><strong>{a.title}</strong>{a.content && <div style={{ fontSize: 12, color: '#64748b' }}>{a.content}</div>}</td>
                      <td>
                        <button className={`btn btn-sm ${a.is_done ? 'btn-green' : ''}`} onClick={() => toggleActivityDone(a)}>
                          {a.is_done ? 'Đã xong' : 'Đánh dấu xong'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'sync' && (
            <>
              <div className="card">
                <div className="card-title">
                  <span><Cloud size={16} style={{ verticalAlign: -3, marginRight: 6 }} /> Đồng bộ nhóm an toàn qua Kaola Drive (Zero-Conflict)</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn" onClick={handleBackupDb}><HardDrive size={14} /> Sao lưu file .db</button>
                    <button className="btn btn-primary" onClick={handleDriveSync} disabled={syncing}>
                      <RefreshCw size={14} /> {syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6, marginBottom: 12 }}>
                  Không dùng server trung gian bên ngoài: mỗi máy ghi thay đổi vào 1 tệp nhật ký riêng (<code>device_{data.device_id || 'local'}.jsonl</code>) bên trong thư mục chia sẻ <strong>Kaola Drive</strong>, rồi tự gộp thay đổi của đồng nghiệp theo thời gian mới nhất — đảm bảo bảo mật 100% và không bao giờ lỗi xung đột file.
                </p>
                <div className="field">
                  <label>Thư mục đồng bộ Kaola Drive (Cá nhân hoặc Thư mục chia sẻ nhóm)</label>
                  <input
                    className="input"
                    value={data.company.drive_sync_dir}
                    onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, drive_sync_dir: e.target.value } }))}
                  />
                </div>
                {data.company.last_sync_at && (
                  <div style={{ fontSize: 12, color: '#15803d', marginTop: 8 }}>
                    Lần đồng bộ gần nhất: <strong>{data.company.last_sync_at}</strong>
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-title">
                  <span><Building2 size={16} style={{ verticalAlign: -3, marginRight: 6 }} /> Thông tin Công ty (hiển thị trên mẫu Báo giá A4)</span>
                  <button className="btn btn-primary" onClick={() => saveCompanySettings(data.company)}>
                    <Download size={14} /> Lưu cấu hình
                  </button>
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>Tên công ty / Hộ kinh doanh</label>
                    <input className="input" value={data.company.company_name} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, company_name: e.target.value } }))} />
                  </div>
                  <div className="field">
                    <label>Mã số thuế</label>
                    <input className="input" value={data.company.tax_code} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, tax_code: e.target.value } }))} />
                  </div>
                  <div className="field">
                    <label>Điện thoại</label>
                    <input className="input" value={data.company.phone} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, phone: e.target.value } }))} />
                  </div>
                  <div className="field">
                    <label>Email</label>
                    <input className="input" value={data.company.email} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, email: e.target.value } }))} />
                  </div>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label>Địa chỉ</label>
                    <input className="input" value={data.company.address} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, address: e.target.value } }))} />
                  </div>
                  <div className="field">
                    <label>Tài khoản ngân hàng</label>
                    <input className="input" value={data.company.bank_info} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, bank_info: e.target.value } }))} />
                  </div>
                  <div className="field">
                    <label>Người lập báo giá mặc định</label>
                    <input className="input" value={data.company.rep_name} onChange={(e) => setData((p) => ({ ...p, company: { ...p.company, rep_name: e.target.value } }))} />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modal Khách hàng */}
      {customerModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box">
            <div className="modal-head">
              <span>{customerModal.id ? 'Cập nhật Khách hàng' : 'Thêm Khách hàng mới'}</span>
              <button className="btn btn-sm" onClick={() => setCustomerModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field"><label>Họ tên người liên hệ *</label><input className="input" value={customerModal.full_name || ''} onChange={(e) => setCustomerModal({ ...customerModal, full_name: e.target.value })} /></div>
                <div className="field"><label>Tên Công ty / Đơn vị</label><input className="input" value={customerModal.company_name || ''} onChange={(e) => setCustomerModal({ ...customerModal, company_name: e.target.value })} /></div>
                <div className="field"><label>Mã số thuế (MST)</label><input className="input" value={customerModal.tax_code || ''} onChange={(e) => setCustomerModal({ ...customerModal, tax_code: e.target.value })} /></div>
                <div className="field"><label>Điện thoại / Zalo</label><input className="input" value={customerModal.phone || ''} onChange={(e) => setCustomerModal({ ...customerModal, phone: e.target.value })} /></div>
                <div className="field"><label>Email</label><input className="input" value={customerModal.email || ''} onChange={(e) => setCustomerModal({ ...customerModal, email: e.target.value })} /></div>
                <div className="field">
                  <label>Loại khách hàng</label>
                  <select className="select" value={customerModal.type || 'business'} onChange={(e) => setCustomerModal({ ...customerModal, type: e.target.value as CustomerType })}>
                    <option value="individual">Cá nhân</option>
                    <option value="business">Doanh nghiệp (B2B)</option>
                    <option value="b2g">Cơ quan Nhà nước (B2G)</option>
                  </select>
                </div>
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Địa chỉ</label><input className="input" value={customerModal.address || ''} onChange={(e) => setCustomerModal({ ...customerModal, address: e.target.value })} /></div>
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Ghi chú</label><textarea className="textarea" rows={2} value={customerModal.note || ''} onChange={(e) => setCustomerModal({ ...customerModal, note: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setCustomerModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveCustomer}>Lưu Khách hàng</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Sản phẩm */}
      {productModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box" style={{ maxWidth: 540 }}>
            <div className="modal-head">
              <span>{productModal.id ? 'Sửa Sản phẩm' : 'Thêm Sản phẩm (dùng chung CRM & POS)'}</span>
              <button className="btn btn-sm" onClick={() => setProductModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field"><label>Mã SKU</label><input className="input" value={productModal.sku || ''} onChange={(e) => setProductModal({ ...productModal, sku: e.target.value })} /></div>
                <div className="field"><label>Đơn vị tính</label><input className="input" value={productModal.unit || 'Cái'} onChange={(e) => setProductModal({ ...productModal, unit: e.target.value })} /></div>
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Tên sản phẩm / dịch vụ *</label><input className="input" value={productModal.name || ''} onChange={(e) => setProductModal({ ...productModal, name: e.target.value })} /></div>
                <div className="field"><label>Đơn giá (VNĐ)</label><input className="input" type="number" value={productModal.price ?? 0} onChange={(e) => setProductModal({ ...productModal, price: Number(e.target.value) })} /></div>
                <div className="field">
                  <label>Thuế VAT (%)</label>
                  <select className="select" value={productModal.vat_rate ?? 8} onChange={(e) => setProductModal({ ...productModal, vat_rate: Number(e.target.value) })}>
                    <option value={0}>0% (KCT)</option><option value={5}>5%</option><option value={8}>8%</option><option value={10}>10%</option>
                  </select>
                </div>
                <div className="field"><label>Tồn kho ban đầu</label><input className="input" type="number" value={productModal.stock ?? 0} onChange={(e) => setProductModal({ ...productModal, stock: Number(e.target.value) })} /></div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setProductModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveProduct}>Lưu Sản phẩm</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cơ hội */}
      {dealModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box" style={{ maxWidth: 540 }}>
            <div className="modal-head">
              <span>Thêm Cơ hội bán hàng</span>
              <button className="btn btn-sm" onClick={() => setDealModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Tên cơ hội *</label><input className="input" value={dealModal.title || ''} onChange={(e) => setDealModal({ ...dealModal, title: e.target.value })} /></div>
                <div className="field">
                  <label>Khách hàng</label>
                  <select className="select" value={dealModal.customer_id || ''} onChange={(e) => setDealModal({ ...dealModal, customer_id: e.target.value })}>
                    <option value="">— Chọn khách hàng —</option>
                    {data.customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} {c.company_name ? `(${c.company_name})` : ''}</option>)}
                  </select>
                </div>
                <div className="field"><label>Giá trị dự kiến (VNĐ)</label><input className="input" type="number" value={dealModal.value_vnd ?? 0} onChange={(e) => setDealModal({ ...dealModal, value_vnd: Number(e.target.value) })} /></div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setDealModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveDeal}>Lưu Cơ hội</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tạo / Sửa Báo giá */}
      {quoteModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box" style={{ maxWidth: 880 }}>
            <div className="modal-head">
              <span>Lập Báo giá — {quoteModal.quote_number}</span>
              <button className="btn btn-sm" onClick={() => setQuoteModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field"><label>Tiêu đề báo giá *</label><input className="input" value={quoteModal.title || ''} onChange={(e) => setQuoteModal({ ...quoteModal, title: e.target.value })} /></div>
                <div className="field">
                  <label>Khách hàng</label>
                  <select className="select" value={quoteModal.customer_id || ''} onChange={(e) => setQuoteModal({ ...quoteModal, customer_id: e.target.value })}>
                    <option value="">— Chọn khách hàng —</option>
                    {data.customers.map((c) => <option key={c.id} value={c.id}>{c.company_name || c.full_name}</option>)}
                  </select>
                </div>
                <div className="field"><label>Ngày lập</label><input className="input" type="date" value={quoteModal.issue_date || ''} onChange={(e) => setQuoteModal({ ...quoteModal, issue_date: e.target.value })} /></div>
                <div className="field">
                  <label>Trạng thái</label>
                  <select className="select" value={quoteModal.status || 'draft'} onChange={(e) => setQuoteModal({ ...quoteModal, status: e.target.value as QuoteStatus })}>
                    <option value="draft">Bản nháp</option><option value="sent">Đã gửi khách</option><option value="approved">Khách đồng ý</option><option value="rejected">Từ chối</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <strong style={{ fontSize: 13 }}>Chi tiết hạng mục báo giá</strong>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    setQuoteModal({
                      ...quoteModal,
                      items: [...(quoteModal.items || []), { id: makeId(), name: '', unit: 'Cái', quantity: 1, unit_price: 0, discount_pct: 0, vat_rate: 8 }],
                    })
                  }
                >
                  <Plus size={12} /> Thêm dòng
                </button>
              </div>

              {(quoteModal.items || []).map((item, idx) => (
                <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '2.2fr 0.7fr 0.7fr 1.1fr 0.7fr 0.7fr 32px', gap: 6, alignItems: 'center' }}>
                  <input
                    className="input"
                    list="crm-products-datalist"
                    placeholder="Tên hàng hóa / chọn từ POS..."
                    value={item.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      const found = data.products.find((p) => p.name === val);
                      const next = [...(quoteModal.items || [])];
                      next[idx] = found
                        ? { ...item, product_id: found.id, name: found.name, unit: found.unit, unit_price: found.price, vat_rate: found.vat_rate }
                        : { ...item, name: val };
                      setQuoteModal({ ...quoteModal, items: next });
                    }}
                  />
                  <input className="input" placeholder="ĐVT" value={item.unit} onChange={(e) => { const next = [...(quoteModal.items || [])]; next[idx] = { ...item, unit: e.target.value }; setQuoteModal({ ...quoteModal, items: next }); }} />
                  <input className="input" type="number" placeholder="SL" value={item.quantity} onChange={(e) => { const next = [...(quoteModal.items || [])]; next[idx] = { ...item, quantity: Number(e.target.value) }; setQuoteModal({ ...quoteModal, items: next }); }} />
                  <input className="input" type="number" placeholder="Đơn giá" value={item.unit_price} onChange={(e) => { const next = [...(quoteModal.items || [])]; next[idx] = { ...item, unit_price: Number(e.target.value) }; setQuoteModal({ ...quoteModal, items: next }); }} />
                  <input className="input" type="number" placeholder="CK%" value={item.discount_pct} onChange={(e) => { const next = [...(quoteModal.items || [])]; next[idx] = { ...item, discount_pct: Number(e.target.value) }; setQuoteModal({ ...quoteModal, items: next }); }} />
                  <input className="input" type="number" placeholder="VAT%" value={item.vat_rate} onChange={(e) => { const next = [...(quoteModal.items || [])]; next[idx] = { ...item, vat_rate: Number(e.target.value) }; setQuoteModal({ ...quoteModal, items: next }); }} />
                  <button className="btn btn-sm btn-danger" onClick={() => setQuoteModal({ ...quoteModal, items: (quoteModal.items || []).filter((_, i) => i !== idx) })}><Trash2 size={12} /></button>
                </div>
              ))}
              <datalist id="crm-products-datalist">
                {data.products.map((p) => <option key={p.id} value={p.name} />)}
              </datalist>

              {(() => {
                const t = calcQuoteTotals(quoteModal.items || []);
                return (
                  <div style={{ textAlign: 'right', fontSize: 13, background: '#f8fafc', padding: 10, borderRadius: 8 }}>
                    <div>Tạm tính: <strong>{formatVnd(t.subtotal)} đ</strong> · Thuế VAT: <strong>{formatVnd(t.vat_total)} đ</strong></div>
                    <div style={{ fontSize: 15, color: '#20498B', fontWeight: 800, marginTop: 4 }}>
                      Tổng cộng: {formatVnd(t.grand_total)} đ
                    </div>
                    <div style={{ fontSize: 12, fontStyle: 'italic', color: '#64748b' }}>Bằng chữ: {vndToWords(t.grand_total)}</div>
                  </div>
                );
              })()}
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setQuoteModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveQuote}>Lưu Báo giá</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xem & In Báo giá A4 */}
      {printQuote && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 860 }}>
            <div className="modal-head">
              <span>Bản in Báo giá A4 — {printQuote.quote_number}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={13} /> In / Lưu PDF (A4)</button>
                <button className="btn btn-sm" onClick={() => setPrintQuote(null)}><X size={14} /></button>
              </div>
            </div>
            <div className="modal-body">
              <div className="quote-a4">
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #20498B', paddingBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 800, color: '#20498B', fontSize: 15 }}>{data.company.company_name}</div>
                    <div>MST: {data.company.tax_code} · ĐT: {data.company.phone}</div>
                    <div>ĐC: {data.company.address}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div>Số: <strong>{printQuote.quote_number}</strong></div>
                    <div>Ngày: {printQuote.issue_date}</div>
                    <div>Hiệu lực đến: {printQuote.valid_until}</div>
                  </div>
                </div>
                <h1>BẢNG BÁO GIÁ</h1>
                <div style={{ textAlign: 'center', fontStyle: 'italic', marginBottom: 14 }}>{printQuote.title}</div>

                <div style={{ marginBottom: 10 }}>
                  <div><strong>Kính gửi:</strong> {customerMap[printQuote.customer_id]?.company_name || customerMap[printQuote.customer_id]?.full_name || 'Quý Khách hàng'}</div>
                  {customerMap[printQuote.customer_id]?.tax_code && <div><strong>MST:</strong> {customerMap[printQuote.customer_id].tax_code}</div>}
                  {customerMap[printQuote.customer_id]?.address && <div><strong>Địa chỉ:</strong> {customerMap[printQuote.customer_id].address}</div>}
                </div>

                <table>
                  <thead>
                    <tr><th>STT</th><th>Tên hàng hóa / dịch vụ</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th>CK%</th><th>VAT%</th><th>Thành tiền</th></tr>
                  </thead>
                  <tbody>
                    {printQuote.items.map((it, idx) => {
                      const line = it.quantity * it.unit_price * (1 - (it.discount_pct || 0) / 100);
                      return (
                        <tr key={it.id}>
                          <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                          <td>{it.name}</td>
                          <td style={{ textAlign: 'center' }}>{it.unit}</td>
                          <td style={{ textAlign: 'right' }}>{it.quantity}</td>
                          <td style={{ textAlign: 'right' }}>{formatVnd(it.unit_price)}</td>
                          <td style={{ textAlign: 'center' }}>{it.discount_pct || 0}%</td>
                          <td style={{ textAlign: 'center' }}>{it.vat_rate || 0}%</td>
                          <td style={{ textAlign: 'right' }}><strong>{formatVnd(line)}</strong></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div style={{ marginTop: 12, textAlign: 'right' }}>
                  <div>Cộng tiền hàng: <strong>{formatVnd(printQuote.subtotal)} VNĐ</strong></div>
                  <div>Tiền thuế GTGT: <strong>{formatVnd(printQuote.vat_total)} VNĐ</strong></div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#b91c1c', marginTop: 4 }}>
                    Tổng cộng thanh toán: {formatVnd(printQuote.grand_total)} VNĐ
                  </div>
                  <div style={{ fontStyle: 'italic', marginTop: 4 }}>Bằng chữ: <strong>{vndToWords(printQuote.grand_total)}</strong></div>
                </div>

                {printQuote.note && <div style={{ marginTop: 12 }}><strong>Ghi chú:</strong> {printQuote.note}</div>}
                <div style={{ marginTop: 10 }}><strong>Thông tin chuyển khoản:</strong> {data.company.bank_info}</div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, padding: '0 30px', textAlign: 'center' }}>
                  <div><strong>ĐẠI DIỆN KHÁCH HÀNG</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>(Ký, ghi rõ họ tên)</div></div>
                  <div><strong>ĐẠI DIỆN BÊN BÁN</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{data.company.rep_name}</div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lịch hẹn / Chăm sóc */}
      {activityModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box" style={{ maxWidth: 520 }}>
            <div className="modal-head">
              <span>Ghi nhật ký chăm sóc / Đặt lịch nhắc</span>
              <button className="btn btn-sm" onClick={() => setActivityModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field">
                  <label>Khách hàng</label>
                  <select className="select" value={activityModal.customer_id || ''} onChange={(e) => setActivityModal({ ...activityModal, customer_id: e.target.value })}>
                    <option value="">— Chọn khách hàng —</option>
                    {data.customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Kênh liên hệ</label>
                  <select className="select" value={activityModal.type || 'call'} onChange={(e) => setActivityModal({ ...activityModal, type: e.target.value as ActivityType })}>
                    <option value="call">Gọi điện</option><option value="zalo">Nhắn Zalo</option><option value="meeting">Gặp mặt</option><option value="email">Gửi Email</option><option value="note">Ghi chú</option>
                  </select>
                </div>
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Tiêu đề công việc *</label><input className="input" value={activityModal.title || ''} onChange={(e) => setActivityModal({ ...activityModal, title: e.target.value })} /></div>
                <div className="field"><label>Ngày hẹn</label><input className="input" type="date" value={activityModal.due_date || ''} onChange={(e) => setActivityModal({ ...activityModal, due_date: e.target.value })} /></div>
                <div className="field" style={{ gridColumn: '1 / -1' }}><label>Chi tiết trao đổi</label><textarea className="textarea" rows={2} value={activityModal.content || ''} onChange={(e) => setActivityModal({ ...activityModal, content: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setActivityModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveActivity}>Lưu lịch hẹn</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast no-print">{toast}</div>}
    </div>
  );
}
