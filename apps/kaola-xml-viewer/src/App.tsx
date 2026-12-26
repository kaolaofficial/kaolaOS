import React, { useEffect, useRef, useState } from 'react';
import {
  Code2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  exportInvoicesToCsv,
  formatMoney,
  formatViDate,
  ParsedInvoice,
  parseVietnameseInvoiceXml,
  SAMPLE_TT78_XML,
} from './xmlParser';

export default function App() {
  const [invoices, setInvoices] = useState<ParsedInvoice[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'formatted' | 'xml'>('formatted');
  const [search, setSearch] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tự động nạp file XML nếu người dùng mở bằng double-click trên KaolaOS
  useEffect(() => {
    fetch('/api/initial-file')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.content) {
          const parsed = parseVietnameseInvoiceXml(data.content, data.fileName || 'invoice.xml');
          setInvoices([parsed]);
          setActiveId(parsed.id);
        }
      })
      .catch(() => {});
  }, []);

  const loadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.xml'));
    if (files.length === 0) return;
    const loaded: ParsedInvoice[] = [];
    for (const f of files) {
      const text = await f.text();
      loaded.push(parseVietnameseInvoiceXml(text, f.name));
    }
    setInvoices((prev) => [...loaded, ...prev]);
    setActiveId(loaded[0].id);
  };

  const handleLoadSample = () => {
    const sample = parseVietnameseInvoiceXml(SAMPLE_TT78_XML, 'HoaDonMau-TT78-Kaola.xml');
    setInvoices((prev) => [sample, ...prev]);
    setActiveId(sample.id);
  };

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setInvoices((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
      return next;
    });
  };

  const filtered = invoices.filter((inv) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      inv.fileName.toLowerCase().includes(q) ||
      inv.general.number.toLowerCase().includes(q) ||
      inv.general.serial.toLowerCase().includes(q) ||
      inv.seller.name.toLowerCase().includes(q) ||
      inv.seller.taxCode.includes(q)
    );
  });

  const activeInvoice = invoices.find((i) => i.id === activeId) || filtered[0] || null;
  const sumBatch = filtered.reduce((acc, inv) => acc + inv.totals.grandTotal, 0);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge">
            <FileText size={18} />
          </div>
          <div>
            <div className="brand-title">Kaola XML Invoice Viewer</div>
            <div className="brand-sub">Chuẩn Thông tư 78 / Nghị định 123 · 100% Offline</div>
          </div>
        </div>

        <div className="toolbar-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xml,application/xml,text/xml"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files) loadFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            <FolderOpen size={15} /> Mở file XML
          </button>
          <button className="btn" onClick={handleLoadSample}>
            <Sparkles size={15} /> Hóa đơn mẫu TT78
          </button>
          <button
            className="btn"
            disabled={invoices.length === 0}
            onClick={() => exportInvoicesToCsv(filtered.length > 0 ? filtered : invoices)}
          >
            <FileSpreadsheet size={15} /> Xuất bảng kê Excel (.csv)
          </button>
          <button className="btn" disabled={!activeInvoice} onClick={() => window.print()}>
            <Printer size={15} /> In / Lưu PDF (A4)
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-head">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
              <span>Danh sách hóa đơn ({filtered.length})</span>
              {filtered.length > 0 && (
                <span style={{ color: '#15803d' }}>{formatMoney(sumBatch)} đ</span>
              )}
            </div>
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input
                type="text"
                placeholder="Tìm số HĐ, MST, tên công ty..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="invoice-list">
            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, fontSize: 12, color: '#64748b' }}>
                Chưa có tệp XML nào. Bấm <strong>Mở file XML</strong> hoặc kéo thả tệp hóa đơn vào màn hình bên phải.
              </div>
            ) : (
              filtered.map((inv) => (
                <div
                  key={inv.id}
                  className={`invoice-item ${activeInvoice?.id === inv.id ? 'active' : ''}`}
                  onClick={() => setActiveId(inv.id)}
                >
                  <div className="item-top">
                    <span>
                      {inv.general.serial ? `${inv.general.serial} · ` : ''}
                      Số {inv.general.number || '—'}
                    </span>
                    <button
                      title="Đóng hóa đơn này"
                      onClick={(e) => handleRemove(inv.id, e)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="item-seller">{inv.seller.name || inv.fileName}</div>
                  <div className="item-bottom">
                    <span>{inv.general.issueDate || inv.fileName}</span>
                    <span className="item-amount">
                      {formatMoney(inv.totals.grandTotal, inv.general.currency)} {inv.general.currency}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        <main
          className={`main-pane ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files) loadFiles(e.dataTransfer.files);
          }}
        >
          {!activeInvoice ? (
            <div className="empty-state">
              <Upload size={40} color="#20498B" />
              <h2>Kéo thả tệp Hóa đơn điện tử (.xml) vào đây</h2>
              <p>
                Hỗ trợ đọc hàng loạt tệp XML chuẩn Thông tư 78 / Nghị định 123 (VNPT, MISA, Viettel, BKAV, FPT,
                EasyInvoice...), kiểm tra chữ ký số, in khổ A4 và xuất bảng kê Excel 100% offline.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                  <FolderOpen size={15} /> Chọn tệp XML từ máy
                </button>
                <button className="btn" onClick={handleLoadSample}>
                  <Sparkles size={15} /> Xem hóa đơn mẫu
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="view-tabs no-print">
                <button
                  className={`view-tab ${viewMode === 'formatted' ? 'active' : ''}`}
                  onClick={() => setViewMode('formatted')}
                >
                  <FileText size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Bản thể hiện Hóa đơn (A4)
                </button>
                <button
                  className={`view-tab ${viewMode === 'xml' ? 'active' : ''}`}
                  onClick={() => setViewMode('xml')}
                >
                  <Code2 size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Mã nguồn XML gốc
                </button>
              </div>

              {viewMode === 'xml' ? (
                <pre className="raw-xml-box">{activeInvoice.rawXml}</pre>
              ) : activeInvoice.parseError ? (
                <div className="invoice-sheet" style={{ color: '#b91c1c' }}>
                  <strong>Không thể hiển thị hóa đơn:</strong> {activeInvoice.parseError}
                </div>
              ) : (
                <article className="invoice-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title">
                      <h1>{activeInvoice.general.invoiceName.toUpperCase()}</h1>
                      <div className="date-line">{formatViDate(activeInvoice.general.issueDate)}</div>
                      {activeInvoice.general.taxAuthorityCode && (
                        <div className="cqt-code">Mã CQT: {activeInvoice.general.taxAuthorityCode}</div>
                      )}
                    </div>
                    <div className="meta-box">
                      <div>
                        Mẫu số: <strong>{activeInvoice.general.formSymbol}</strong>
                      </div>
                      <div>
                        Ký hiệu: <strong>{activeInvoice.general.serial || '—'}</strong>
                      </div>
                      <div>
                        Số: <strong style={{ color: '#b91c1c', fontSize: 15 }}>{activeInvoice.general.number || '—'}</strong>
                      </div>
                      <div>
                        Tiền tệ: <strong>{activeInvoice.general.currency}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="party-box">
                    <div>
                      Đơn vị bán hàng: <strong style={{ color: '#20498B' }}>{activeInvoice.seller.name || '—'}</strong>
                    </div>
                    <div>
                      Mã số thuế: <strong>{activeInvoice.seller.taxCode || '—'}</strong>
                      {activeInvoice.seller.phone && <> &nbsp;·&nbsp; Điện thoại: {activeInvoice.seller.phone}</>}
                    </div>
                    <div>Địa chỉ: {activeInvoice.seller.address || '—'}</div>
                    {activeInvoice.seller.bankAccount && (
                      <div>
                        Số tài khoản: <strong>{activeInvoice.seller.bankAccount}</strong>
                        {activeInvoice.seller.bankName && ` — ${activeInvoice.seller.bankName}`}
                      </div>
                    )}
                  </div>

                  <div className="party-box">
                    {activeInvoice.buyer.buyerFullName && (
                      <div>
                        Họ tên người mua hàng: <strong>{activeInvoice.buyer.buyerFullName}</strong>
                      </div>
                    )}
                    <div>
                      Tên đơn vị: <strong>{activeInvoice.buyer.name || '—'}</strong>
                    </div>
                    <div>
                      Mã số thuế: <strong>{activeInvoice.buyer.taxCode || '—'}</strong>
                      &nbsp;·&nbsp; Hình thức thanh toán: <strong>{activeInvoice.general.paymentMethod}</strong>
                    </div>
                    <div>Địa chỉ: {activeInvoice.buyer.address || '—'}</div>
                  </div>

                  <table className="items-table">
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>STT</th>
                        <th>Tên hàng hóa, dịch vụ</th>
                        <th style={{ width: 64 }}>ĐVT</th>
                        <th style={{ width: 72 }}>Số lượng</th>
                        <th style={{ width: 105 }}>Đơn giá</th>
                        <th style={{ width: 64 }}>Thuế</th>
                        <th style={{ width: 120 }}>Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeInvoice.items.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="center" style={{ color: '#64748b' }}>
                            Không có dòng hàng hóa trong tệp XML này.
                          </td>
                        </tr>
                      ) : (
                        activeInvoice.items.map((it, i) => (
                          <tr key={i}>
                            <td className="center">{it.index}</td>
                            <td>
                              {it.name}
                              {it.code && <div style={{ fontSize: 11, color: '#64748b' }}>Mã: {it.code}</div>}
                            </td>
                            <td className="center">{it.unit}</td>
                            <td className="num">{formatMoney(it.quantity, activeInvoice.general.currency)}</td>
                            <td className="num">{formatMoney(it.unitPrice, activeInvoice.general.currency)}</td>
                            <td className="center">{it.vatRate || '—'}</td>
                            <td className="num">
                              <strong>{formatMoney(it.amount, activeInvoice.general.currency)}</strong>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  <div className="totals-grid">
                    <div className="total-row">
                      <span>Cộng tiền hàng (trước thuế):</span>
                      <strong>
                        {formatMoney(activeInvoice.totals.preTaxTotal, activeInvoice.general.currency)}{' '}
                        {activeInvoice.general.currency}
                      </strong>
                    </div>
                    <div className="total-row">
                      <span>Tiền thuế GTGT:</span>
                      <strong>
                        {formatMoney(activeInvoice.totals.vatTotal, activeInvoice.general.currency)}{' '}
                        {activeInvoice.general.currency}
                      </strong>
                    </div>
                    <div className="total-row grand">
                      <span>Tổng cộng tiền thanh toán:</span>
                      <span>
                        {formatMoney(activeInvoice.totals.grandTotal, activeInvoice.general.currency)}{' '}
                        {activeInvoice.general.currency}
                      </span>
                    </div>
                  </div>

                  {activeInvoice.totals.amountInWords && (
                    <div className="words-line">
                      Số tiền viết bằng chữ: <strong>{activeInvoice.totals.amountInWords}</strong>
                    </div>
                  )}

                  <div className="sig-grid">
                    {activeInvoice.signatures.length === 0 ? (
                      <div className="sig-card" style={{ borderColor: '#fca5a5', background: '#fef2f2' }}>
                        <div className="sig-title" style={{ color: '#b91c1c' }}>
                          Chưa phát hiện chữ ký số XMLDSig trong tệp này
                        </div>
                        <div>Hóa đơn có thể là bản nháp hoặc chưa được ký điện tử.</div>
                      </div>
                    ) : (
                      activeInvoice.signatures.map((sig, idx) => (
                        <div key={idx} className="sig-card">
                          <div className="sig-title">
                            <ShieldCheck size={16} /> Chữ ký số hợp lệ — {sig.role}
                          </div>
                          <div>
                            <strong>Đơn vị ký / CA:</strong> {sig.subjectHint}
                          </div>
                          {sig.signingTime && (
                            <div>
                              <strong>Ngày ký:</strong> {sig.signingTime}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </article>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
