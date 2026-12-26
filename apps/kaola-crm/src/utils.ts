import { Customer, QuoteItem } from './types';

export function formatVnd(n: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(n || 0));
}

export function calcQuoteTotals(items: QuoteItem[]) {
  let subtotal = 0;
  let vat_total = 0;
  for (const it of items) {
    const raw = (it.quantity || 0) * (it.unit_price || 0);
    const afterDiscount = raw * (1 - (it.discount_pct || 0) / 100);
    const vat = afterDiscount * ((it.vat_rate || 0) / 100);
    subtotal += afterDiscount;
    vat_total += vat;
  }
  return {
    subtotal: Math.round(subtotal),
    vat_total: Math.round(vat_total),
    grand_total: Math.round(subtotal + vat_total),
  };
}

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const UNITS = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ'];

function readTriple(num: number, showZeroHundred: boolean): string {
  const h = Math.floor(num / 100);
  const t = Math.floor((num % 100) / 10);
  const u = num % 10;
  let res = '';
  if (h > 0 || showZeroHundred) {
    res += `${DIGITS[h]} trăm`;
    if (t === 0 && u > 0) res += ' linh';
  }
  if (t > 1) {
    res += ` ${DIGITS[t]} mươi`;
    if (u === 1) res += ' mốt';
    else if (u === 5) res += ' lăm';
    else if (u > 0) res += ` ${DIGITS[u]}`;
  } else if (t === 1) {
    res += ' mười';
    if (u === 5) res += ' lăm';
    else if (u > 0) res += ` ${DIGITS[u]}`;
  } else if (u > 0) {
    res += ` ${DIGITS[u]}`;
  }
  return res.trim();
}

export function vndToWords(amount: number): string {
  const n = Math.round(Math.abs(amount || 0));
  if (n === 0) return 'Không đồng';
  const groups: number[] = [];
  let tmp = n;
  while (tmp > 0) {
    groups.push(tmp % 1000);
    tmp = Math.floor(tmp / 1000);
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] > 0) {
      parts.push(`${readTriple(groups[i], i < groups.length - 1)}${UNITS[i] || ''}`);
    }
  }
  const sentence = parts.join(' ').replace(/\s+/g, ' ').trim();
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ' đồng chẵn./.';
}

export function exportCustomersCsv(customers: Customer[]): void {
  const headers = ['Mã KH', 'Loại', 'Họ tên', 'Công ty', 'MST', 'Điện thoại', 'Zalo', 'Email', 'Địa chỉ', 'Nguồn', 'Phân khúc', 'Ghi chú'];
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = customers.map((c) => [
    c.code, c.type, c.full_name, c.company_name, c.tax_code, c.phone, c.zalo, c.email, c.address, c.source, c.segment, c.note,
  ]);
  const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `KaolaCRM-KhachHang-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function makeId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
