export interface ClaimRecord {
  NO: string;
  'SUB DATA': string;
  ADMISSION_DATE: string;
  DISCHARGE_DATE: string;
  NAMA: string;
  MRN: string;
  'Jenis pelayanan': string;
  'JASA RSU': number;
  'JASA PELAYANAN': number;
  RFS: number;
  GIZI: number;
  DMK: number;
  TOTAL: number;
  perusahaan: string;
  'Bulan tagihan': string;
  'no invoice': string;
  'no sts': string;
  'tgl pembayaran/rekening koran': string;
  'NAMA BANK': string;
  'Total Pembayaran': number;
  Selisih: number;
  KET: string;
}

export interface PenjaminTarget {
  id: string;
  penjamin: string;
  nominal: number;
  periode: string;
}

export interface JaminanSubpendapatanItem {
  penjamin: string;
  subKategori: string;
  jenisPelayanan?: string;
  namaBank?: string;
}

export interface SignatoryItem {
  id: string;
  label: string;
  jabatan: string;
  subJabatan?: string;
  nama: string;
  nip?: string;
}

export type PageId =
  | 'dashboard'
  | 'pelunasan'
  | 'input'
  | 'settings';
export type SettingsTabId = 'users' | 'targets' | 'data-cloud' | 'guide';
export type DashboardTabId = 'transaksi' | 'piutang' | 'sts';
export type DateBasis = 'ADMISSION_DATE' | 'tgl pembayaran/rekening koran';
export type MultiSelectKey =
  | 'perusahaan'
  | 'subData'
  | 'pelayanan'
  | 'status'
  | 'bank'
  | 'sts';

export type UserRole =
  | 'manajemen'
  | 'kabid_pendapatan'
  | 'operator_aplikasi'
  | 'operator_claim'
  | 'operator_pendapatan';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DashboardShareLink {
  token: string;
  label: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string;
}

export interface MultiSelectState {
  perusahaan: Set<string>;
  subData: Set<string>;
  pelayanan: Set<string>;
  status: Set<string>;
  bank: Set<string>;
  sts: Set<string>;
}

export interface SortState {
  column: keyof ClaimRecord;
  direction: 'asc' | 'desc';
}

export type GlobalPeriodGrain =
  | 'day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'semester'
  | 'year';

export interface ChartConfigState {
  category: 'jaminan' | 'layanan';
  timeGrain: 'summary' | 'day' | 'month' | 'year';
  dateBasis: DateBasis;
  globalGrain: GlobalPeriodGrain;
  globalDateBasis: DateBasis;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
