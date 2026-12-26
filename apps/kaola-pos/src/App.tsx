import React, { useEffect, useMemo, useState } from 'react';
import {
  Barcode,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Package,
  Plus,
  Printer,
  RefreshCw,
  ShoppingCart,
  Store,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

interface Customer {
  id: string;
  code: string;
  full_name: string;
  company_name: string;
  phone: string;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  vat_rate: number;
  stock: number;
  category: string;
}

interface CartItem {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  unit_price: number;
  vat_rate: number;
  quantity: number;
}

interface PosOrder {
  id: string;
  order_number: string;
  customer_id: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  vat_total: number;
  grand_total: number;
  payment_method: 'cash' | 'transfer' | 'card';
  created_at: string;
}

interface CompanyInfo {
  company_name: string;
  address: string;
  phone: string;
  bank_info: string;
}

interface PosSnapshot {
  customers: Customer[];
  products: Product[];
  orders: PosOrder[];
  company: CompanyInfo;
}

function fmt(n: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(n || 0));
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const PAY_LABEL: Record<string, string> = {
  cash: 'Tiền mặt',
  transfer: 'Chuyển khoản',
  card: 'Thẻ / POS',
};

const DEFAULT_SNAP: PosSnapshot = {
  customers: [],
  products: [],
  orders: [],
  company: {
    company_name: 'CỬA HÀNG KAOLA RETAIL',
    address: 'TP. Hồ Chí Minh, Việt Nam',
    phone: '028 3899 6868',
    bank_info: 'Techcombank — STK: 19036868888999',
  },
};

export default function App() {
  const [tab, setTab] = useState<'pos' | 'orders' | 'inventory'>('pos');
  const [data, setData] = useState<PosSnapshot>(DEFAULT_SNAP);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [payMethod, setPayMethod] = useState<'cash' | 'transfer' | 'card'>('cash');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [receiptOrder, setReceiptOrder] = useState<PosOrder | null>(null);
  const [prodModal, setProdModal] = useState<Partial<Product> | null>(null);
  const [quickCustModal, setQuickCustModal] = useState<{ full_name: string; phone: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  };

  const refreshAll = async () => {
    try {
      const res = await fetch('/api/pos/snapshot');
      if (res.ok) setData(await res.json());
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

  const addToCart = (p: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          product_id: p.id,
          sku: p.sku,
          name: p.name,
          unit: p.unit,
          unit_price: p.price,
          vat_rate: p.vat_rate,
          quantity: 1,
        },
      ];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product_id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const vatTotal = cart.reduce((s, i) => s + i.quantity * i.unit_price * ((i.vat_rate || 0) / 100), 0);
  const grandTotal = Math.max(0, Math.round(subtotal + vatTotal - (discount || 0)));
  const changeAmount = payMethod === 'cash' && cashReceived > grandTotal ? cashReceived - grandTotal : 0;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      notify('Giỏ hàng đang trống!');
      return;
    }
    const now = new Date();
    const order: PosOrder = {
      id: makeId(),
      order_number: `HD-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${String(data.orders.length + 1).padStart(3, '0')}`,
      customer_id: customerId,
      items: cart,
      subtotal: Math.round(subtotal),
      discount: Math.round(discount || 0),
      vat_total: Math.round(vatTotal),
      grand_total: grandTotal,
      payment_method: payMethod,
      created_at: now.toISOString(),
    };

    try {
      const res = await fetch('/api/pos/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      if (res.ok) await refreshAll();
    } catch {
      setData((p) => ({ ...p, orders: [order, ...p.orders] }));
    }

    setCart([]);
    setDiscount(0);
    setCashReceived(0);
    setReceiptOrder(order);
    notify(`Đã thanh toán ${order.order_number} (${fmt(order.grand_total)} đ) & tự cộng vào Kaola CRM!`);
  };

  // Phím tắt F9 thanh toán nhanh
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F9' && tab === 'pos' && cart.length > 0) {
        e.preventDefault();
        handleCheckout();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      const q = search.trim().toLowerCase();
      const exact = data.products.find((p) => p.sku.toLowerCase() === q) || filteredProducts[0];
      if (exact) {
        addToCart(exact);
        setSearch('');
      }
    }
  };

  const saveProduct = async () => {
    if (!prodModal?.name?.trim()) return;
    const rec: Product = {
      id: prodModal.id || makeId(),
      sku: prodModal.sku || `SP-${String(data.products.length + 1).padStart(4, '0')}`,
      name: prodModal.name.trim(),
      unit: prodModal.unit || 'Cái',
      price: Number(prodModal.price || 0),
      vat_rate: Number(prodModal.vat_rate ?? 8),
      stock: Number(prodModal.stock ?? 0),
      category: prodModal.category || 'Chung',
    };
    try {
      const res = await fetch('/api/pos/products/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rec),
      });
      if (res.ok) await refreshAll();
    } catch {
      setData((p) => ({ ...p, products: [rec, ...p.products.filter((x) => x.id !== rec.id)] }));
    }
    setProdModal(null);
    notify(`Đã lưu hàng hóa "${rec.name}" (đồng bộ trực tiếp với Kaola CRM).`);
  };

  const saveQuickCustomer = async () => {
    if (!quickCustModal?.full_name.trim()) return;
    const newId = makeId();
    const rec = {
      id: newId,
      code: `KH-${String(data.customers.length + 1).padStart(4, '0')}`,
      full_name: quickCustModal.full_name.trim(),
      phone: quickCustModal.phone.trim(),
    };
    try {
      const res = await fetch('/api/pos/customers/quick-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rec),
      });
      if (res.ok) await refreshAll();
    } catch {
      setData((p) => ({ ...p, customers: [{ ...rec, company_name: '' }, ...p.customers] }));
    }
    setCustomerId(newId);
    setQuickCustModal(null);
    notify(`Đã thêm nhanh khách "${rec.full_name}" vào danh bạ chung CRM + POS.`);
  };

  const handleSyncDrive = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/pos/sync/kaola-drive', { method: 'POST' });
      const r = await res.json();
      if (r.ok) {
        await refreshAll();
        notify(`Đã đồng bộ Kaola Drive (đẩy ${r.pushed}, gộp ${r.merged} thay đổi).`);
      } else {
        notify(r.error || 'Chưa cấu hình thư mục Kaola Drive.');
      }
    } catch {
      notify('Đồng bộ Kaola Drive chạy trực tiếp trên KaolaOS.');
    } finally {
      setSyncing(false);
    }
  };

  const exportOrdersCsv = () => {
    const headers = ['Số hóa đơn', 'Thời gian', 'Khách hàng', 'Phương thức', 'Tạm tính', 'Giảm giá', 'VAT', 'Tổng thu'];
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = data.orders.map((o) => [
      o.order_number,
      o.created_at.slice(0, 19).replace('T', ' '),
      customerMap[o.customer_id]?.full_name || 'Khách lẻ',
      PAY_LABEL[o.payment_method] || o.payment_method,
      o.subtotal,
      o.discount,
      o.vat_total,
      o.grand_total,
    ]);
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KaolaPOS-BaoCao-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredProducts = data.products.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayOrders = data.orders.filter((o) => o.created_at.startsWith(todayPrefix));
  const todayRevenue = todayOrders.reduce((s, o) => s + o.grand_total, 0);
  const todayCash = todayOrders.filter((o) => o.payment_method === 'cash').reduce((s, o) => s + o.grand_total, 0);
  const todayTransfer = todayOrders.filter((o) => o.payment_method === 'transfer').reduce((s, o) => s + o.grand_total, 0);

  return (
    <div className="pos-shell">
      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-badge"><Store size={18} /></div>
          <div>
            <div className="brand-title">Kaola POS</div>
            <div className="brand-sub">Bán hàng Offline · In K80 · Liên thông Kaola CRM</div>
          </div>
        </div>

        <div className="nav-tabs">
          <button className={`nav-tab ${tab === 'pos' ? 'active' : ''}`} onClick={() => setTab('pos')}>
            <ShoppingCart size={14} /> Quầy bán hàng
          </button>
          <button className={`nav-tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            <ClipboardList size={14} /> Đơn hàng &amp; Báo cáo ca ({data.orders.length})
          </button>
          <button className={`nav-tab ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>
            <Package size={14} /> Hàng hóa &amp; Tồn kho ({data.products.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={handleSyncDrive} disabled={syncing}>
            <RefreshCw size={14} /> {syncing ? 'Đang đồng bộ...' : 'Sync Kaola Drive'}
          </button>
        </div>
      </header>

      {tab === 'pos' && (
        <div className="pos-body no-print">
          <section className="catalog-pane">
            <div className="search-bar">
              <div style={{ position: 'relative', flex: 1 }}>
                <Barcode size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Quét mã vạch SKU hoặc tìm tên sản phẩm (bấm Enter để thêm nhanh)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
              <button className="btn btn-primary" onClick={() => setProdModal({ unit: 'Cái', vat_rate: 8, stock: 20 })}>
                <Plus size={14} /> Thêm SP
              </button>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                Chưa có hàng hóa nào. Bấm <strong>+ Thêm SP</strong> (hoặc thêm bên Kaola CRM — 2 app dùng chung danh mục!).
              </div>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((p) => (
                  <button key={p.id} className="product-card" onClick={() => addToCart(p)}>
                    <div className="prod-sku">{p.sku}</div>
                    <div className="prod-name">{p.name}</div>
                    <div className="prod-price">{fmt(p.price)} đ</div>
                    <div className="prod-stock">Tồn: {p.stock} {p.unit} · VAT {p.vat_rate}%</div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <aside className="cart-pane">
            <div className="cart-head">
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">Khách lẻ tại quầy</option>
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.full_name} {c.phone ? `(${c.phone})` : ''}</option>
                  ))}
                </select>
                <button className="btn" title="Thêm nhanh khách hàng" onClick={() => setQuickCustModal({ full_name: '', phone: '' })}>
                  <UserPlus size={15} />
                </button>
              </div>
            </div>

            <div className="cart-items">
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: 60, color: '#94a3b8', fontSize: 13 }}>
                  Chọn sản phẩm bên trái hoặc quét mã vạch để lên đơn.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product_id} className="cart-row">
                    <div className="cart-row-top">
                      <span>{item.name}</span>
                      <button className="btn btn-sm btn-danger" onClick={() => updateQty(item.product_id, -item.quantity)}>
                        <Trash2 size={11} />
                      </button>
                    </div>
                    <div className="cart-row-bot">
                      <div className="qty-ctrl">
                        <button className="qty-btn" onClick={() => updateQty(item.product_id, -1)}>-</button>
                        <strong>{item.quantity}</strong>
                        <button className="qty-btn" onClick={() => updateQty(item.product_id, 1)}>+</button>
                        <span style={{ color: '#64748b' }}>× {fmt(item.unit_price)}</span>
                      </div>
                      <strong style={{ color: '#20498B' }}>{fmt(item.quantity * item.unit_price)} đ</strong>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="cart-foot">
              <div className="sum-line"><span>Tạm tính:</span><strong>{fmt(subtotal)} đ</strong></div>
              <div className="sum-line"><span>Thuế VAT:</span><strong>{fmt(vatTotal)} đ</strong></div>
              <div className="sum-line" style={{ alignItems: 'center' }}>
                <span>Giảm giá (đ):</span>
                <input
                  className="input"
                  type="number"
                  style={{ width: 120, padding: '4px 8px', textAlign: 'right' }}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                />
              </div>
              <div className="sum-line grand"><span>KHÁCH CẦN TRẢ:</span><span>{fmt(grandTotal)} đ</span></div>

              <div className="pay-methods">
                {(['cash', 'transfer', 'card'] as const).map((m) => (
                  <button key={m} className={`pay-pill ${payMethod === m ? 'active' : ''}`} onClick={() => setPayMethod(m)}>
                    {PAY_LABEL[m]}
                  </button>
                ))}
              </div>

              {payMethod === 'cash' && (
                <div className="sum-line" style={{ alignItems: 'center' }}>
                  <span>Khách đưa:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      className="input"
                      type="number"
                      style={{ width: 120, padding: '4px 8px', textAlign: 'right' }}
                      placeholder={String(grandTotal)}
                      value={cashReceived || ''}
                      onChange={(e) => setCashReceived(Number(e.target.value))}
                    />
                    {changeAmount > 0 && <span style={{ fontSize: 12, color: '#15803d', fontWeight: 700 }}>Thối: {fmt(changeAmount)}</span>}
                  </div>
                </div>
              )}

              {payMethod === 'transfer' && (
                <div style={{ fontSize: 11.5, background: '#eaf1fb', color: '#20498B', padding: '6px 8px', borderRadius: 6 }}>
                  <strong>TK nhận chuyển khoản:</strong> {data.company.bank_info}
                </div>
              )}

              <button className="btn btn-green" style={{ padding: '11px', fontSize: 14 }} disabled={cart.length === 0} onClick={handleCheckout}>
                <CreditCard size={16} /> THANH TOÁN &amp; IN BILL K80 (F9)
              </button>
            </div>
          </aside>
        </div>
      )}

      {tab === 'orders' && (
        <div className="content-scroll no-print">
          <div className="kpi-grid">
            <div className="kpi-card"><div className="kpi-label">Đơn hàng hôm nay</div><div className="kpi-value">{todayOrders.length}</div></div>
            <div className="kpi-card"><div className="kpi-label">Doanh thu hôm nay</div><div className="kpi-value" style={{ color: '#15803d' }}>{fmt(todayRevenue)} đ</div></div>
            <div className="kpi-card"><div className="kpi-label">Thu Tiền mặt</div><div className="kpi-value">{fmt(todayCash)} đ</div></div>
            <div className="kpi-card"><div className="kpi-label">Thu Chuyển khoản</div><div className="kpi-value">{fmt(todayTransfer)} đ</div></div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>Lịch sử đơn hàng tại quầy</strong>
              <button className="btn" onClick={exportOrdersCsv} disabled={data.orders.length === 0}>
                <FileSpreadsheet size={14} /> Xuất báo cáo Excel (.csv)
              </button>
            </div>
            <table className="table">
              <thead>
                <tr><th>Số hóa đơn</th><th>Thời gian</th><th>Khách hàng</th><th>Thanh toán</th><th>Tổng tiền</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.order_number}</strong></td>
                    <td>{o.created_at.slice(0, 19).replace('T', ' ')}</td>
                    <td>{customerMap[o.customer_id]?.full_name || 'Khách lẻ'}</td>
                    <td>{PAY_LABEL[o.payment_method] || o.payment_method}</td>
                    <td><strong style={{ color: '#15803d' }}>{fmt(o.grand_total)} đ</strong></td>
                    <td><button className="btn btn-sm btn-primary" onClick={() => setReceiptOrder(o)}><Printer size={12} /> In lại K80</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="content-scroll no-print">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>Kho hàng &amp; Bảng giá (Dùng chung Kaola CRM &amp; Kaola POS)</strong>
              <button className="btn btn-primary" onClick={() => setProdModal({ unit: 'Cái', vat_rate: 8, stock: 20 })}>
                <Plus size={14} /> Thêm hàng hóa
              </button>
            </div>
            <table className="table">
              <thead>
                <tr><th>Mã SKU</th><th>Tên hàng hóa</th><th>ĐVT</th><th>Giá bán</th><th>VAT</th><th>Tồn kho</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.sku}</strong></td>
                    <td>{p.name}</td>
                    <td>{p.unit}</td>
                    <td><strong>{fmt(p.price)} đ</strong></td>
                    <td>{p.vat_rate}%</td>
                    <td><strong style={{ color: p.stock <= 5 ? '#b91c1c' : '#15803d' }}>{p.stock}</strong></td>
                    <td><button className="btn btn-sm" onClick={() => setProdModal(p)}>Sửa / Nhập kho</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal In Hóa đơn Nhiệt K80 */}
      {receiptOrder && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-head">
              <span>Hóa đơn bán lẻ K80 — {receiptOrder.order_number}</span>
              <button className="btn btn-sm" onClick={() => setReceiptOrder(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="receipt-k80">
                <div className="center">
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{data.company.company_name}</div>
                  <div>{data.company.address}</div>
                  <div>ĐT: {data.company.phone}</div>
                </div>
                <hr />
                <div className="center" style={{ fontWeight: 800, fontSize: 13 }}>HÓA ĐƠN BÁN LẺ</div>
                <div>Số: {receiptOrder.order_number}</div>
                <div>Ngày: {receiptOrder.created_at.slice(0, 19).replace('T', ' ')}</div>
                <div>Khách: {customerMap[receiptOrder.customer_id]?.full_name || 'Khách lẻ'}</div>
                <hr />
                <table>
                  <thead><tr><th style={{ textAlign: 'left' }}>Tên hàng</th><th className="right">SL</th><th className="right">Thành tiền</th></tr></thead>
                  <tbody>
                    {receiptOrder.items.map((it) => (
                      <tr key={it.product_id}>
                        <td>{it.name}</td>
                        <td className="right">{it.quantity}</td>
                        <td className="right">{fmt(it.quantity * it.unit_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <hr />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tạm tính:</span><span>{fmt(receiptOrder.subtotal)} đ</span></div>
                {receiptOrder.vat_total > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Thuế VAT:</span><span>{fmt(receiptOrder.vat_total)} đ</span></div>}
                {receiptOrder.discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Giảm giá:</span><span>-{fmt(receiptOrder.discount)} đ</span></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14, marginTop: 4 }}>
                  <span>TỔNG CỘNG:</span><span>{fmt(receiptOrder.grand_total)} đ</span>
                </div>
                <div>Hình thức: {PAY_LABEL[receiptOrder.payment_method] || receiptOrder.payment_method}</div>
                <hr />
                <div className="center">Cảm ơn Quý khách &amp; Hẹn gặp lại!</div>
                <div className="center" style={{ fontSize: 10 }}>Powered by KaolaOS · Kaola POS</div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setReceiptOrder(null)}>Đóng</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Printer size={14} /> In Bill K80</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm/Sửa Sản phẩm */}
      {prodModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box">
            <div className="modal-head">
              <span>{prodModal.id ? 'Sửa hàng hóa / Nhập kho' : 'Thêm hàng hóa mới'}</span>
              <button className="btn btn-sm" onClick={() => setProdModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" placeholder="Mã vạch / SKU" value={prodModal.sku || ''} onChange={(e) => setProdModal({ ...prodModal, sku: e.target.value })} />
              <input className="input" placeholder="Tên hàng hóa *" value={prodModal.name || ''} onChange={(e) => setProdModal({ ...prodModal, name: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input className="input" placeholder="Đơn vị (Cái, Hộp...)" value={prodModal.unit || 'Cái'} onChange={(e) => setProdModal({ ...prodModal, unit: e.target.value })} />
                <input className="input" type="number" placeholder="Giá bán (VNĐ)" value={prodModal.price ?? 0} onChange={(e) => setProdModal({ ...prodModal, price: Number(e.target.value) })} />
                <input className="input" type="number" placeholder="VAT (%)" value={prodModal.vat_rate ?? 8} onChange={(e) => setProdModal({ ...prodModal, vat_rate: Number(e.target.value) })} />
                <input className="input" type="number" placeholder="Tồn kho" value={prodModal.stock ?? 0} onChange={(e) => setProdModal({ ...prodModal, stock: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setProdModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveProduct}>Lưu hàng hóa</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm nhanh khách hàng */}
      {quickCustModal && (
        <div className="modal-backdrop no-print">
          <div className="modal-box">
            <div className="modal-head">
              <span>Thêm nhanh khách hàng (vào chung CRM)</span>
              <button className="btn btn-sm" onClick={() => setQuickCustModal(null)}><X size={14} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" placeholder="Họ tên khách hàng *" value={quickCustModal.full_name} onChange={(e) => setQuickCustModal({ ...quickCustModal, full_name: e.target.value })} />
              <input className="input" placeholder="Số điện thoại / Zalo" value={quickCustModal.phone} onChange={(e) => setQuickCustModal({ ...quickCustModal, phone: e.target.value })} />
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setQuickCustModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveQuickCustomer}>Lưu &amp; Chọn</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast no-print">{toast}</div>}
    </div>
  );
}
