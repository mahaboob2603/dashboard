// ─── Types ───────────────────────────────────────────────────────────

export interface MasterDataStore {
  customers: string[];
  skus: { name: string; category: string }[];
  collectionCentres: string[];
  distributionCentres: string[];
  platforms: string[];
  supplyStatuses: string[];
  fulfilmentStatuses: string[];
}

export type SupplyStatus = 'Fully Covered' | 'Partial' | 'Shortfall';
export type FulfilmentStatus = 'Completed' | 'Minor Shortfall' | 'Critical';

export interface SupplyDemandEntry {
  id: string;
  date: string;
  day: string;
  sku: string;
  category: string;
  customer: string;
  dc: string;
  cc: string;
  farmerCount: number;
  totalSupplyKg: number;
  customerDemandKg: number;
  supplyGapKg: number;
  gapPct: number;
  status: SupplyStatus;
  remarks: string;
}

export interface IndentFulfilmentEntry {
  id: string;
  date: string;
  customer: string;
  platform: string;
  sku: string;
  indentQty: number;
  acceptedQty: number;
  rejectedQty: number;
  dispatchedQty: number;
  pendingQty: number;
  fulfilmentPct: number;
  status: FulfilmentStatus;
  reasonForPending: string;
  vehicleNo: string;
  dispatchTime: string;
  arrivalTime: string;
  remarks: string;
}

// ─── Computed Fields ─────────────────────────────────────────────────

export function computeSupplyFields(
  entry: Pick<SupplyDemandEntry, 'totalSupplyKg' | 'customerDemandKg'>
): { supplyGapKg: number; gapPct: number; status: SupplyStatus } {
  const supplyGapKg = entry.totalSupplyKg - entry.customerDemandKg;
  const gapPct = entry.customerDemandKg === 0 ? 0 : supplyGapKg / entry.customerDemandKg;
  let status: SupplyStatus;
  if (gapPct >= 0) status = 'Fully Covered';
  else if (gapPct >= -0.05) status = 'Partial';
  else status = 'Shortfall';
  return { supplyGapKg, gapPct, status };
}

export function computeIndentFields(
  entry: Pick<IndentFulfilmentEntry, 'indentQty' | 'acceptedQty' | 'dispatchedQty'>
): { rejectedQty: number; pendingQty: number; fulfilmentPct: number; status: FulfilmentStatus } {
  const rejectedQty = entry.indentQty - entry.acceptedQty;
  const pendingQty = entry.indentQty - entry.dispatchedQty;
  const fulfilmentPct = entry.indentQty === 0 ? 0 : entry.dispatchedQty / entry.indentQty;
  let status: FulfilmentStatus;
  if (fulfilmentPct >= 1) status = 'Completed';
  else if (fulfilmentPct >= 0.95) status = 'Minor Shortfall';
  else status = 'Critical';
  return { rejectedQty, pendingQty, fulfilmentPct, status };
}

export function getDayName(dateStr: string): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date(dateStr).getDay()] || '';
}

// ─── ID Generation ───────────────────────────────────────────────────

let idCounter = Date.now();
export function generateId(): string {
  return (++idCounter).toString(36);
}

// ─── Default Master Data ─────────────────────────────────────────────

export const DEFAULT_MASTER_DATA: MasterDataStore = {
  customers: ['Blinkit', 'Swiggy Instamart', 'Zepto', 'BigBasket', 'FirstClub', 'Others'],
  skus: [
    { name: 'Tomato', category: 'Fruit Vegetable' },
    { name: 'Green Chilli', category: 'Fruit Vegetable' },
    { name: 'Sweet Corn', category: 'Others' },
    { name: 'Capsicum', category: 'Fruit Vegetable' },
    { name: 'Carrot', category: 'Root Vegetable' },
    { name: 'Onion', category: 'Bulb Vegetable' },
    { name: 'Potato', category: 'Root Vegetable' },
    { name: 'Others', category: 'Others' },
  ],
  collectionCentres: ['CC1', 'CC2', 'CC3'],
  distributionCentres: ['DC1', 'DC2', 'DC3'],
  platforms: ['Blinkit', 'Swiggy Instamart', 'Zepto', 'BigBasket', 'FirstClub', 'Others'],
  supplyStatuses: ['Fully Covered', 'Partial', 'Shortfall'],
  fulfilmentStatuses: ['Completed', 'Minor Shortfall', 'Critical'],
};

// ─── Seed Data ───────────────────────────────────────────────────────

function createSupplyEntry(raw: {
  date: string; sku: string; category: string; customer: string;
  dc: string; cc: string; farmerCount: number; supply: number; demand: number;
  remarks?: string;
}): SupplyDemandEntry {
  const computed = computeSupplyFields({ totalSupplyKg: raw.supply, customerDemandKg: raw.demand });
  return {
    id: generateId(),
    date: raw.date,
    day: getDayName(raw.date),
    sku: raw.sku,
    category: raw.category,
    customer: raw.customer,
    dc: raw.dc,
    cc: raw.cc,
    farmerCount: raw.farmerCount,
    totalSupplyKg: raw.supply,
    customerDemandKg: raw.demand,
    ...computed,
    remarks: raw.remarks || '',
  };
}

function createIndentEntry(raw: {
  date: string; customer: string; sku: string;
  indent: number; accepted: number; dispatched: number;
  vehicleNo?: string; remarks?: string;
}): IndentFulfilmentEntry {
  const computed = computeIndentFields({ indentQty: raw.indent, acceptedQty: raw.accepted, dispatchedQty: raw.dispatched });
  return {
    id: generateId(),
    date: raw.date,
    customer: raw.customer,
    platform: raw.customer,
    sku: raw.sku,
    indentQty: raw.indent,
    acceptedQty: raw.accepted,
    ...computed,
    dispatchedQty: raw.dispatched,
    reasonForPending: '',
    vehicleNo: raw.vehicleNo || '',
    dispatchTime: '',
    arrivalTime: '',
    remarks: raw.remarks || '',
  };
}

const SEED_SUPPLY: SupplyDemandEntry[] = [
  createSupplyEntry({ date: '2026-07-21', sku: 'Tomato', category: 'Fruit Vegetable', customer: 'Blinkit', dc: 'DC1', cc: 'CC2', farmerCount: 15, supply: 784, demand: 800 }),
  createSupplyEntry({ date: '2026-07-22', sku: 'Green Chilli', category: 'Fruit Vegetable', customer: 'Swiggy Instamart', dc: 'DC2', cc: 'CC3', farmerCount: 18, supply: 788, demand: 847 }),
  createSupplyEntry({ date: '2026-07-23', sku: 'Sweet Corn', category: 'Others', customer: 'Zepto', dc: 'DC3', cc: 'CC1', farmerCount: 21, supply: 894, demand: 894 }),
  createSupplyEntry({ date: '2026-07-24', sku: 'Capsicum', category: 'Fruit Vegetable', customer: 'BigBasket', dc: 'DC1', cc: 'CC2', farmerCount: 24, supply: 1016, demand: 941 }),
  createSupplyEntry({ date: '2026-07-25', sku: 'Carrot', category: 'Root Vegetable', customer: 'FirstClub', dc: 'DC2', cc: 'CC1', farmerCount: 12, supply: 500, demand: 620 }),
  createSupplyEntry({ date: '2026-07-25', sku: 'Onion', category: 'Bulb Vegetable', customer: 'Blinkit', dc: 'DC3', cc: 'CC3', farmerCount: 30, supply: 1200, demand: 1100 }),
  createSupplyEntry({ date: '2026-07-26', sku: 'Potato', category: 'Root Vegetable', customer: 'Zepto', dc: 'DC1', cc: 'CC2', farmerCount: 22, supply: 950, demand: 900 }),
  createSupplyEntry({ date: '2026-07-26', sku: 'Tomato', category: 'Fruit Vegetable', customer: 'Swiggy Instamart', dc: 'DC2', cc: 'CC1', farmerCount: 17, supply: 830, demand: 850 }),
  createSupplyEntry({ date: '2026-07-27', sku: 'Green Chilli', category: 'Fruit Vegetable', customer: 'BigBasket', dc: 'DC3', cc: 'CC2', farmerCount: 14, supply: 670, demand: 700 }),
  createSupplyEntry({ date: '2026-07-27', sku: 'Capsicum', category: 'Fruit Vegetable', customer: 'Blinkit', dc: 'DC1', cc: 'CC3', farmerCount: 19, supply: 880, demand: 860 }),
  createSupplyEntry({ date: '2026-07-28', sku: 'Sweet Corn', category: 'Others', customer: 'Zepto', dc: 'DC2', cc: 'CC1', farmerCount: 25, supply: 1100, demand: 1050 }),
  createSupplyEntry({ date: '2026-07-28', sku: 'Carrot', category: 'Root Vegetable', customer: 'Swiggy Instamart', dc: 'DC3', cc: 'CC2', farmerCount: 16, supply: 720, demand: 780 }),
];

const SEED_INDENT: IndentFulfilmentEntry[] = [
  createIndentEntry({ date: '2026-07-21', customer: 'Zepto', sku: 'Capsicum', indent: 300, accepted: 300, dispatched: 300, vehicleNo: 'KA-01-AB-1000' }),
  createIndentEntry({ date: '2026-07-22', customer: 'BigBasket', sku: 'Carrot', indent: 337, accepted: 332, dispatched: 266, vehicleNo: 'KA-02-AB-1001' }),
  createIndentEntry({ date: '2026-07-23', customer: 'FirstClub', sku: 'Onion', indent: 374, accepted: 364, dispatched: 364, vehicleNo: 'KA-03-AB-1002' }),
  createIndentEntry({ date: '2026-07-24', customer: 'Blinkit', sku: 'Potato', indent: 411, accepted: 396, dispatched: 396, vehicleNo: 'KA-04-AB-1003' }),
  createIndentEntry({ date: '2026-07-25', customer: 'Swiggy Instamart', sku: 'Tomato', indent: 450, accepted: 445, dispatched: 430, vehicleNo: 'KA-05-AB-1004' }),
  createIndentEntry({ date: '2026-07-25', customer: 'Zepto', sku: 'Green Chilli', indent: 280, accepted: 280, dispatched: 280, vehicleNo: 'KA-06-AB-1005' }),
  createIndentEntry({ date: '2026-07-26', customer: 'Blinkit', sku: 'Capsicum', indent: 520, accepted: 510, dispatched: 490, vehicleNo: 'KA-07-AB-1006' }),
  createIndentEntry({ date: '2026-07-26', customer: 'BigBasket', sku: 'Sweet Corn', indent: 200, accepted: 200, dispatched: 200, vehicleNo: 'KA-08-AB-1007' }),
  createIndentEntry({ date: '2026-07-27', customer: 'FirstClub', sku: 'Carrot', indent: 350, accepted: 340, dispatched: 300, vehicleNo: 'KA-09-AB-1008' }),
  createIndentEntry({ date: '2026-07-28', customer: 'Zepto', sku: 'Potato', indent: 400, accepted: 395, dispatched: 395, vehicleNo: 'KA-10-AB-1009' }),
];

// ─── Storage Keys ────────────────────────────────────────────────────

const KEYS = {
  masterData: 'sc_master_data',
  supplyDemand: 'sc_supply_demand',
  indentFulfilment: 'sc_indent_fulfilment',
} as const;

// ─── Store ───────────────────────────────────────────────────────────

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Master Data API ─────────────────────────────────────────────────

export function getMasterData(): MasterDataStore {
  return load(KEYS.masterData, DEFAULT_MASTER_DATA);
}

export function saveMasterData(data: MasterDataStore): void {
  save(KEYS.masterData, data);
}

// ─── Supply Demand API ───────────────────────────────────────────────

export function getSupplyDemandEntries(): SupplyDemandEntry[] {
  return load(KEYS.supplyDemand, SEED_SUPPLY);
}

export function saveSupplyDemandEntries(entries: SupplyDemandEntry[]): void {
  save(KEYS.supplyDemand, entries);
}

export function addSupplyDemandEntry(raw: Omit<SupplyDemandEntry, 'id' | 'day' | 'supplyGapKg' | 'gapPct' | 'status'>): SupplyDemandEntry {
  const entries = getSupplyDemandEntries();
  const computed = computeSupplyFields(raw);
  const entry: SupplyDemandEntry = {
    ...raw,
    id: generateId(),
    day: getDayName(raw.date),
    ...computed,
  };
  entries.push(entry);
  saveSupplyDemandEntries(entries);
  return entry;
}

export function updateSupplyDemandEntry(id: string, updates: Partial<Omit<SupplyDemandEntry, 'id' | 'day' | 'supplyGapKg' | 'gapPct' | 'status'>>): SupplyDemandEntry | null {
  const entries = getSupplyDemandEntries();
  const idx = entries.findIndex(e => e.id === id);
  if (idx === -1) return null;
  const merged = { ...entries[idx], ...updates };
  if (updates.date) merged.day = getDayName(updates.date);
  const computed = computeSupplyFields(merged);
  Object.assign(merged, computed);
  entries[idx] = merged;
  saveSupplyDemandEntries(entries);
  return merged;
}

export function deleteSupplyDemandEntry(id: string): boolean {
  const entries = getSupplyDemandEntries();
  const filtered = entries.filter(e => e.id !== id);
  if (filtered.length === entries.length) return false;
  saveSupplyDemandEntries(filtered);
  return true;
}

// ─── Indent Fulfilment API ───────────────────────────────────────────

export function getIndentFulfilmentEntries(): IndentFulfilmentEntry[] {
  return load(KEYS.indentFulfilment, SEED_INDENT);
}

export function saveIndentFulfilmentEntries(entries: IndentFulfilmentEntry[]): void {
  save(KEYS.indentFulfilment, entries);
}

export function addIndentFulfilmentEntry(raw: Omit<IndentFulfilmentEntry, 'id' | 'rejectedQty' | 'pendingQty' | 'fulfilmentPct' | 'status'>): IndentFulfilmentEntry {
  const entries = getIndentFulfilmentEntries();
  const computed = computeIndentFields(raw);
  const entry: IndentFulfilmentEntry = {
    ...raw,
    id: generateId(),
    ...computed,
  };
  entries.push(entry);
  saveIndentFulfilmentEntries(entries);
  return entry;
}

export function updateIndentFulfilmentEntry(id: string, updates: Partial<Omit<IndentFulfilmentEntry, 'id' | 'rejectedQty' | 'pendingQty' | 'fulfilmentPct' | 'status'>>): IndentFulfilmentEntry | null {
  const entries = getIndentFulfilmentEntries();
  const idx = entries.findIndex(e => e.id === id);
  if (idx === -1) return null;
  const merged = { ...entries[idx], ...updates };
  const computed = computeIndentFields(merged);
  Object.assign(merged, computed);
  entries[idx] = merged;
  saveIndentFulfilmentEntries(entries);
  return merged;
}

export function deleteIndentFulfilmentEntry(id: string): boolean {
  const entries = getIndentFulfilmentEntries();
  const filtered = entries.filter(e => e.id !== id);
  if (filtered.length === entries.length) return false;
  saveIndentFulfilmentEntries(filtered);
  return true;
}
