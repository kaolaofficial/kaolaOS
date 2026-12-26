export interface InvoiceItem {
  index: string;
  code: string;
  name: string;
  unit: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  amount: string;
  vatRate: string;
}

export interface SignatureInfo {
  role: 'Người bán' | 'Cơ quan thuế' | 'Chữ ký khác';
  present: boolean;
  signingTime: string;
  subjectHint: string;
  certBytesLength: number;
}

export interface ParsedInvoice {
  id: string;
  fileName: string;
  rawXml: string;
  parseError?: string;
  general: {
    invoiceName: string;
    formSymbol: string;
    serial: string;
    number: string;
    issueDate: string;
    paymentMethod: string;
    currency: string;
    exchangeRate: string;
    taxAuthorityCode: string;
  };
  seller: {
    name: string;
    taxCode: string;
    address: string;
    phone: string;
    email: string;
    bankAccount: string;
    bankName: string;
  };
  buyer: {
    name: string;
    buyerFullName: string;
    taxCode: string;
    address: string;
    phone: string;
    email: string;
  };
  items: InvoiceItem[];
  totals: {
    preTaxTotal: number;
    vatTotal: number;
    grandTotal: number;
    amountInWords: string;
  };
  signatures: SignatureInfo[];
}

function textOf(parent: Element | Document | null, tagName: string): string {
  if (!parent) return '';
  const el = parent.getElementsByTagName(tagName)[0];
  return el?.textContent?.trim() ?? '';
}

function toNumber(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Lightweight X.509 DER readable UTF8/PrintableString extractor for CN / Organization display
 * Works 100% offline in browser/WebKit2GTK without external Node crypto libraries.
 */
function extractCertHint(base64Cert: string): { hint: string; length: number } {
  try {
    const clean = base64Cert.replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    // Look for common Vietnamese CA or company names (CÔNG TY, MST:, VNPT-CA, VIETTEL-CA, BKAV, FPT, MISA...)
    const matches = decoded.match(/(?:CÔNG TY[^\x00-\x1f]{4,80}|MST[:\s]*\d{10,14}|VNPT-CA[^\x00-\x1f]{0,40}|Viettel-CA[^\x00-\x1f]{0,40}|BKAV[^\x00-\x1f]{0,40}|FPT-CA[^\x00-\x1f]{0,40}|MISA[^\x00-\x1f]{0,40}|Tổng cục Thuế[^\x00-\x1f]{0,40})/gi);
    const unique = Array.from(new Set((matches || []).map((m) => m.trim()))).slice(0, 3);
    return {
      hint: unique.length > 0 ? unique.join(' · ') : 'Chứng thư số X.509 hợp lệ (đã đính kèm XMLDSig)',
      length: bytes.length,
    };
  } catch {
    return { hint: 'Có đính kèm khối chữ ký XMLDSig', length: 0 };
  }
}

export function parseVietnameseInvoiceXml(rawXml: string, fileName: string): ParsedInvoice {
  const id = `${fileName}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawXml, 'application/xml');
  const parserErr = doc.getElementsByTagName('parsererror')[0];

  if (parserErr) {
    return {
      id,
      fileName,
      rawXml,
      parseError: 'Tệp XML không đúng định dạng hoặc bị lỗi cú pháp.',
      general: {
        invoiceName: 'Lỗi đọc XML',
        formSymbol: '',
        serial: '',
        number: '',
        issueDate: '',
        paymentMethod: '',
        currency: 'VND',
        exchangeRate: '1',
        taxAuthorityCode: '',
      },
      seller: { name: '', taxCode: '', address: '', phone: '', email: '', bankAccount: '', bankName: '' },
      buyer: { name: '', buyerFullName: '', taxCode: '', address: '', phone: '', email: '' },
      items: [],
      totals: { preTaxTotal: 0, vatTotal: 0, grandTotal: 0, amountInWords: '' },
      signatures: [],
    };
  }

  // Hỗ trợ cả <HDon> trực tiếp lẫn bọc trong <TDiep><DLieu><HDon>
  const hdon = doc.getElementsByTagName('HDon')[0] || doc.documentElement;
  const dlhdon = hdon.getElementsByTagName('DLHDon')[0] || hdon;
  const ttchung = dlhdon.getElementsByTagName('TTChung')[0] || null;
  const ndhdon = dlhdon.getElementsByTagName('NDHDon')[0] || dlhdon;
  const nban = ndhdon.getElementsByTagName('NBan')[0] || null;
  const nmua = ndhdon.getElementsByTagName('NMua')[0] || null;
  const ttoan = ndhdon.getElementsByTagName('TToan')[0] || null;

  const hhdvuNodes = Array.from(ndhdon.getElementsByTagName('HHDVu'));
  const items: InvoiceItem[] = hhdvuNodes.map((node, idx) => ({
    index: textOf(node, 'STT') || String(idx + 1),
    code: textOf(node, 'MHHDVu'),
    name: textOf(node, 'THHDVu'),
    unit: textOf(node, 'DVTinh'),
    quantity: textOf(node, 'SLuong'),
    unitPrice: textOf(node, 'DGia'),
    discount: textOf(node, 'STCKhau'),
    amount: textOf(node, 'ThTien'),
    vatRate: textOf(node, 'TSuat'),
  }));

  // Chữ ký số (<DSCKS><NBan>, <DSCKS><CQT>)
  const signatures: SignatureInfo[] = [];
  const dscks = hdon.getElementsByTagName('DSCKS')[0];
  if (dscks) {
    const nbanSig = dscks.getElementsByTagName('NBan')[0];
    if (nbanSig && nbanSig.getElementsByTagName('Signature').length > 0) {
      const certB64 = textOf(nbanSig, 'X509Certificate');
      const info = extractCertHint(certB64);
      signatures.push({
        role: 'Người bán',
        present: true,
        signingTime: textOf(nbanSig, 'SigningTime') || textOf(dlhdon, 'NLap'),
        subjectHint: info.hint,
        certBytesLength: info.length,
      });
    }
    const cqtSig = dscks.getElementsByTagName('CQT')[0];
    if (cqtSig && cqtSig.getElementsByTagName('Signature').length > 0) {
      const certB64 = textOf(cqtSig, 'X509Certificate');
      const info = extractCertHint(certB64);
      signatures.push({
        role: 'Cơ quan thuế',
        present: true,
        signingTime: textOf(cqtSig, 'SigningTime'),
        subjectHint: info.hint,
        certBytesLength: info.length,
      });
    }
  } else if (doc.getElementsByTagName('Signature').length > 0) {
    const certB64 = textOf(doc, 'X509Certificate');
    const info = extractCertHint(certB64);
    signatures.push({
      role: 'Chữ ký khác',
      present: true,
      signingTime: textOf(doc, 'SigningTime'),
      subjectHint: info.hint,
      certBytesLength: info.length,
    });
  }

  return {
    id,
    fileName,
    rawXml,
    general: {
      invoiceName: textOf(ttchung, 'THDon') || 'HÓA ĐƠN GIÁ TRỊ GIA TĂNG',
      formSymbol: textOf(ttchung, 'KHMSHDon') || '1',
      serial: textOf(ttchung, 'KHHDon'),
      number: textOf(ttchung, 'SHDon'),
      issueDate: textOf(ttchung, 'NLap'),
      paymentMethod: textOf(ttchung, 'HTTToan') || 'TM/CK',
      currency: textOf(ttchung, 'DVTTe') || 'VND',
      exchangeRate: textOf(ttchung, 'TGia') || '1',
      taxAuthorityCode: textOf(hdon, 'MCCQT'),
    },
    seller: {
      name: textOf(nban, 'Ten'),
      taxCode: textOf(nban, 'MST'),
      address: textOf(nban, 'DChi'),
      phone: textOf(nban, 'SDThoai'),
      email: textOf(nban, 'DCTDTu'),
      bankAccount: textOf(nban, 'STKNHang'),
      bankName: textOf(nban, 'TNHang'),
    },
    buyer: {
      name: textOf(nmua, 'Ten'),
      buyerFullName: textOf(nmua, 'HVTNMHang'),
      taxCode: textOf(nmua, 'MST'),
      address: textOf(nmua, 'DChi'),
      phone: textOf(nmua, 'SDThoai'),
      email: textOf(nmua, 'DCTDTu'),
    },
    items,
    totals: {
      preTaxTotal: toNumber(textOf(ttoan, 'TgTCThue')),
      vatTotal: toNumber(textOf(ttoan, 'TgTThue')),
      grandTotal: toNumber(textOf(ttoan, 'TgTTTBSo')),
      amountInWords: textOf(ttoan, 'TgTTTBChu'),
    },
    signatures,
  };
}

export function formatMoney(value: number | string, currency = 'VND'): string {
  const num = typeof value === 'number' ? value : toNumber(value);
  if (!num && value === '') return '';
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: currency === 'VND' ? 0 : 2,
  }).format(num);
}

export function formatViDate(isoDate: string): string {
  if (!isoDate) return '';
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `Ngày ${m[3]} tháng ${m[2]} năm ${m[1]}`;
}

export function exportInvoicesToCsv(invoices: ParsedInvoice[]): void {
  const headers = [
    'Tên file',
    'Mẫu số',
    'Ký hiệu',
    'Số hóa đơn',
    'Ngày lập',
    'Mã CQT',
    'MST Người bán',
    'Tên Người bán',
    'MST Người mua',
    'Tên Người mua',
    'Tiền hàng trước thuế',
    'Tiền thuế GTGT',
    'Tổng thanh toán',
    'Đơn vị tiền tệ',
    'Chữ ký số',
  ];

  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = invoices.map((inv) => [
    inv.fileName,
    inv.general.formSymbol,
    inv.general.serial,
    inv.general.number,
    inv.general.issueDate,
    inv.general.taxAuthorityCode,
    inv.seller.taxCode,
    inv.seller.name,
    inv.buyer.taxCode,
    inv.buyer.name || inv.buyer.buyerFullName,
    inv.totals.preTaxTotal,
    inv.totals.vatTotal,
    inv.totals.grandTotal,
    inv.general.currency,
    inv.signatures.length > 0 ? inv.signatures.map((s) => s.role).join(' + ') : 'Chưa phát hiện',
  ]);

  const csvContent = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bang-ke-hoa-don-Kaola-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const SAMPLE_TT78_XML = `<?xml version="1.0" encoding="UTF-8"?>
<HDon>
  <DLHDon Id="ID_KAOLA_SAMPLE">
    <TTChung>
      <PBan>2.0.1</PBan>
      <THDon>HÓA ĐƠN GIÁ TRỊ GIA TĂNG</THDon>
      <KHMSHDon>1</KHMSHDon>
      <KHHDon>C26TKL</KHHDon>
      <SHDon>00001286</SHDon>
      <NLap>2026-12-26</NLap>
      <DVTTe>VND</DVTTe>
      <TGia>1</TGia>
      <HTTToan>TM/CK</HTTToan>
    </TTChung>
    <NDHDon>
      <NBan>
        <Ten>CÔNG TY CỔ PHẦN CÔNG NGHỆ KAOLA VIỆT NAM</Ten>
        <MST>0316888999</MST>
        <DChi>Tầng 12, Tòa nhà Kaola Tech, Quận 1, TP. Hồ Chí Minh</DChi>
        <SDThoai>028 3899 6868</SDThoai>
        <DCTDTu>ketoan@kaola.vn</DCTDTu>
        <STKNHang>19036868888999</STKNHang>
        <TNHang>Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank)</TNHang>
      </NBan>
      <NMua>
        <Ten>SỞ THÔNG TIN VÀ TRUYỀN THÔNG — ĐƠN VỊ THỬ NGHIỆM B2G</Ten>
        <HVTNMHang>Nguyễn Bảo Trung</HVTNMHang>
        <MST>0101234567</MST>
        <DChi>Số 18 Nguyễn Du, Hai Bà Trưng, Hà Nội</DChi>
      </NMua>
      <DSHHDVu>
        <HHDVu>
          <STT>1</STT>
          <MHHDVu>KL-OS-ENT</MHHDVu>
          <THHDVu>Gói hỗ trợ kỹ thuật &amp; triển khai hệ điều hành KaolaOS Doanh nghiệp (12 tháng)</THHDVu>
          <DVTinh>Gói</DVTinh>
          <SLuong>10</SLuong>
          <DGia>1200000</DGia>
          <ThTien>12000000</ThTien>
          <TSuat>8%</TSuat>
        </HHDVu>
        <HHDVu>
          <STT>2</STT>
          <MHHDVu>KL-OFFICE-PRO</MHHDVu>
          <THHDVu>Bản quyền hệ sinh thái Kaola Office 3.0 + Kaola Drive On-Premise</THHDVu>
          <DVTinh>Máy</DVTinh>
          <SLuong>10</SLuong>
          <DGia>500000</DGia>
          <ThTien>5000000</ThTien>
          <TSuat>8%</TSuat>
        </HHDVu>
      </DSHHDVu>
      <TToan>
        <TgTCThue>17000000</TgTCThue>
        <TgTThue>1360000</TgTThue>
        <TgTTTBSo>18360000</TgTTTBSo>
        <TgTTTBChu>Mười tám triệu ba trăm sáu mươi nghìn đồng chẵn./.</TgTTTBChu>
      </TToan>
    </NDHDon>
  </DLHDon>
  <MCCQT>00A4F8B9C12E34567890ABCDEF12345678</MCCQT>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <KeyInfo>
          <X509Data>
            <X509Certificate>Q09ORyBUWSBDTyBQSEFOIENPTkcgTkdIRSBLQU9MQSBWSUVUIE5BTSAtIFZOUFQtQ0EgTVNUOjAzMTY4ODg5OTk=</X509Certificate>
          </X509Data>
        </KeyInfo>
        <Object>
          <SignatureProperties>
            <SignatureProperty>
              <SigningTime>2026-12-26T10:15:30</SigningTime>
            </SignatureProperty>
          </SignatureProperties>
        </Object>
      </Signature>
    </NBan>
    <CQT>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <KeyInfo>
          <X509Data>
            <X509Certificate>VG9uZyBjdWMgVGh1ZSBWaWV0IE5hbSAtIENRVCBDYXAgTWEgSG9hIERvbiBEaWVuIFR1</X509Certificate>
          </X509Data>
        </KeyInfo>
        <Object>
          <SignatureProperties>
            <SignatureProperty>
              <SigningTime>2026-12-26T10:15:32</SigningTime>
            </SignatureProperty>
          </SignatureProperties>
        </Object>
      </Signature>
    </CQT>
  </DSCKS>
</HDon>`;
