export type CustomerType = 'individual' | 'business' | 'b2g';
export type DealStage = 'new' | 'quoted' | 'negotiating' | 'won' | 'lost';
export type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected';
export type ActivityType = 'call' | 'meeting' | 'zalo' | 'email' | 'note';

export interface Customer {
  id: string;
  code: string;
  type: CustomerType;
  full_name: string;
  company_name: string;
  tax_code: string;
  phone: string;
  zalo: string;
  email: string;
  address: string;
  source: string;
  segment: string;
  tags: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  vat_rate: number;
  stock: number;
  category: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  customer_id: string;
  title: string;
  value_vnd: number;
  stage: DealStage;
  expected_close_date: string;
  probability: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface QuoteItem {
  id: string;
  product_id?: string;
  name: string;
  unit: string;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  vat_rate: number;
}

export interface Quote {
  id: string;
  quote_number: string;
  customer_id: string;
  title: string;
  issue_date: string;
  valid_until: string;
  status: QuoteStatus;
  items: QuoteItem[];
  subtotal: number;
  vat_total: number;
  grand_total: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  customer_id: string;
  deal_id?: string;
  type: ActivityType;
  title: string;
  content: string;
  due_date: string;
  is_done: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanySettings {
  company_name: string;
  tax_code: string;
  address: string;
  phone: string;
  email: string;
  bank_info: string;
  rep_name: string;
  drive_sync_dir: string;
  last_sync_at: string;
}

export interface CrmSnapshot {
  customers: Customer[];
  products: Product[];
  deals: Deal[];
  quotes: Quote[];
  activities: Activity[];
  pos_summary?: Record<string, { order_count: number; total_spent: number }>;
  company: CompanySettings;
  db_path?: string;
  device_id?: string;
}
