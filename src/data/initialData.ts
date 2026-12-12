import type {
  ClaimRecord,
  GlobalPeriodGrain,
  PenjaminTarget,
  SignatoryItem,
} from '../types/claim';

export const STORAGE_KEY = 'rsud_jusuf_sk_klaim_data_v1';
export const TARGETS_STORAGE_KEY = 'rsud_jusuf_sk_targets_v1';
export const PENJAMIN_STORAGE_KEY = 'rsud_jusuf_sk_penjamin_v1';
export const SUB_DATA_STORAGE_KEY = 'rsud_jusuf_sk_subdata_v1';
export const JAMINAN_SUBPENDAPATAN_STORAGE_KEY = 'rsud_jusuf_sk_jaminan_subpendapatan_v1';
export const TANDA_TANGAN_STORAGE_KEY = 'rsud_jusuf_sk_tanda_tangan_v2';
export const THEME_STORAGE_KEY = 'rsud_jusuf_sk_theme_v1';
export const GAS_URL_STORAGE_KEY = 'rsud_jusuf_sk_gas_url_v1';
export const SHEET_URL_STORAGE_KEY = 'rsud_jusuf_sk_sheet_url_v1';
export const AUTO_SYNC_PREF_KEY = 'rsud_jusuf_sk_autosync_v1';

export const DEFAULT_GAS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycby4Fgs6rv-VFI9oLCt6w19iYjRRNDRVAvLcss4mwKHOscn8nW7nDxdIptAHb2AVV_M4mw/exec';

export const INITIAL_DATA: ClaimRecord[] = [
  { NO: '1', 'SUB DATA': 'PENDAPATAN LAIN2', ADMISSION_DATE: '2025-08-25', DISCHARGE_DATE: '2025-08-25', NAMA: 'xxxxxxxxxxxxxxxxxxxxxx', MRN: '432904', 'Jenis pelayanan': 'LAIN LAIN', 'JASA RSU': 1000000, 'JASA PELAYANAN': 1000000, RFS: 1000000, GIZI: 1000000, DMK: 1000000, TOTAL: 5000000, perusahaan: 'tanpa nama', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-01-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 6000000, Selisih: -1000000, KET: 'lebih bayar' },
  { NO: '2', 'SUB DATA': 'JASA GIRO/ BUNGA', ADMISSION_DATE: '2025-08-27', DISCHARGE_DATE: '2025-08-27', NAMA: 'SHINTA FITRI ANDRIANI', MRN: '432182', 'Jenis pelayanan': 'LAIN LAIN', 'JASA RSU': 325222, 'JASA PELAYANAN': 10773989, RFS: 32913772, GIZI: 207900, DMK: 10000, TOTAL: 44230883, perusahaan: 'JASA GIRO/ BUNGA', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-01-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 44230883, Selisih: 0, KET: 'Lunas' },
  { NO: '3', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-01', DISCHARGE_DATE: '2025-08-01', NAMA: 'BAYI NYONYA JAYANTI RAMAH DANI', MRN: '431117', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 6500000, 'JASA PELAYANAN': 4790501, RFS: 965953, GIZI: 201500, DMK: 5000, TOTAL: 12462954, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '3', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-01-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 12462954, KET: 'belum bayar' },
  { NO: '4', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-04', DISCHARGE_DATE: '2025-08-04', NAMA: 'MUHAMMAD WALIANSYAH', MRN: '430408', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 7827100, 'JASA PELAYANAN': 1938189, RFS: 3523827, GIZI: 207900, DMK: 5000, TOTAL: 13502016, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '3', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-01-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 13502016, KET: 'belum bayar' },
  { NO: '5', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-04', DISCHARGE_DATE: '2025-08-04', NAMA: 'MUHAMMAD ARSHAKA', MRN: '386958', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 10410000, 'JASA PELAYANAN': 21227900, RFS: 1658756, GIZI: 207900, DMK: 5000, TOTAL: 33509556, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '3', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 33509556, KET: 'belum bayar' },
  { NO: '6', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-06', DISCHARGE_DATE: '2025-08-06', NAMA: 'ALIIFAH FIKRIYYAH', MRN: '235933', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 7827100, 'JASA PELAYANAN': 5264400, RFS: 50845573, GIZI: 201500, DMK: 10000, TOTAL: 64148573, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '3', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 64148573, KET: 'belum bayar' },
  { NO: '7', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-06', DISCHARGE_DATE: '2025-08-06', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 16121600, 'JASA PELAYANAN': 5501700, RFS: 61272938, GIZI: 207900, DMK: 10000, TOTAL: 83114138, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '3', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 83114138, KET: 'belum bayar' },
  { NO: '8', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-08', DISCHARGE_DATE: '2025-08-08', NAMA: 'NUZAIMI ZEIN ALHAAZIQ', MRN: '432319', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 4000000, KET: 'belum bayar' },
  { NO: '9', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-11', DISCHARGE_DATE: '2025-08-11', NAMA: 'AL ARKANA ABRIZAM PUTRA ANGGARA', MRN: '432122', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 4000000, KET: 'belum bayar' },
  { NO: '10', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-11', DISCHARGE_DATE: '2025-08-11', NAMA: 'OTNEL AMRAFEL', MRN: '427199', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 4000000, KET: 'belum bayar' },
  { NO: '11', 'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )', ADMISSION_DATE: '2025-08-11', DISCHARGE_DATE: '2025-08-11', NAMA: 'AWWAB KHOIR', MRN: '277256', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'TC', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '101', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 0, Selisih: 4000000, KET: 'belum bayar' },
  { NO: '12', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'ALGHIFARI PUTRA WEKU', MRN: '432236', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '201', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 4000000, Selisih: 0, KET: 'Lunas' },
  { NO: '13', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'OTNEL AMRAFEL', MRN: '427199', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 4000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 4000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '204', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 4000000, Selisih: 0, KET: 'Lunas' },
  { NO: '14', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'HIKMA RIZKY RADITYA,AN', MRN: '162828', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 120000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 120000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '1', 'no sts': '205', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 120000000, Selisih: 0, KET: 'Lunas' },
  { NO: '15', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-27', DISCHARGE_DATE: '2025-08-27', NAMA: 'MUHAMMAD WIDY WARDANA', MRN: '432904', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 2560000, 'JASA PELAYANAN': 1157913, RFS: 11473332, GIZI: 207900, DMK: 5000, TOTAL: 15404145, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '306', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 15404145, Selisih: 0, KET: 'Lunas' },
  { NO: '16', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-27', DISCHARGE_DATE: '2025-08-27', NAMA: 'NUR ADELIA HERMA', MRN: '432655', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 2567458, 'JASA PELAYANAN': 2661002, RFS: 1236484, GIZI: 579900, DMK: 5000, TOTAL: 7049844, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 7049844, Selisih: 0, KET: 'Lunas' },
  { NO: '17', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-04', DISCHARGE_DATE: '2025-08-04', NAMA: 'AKHDAN LATIF AZIZAN', MRN: '427911', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 10410000, 'JASA PELAYANAN': 8158884, RFS: 15229321, GIZI: 207900, DMK: 10000, TOTAL: 34016105, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 34016105, Selisih: 0, KET: 'Lunas' },
  { NO: '18', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-06', DISCHARGE_DATE: '2025-08-06', NAMA: 'VIONA AVRIELLA PANJAITAN', MRN: '432132', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 7827100, 'JASA PELAYANAN': 6008700, RFS: 49272300, GIZI: 201500, DMK: 10000, TOTAL: 63319600, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 63319600, Selisih: 0, KET: 'Lunas' },
  { NO: '19', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-08', DISCHARGE_DATE: '2025-08-08', NAMA: 'ALIIFAH FIKRIYYAH', MRN: '235933', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 21227900, 'JASA PELAYANAN': 10749700, RFS: 5078414, GIZI: 207900, DMK: 10000, TOTAL: 37273914, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 37273914, Selisih: 0, KET: 'Lunas' },
  { NO: '20', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-08', DISCHARGE_DATE: '2025-08-08', NAMA: 'MUHAMMAD WALIANSYAH', MRN: '430408', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 16121600, 'JASA PELAYANAN': 7827100, RFS: 3795160, GIZI: 201500, DMK: 10000, TOTAL: 27955360, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 27955360, Selisih: 0, KET: 'Lunas' },
  { NO: '21', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-11', DISCHARGE_DATE: '2025-08-11', NAMA: 'BAYI NYONYA JAYANTI RAMAH DANI', MRN: '431117', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 1000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 1000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-03-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' },
  { NO: '22', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'ALIIFAH FIKRIYYAH', MRN: '235933', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 1000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 1000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' },
  { NO: '23', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 1000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 1000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' },
  { NO: '24', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 1000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 1000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' },
  { NO: '25', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 1000000, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 0, TOTAL: 1000000, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' },
  { NO: '26', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 4722500, 'JASA PELAYANAN': 11440781, RFS: 1339931, GIZI: 201500, DMK: 5000, TOTAL: 17709712, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 17709712, Selisih: 0, KET: 'Lunas' },
  { NO: '27', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 4722500, 'JASA PELAYANAN': 11440781, RFS: 1339931, GIZI: 201500, DMK: 5000, TOTAL: 17709712, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 17709712, Selisih: 0, KET: 'Lunas' },
  { NO: '28', 'SUB DATA': 'BPJS', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'RANAP', 'JASA RSU': 100000, 'JASA PELAYANAN': 200000, RFS: 1339931, GIZI: 201500, DMK: 5000, TOTAL: 1846431, perusahaan: 'BPJS', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '311', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1846431, Selisih: 0, KET: 'Lunas' },
  { NO: '29', 'SUB DATA': 'BPD', ADMISSION_DATE: '2025-08-13', DISCHARGE_DATE: '2025-08-13', NAMA: 'MUHAMMAD FAHREZI RACHIM', MRN: '267672', 'Jenis pelayanan': 'LAIN LAIN', 'JASA RSU': 100000, 'JASA PELAYANAN': 200000, RFS: 1339931, GIZI: 201500, DMK: 0, TOTAL: 1841431, perusahaan: 'BPD', 'Bulan tagihan': 'April', 'no invoice': '2', 'no sts': '420', 'tgl pembayaran/rekening koran': '2026-12-12', 'NAMA BANK': 'BPD', 'Total Pembayaran': 1841431, Selisih: 0, KET: 'Lunas' },
  { NO: '31', 'SUB DATA': 'PENDAPATAN ASURANSI JASARAHARJA', ADMISSION_DATE: '2025-08-25', DISCHARGE_DATE: '2025-08-25', NAMA: 'xxxxxxxxxxxxxxxxxxxxxx', MRN: '432904', 'Jenis pelayanan': 'RAJAL', 'JASA RSU': 0, 'JASA PELAYANAN': 0, RFS: 0, GIZI: 0, DMK: 1000000, TOTAL: 1000000, perusahaan: 'JASARAHARJA', 'Bulan tagihan': 'April', 'no invoice': '100', 'no sts': '103', 'tgl pembayaran/rekening koran': '2026-02-12', 'NAMA BANK': 'BRI', 'Total Pembayaran': 1000000, Selisih: 0, KET: 'Lunas' }
];

export const INITIAL_TARGETS: PenjaminTarget[] = [
  { id: 't1', penjamin: 'BPJS', nominal: 400000000, periode: 'Target Klaim 2026' },
  { id: 't2', penjamin: 'TC', nominal: 250000000, periode: 'Target Trauma Center 2026' },
  { id: 't3', penjamin: 'JASA GIRO/ BUNGA', nominal: 50000000, periode: 'Target Jasa Giro 2026' },
  { id: 't4', penjamin: 'JASARAHARJA', nominal: 15000000, periode: 'Target Asuransi 2026' }
];

export const formatRupiah = (angka: number | string): string => {
  const num = Number(angka) || 0;
  const isNegative = num < 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.abs(num));
  return isNegative ? `-${formatted}` : formatted;
};

export const formatCompactRupiah = (val: number | string): string => {
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1_000_000_000) return 'Rp ' + (num / 1_000_000_000).toFixed(2).replace('.', ',') + ' M';
  if (Math.abs(num) >= 1_000_000) return 'Rp ' + (num / 1_000_000).toFixed(1).replace('.', ',') + ' Jt';
  if (Math.abs(num) >= 1_000) return 'Rp ' + (num / 1_000).toFixed(0) + ' Rb';
  return formatRupiah(num);
};

export function terbilangRupiah(nilai: number | string): string {
  const angka = Math.floor(Math.abs(Number(nilai) || 0));
  if (angka === 0) return 'Nol Rupiah';
  const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  const konversi = (n: number): string => {
    if (n < 12) return satuan[n];
    if (n < 20) return konversi(n - 10) + ' Belas';
    if (n < 100) return konversi(Math.floor(n / 10)) + ' Puluh ' + konversi(n % 10);
    if (n < 200) return 'Seratus ' + konversi(n - 100);
    if (n < 1000) return konversi(Math.floor(n / 100)) + ' Ratus ' + konversi(n % 100);
    if (n < 2000) return 'Seribu ' + konversi(n - 1000);
    if (n < 1000000) return konversi(Math.floor(n / 1000)) + ' Ribu ' + konversi(n % 1000);
    if (n < 1000000000) return konversi(Math.floor(n / 1000000)) + ' Juta ' + konversi(n % 1000000);
    if (n < 1000000000000) return konversi(Math.floor(n / 1000000000)) + ' Miliar ' + konversi(n % 1000000000);
    return konversi(Math.floor(n / 1000000000000)) + ' Triliun ' + konversi(n % 1000000000000);
  };
  const hasil = konversi(angka).replace(/\s+/g, ' ').trim();
  return (Number(nilai) < 0 ? 'Minus ' : '') + hasil + ' Rupiah';
}

export function normalizeDateStr(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'number') {
    const utcDays = Math.floor(val - 25569);
    const dateObj = new Date(utcDays * 86400 * 1000);
    if (!isNaN(dateObj.getTime())) return dateObj.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  // Google Apps Script serializes Spreadsheet dates as UTC ISO strings (e.g. 2026-08-31T16:00:00.000Z for 2026-09-01 WITA/UTC+8)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/i.test(str)) {
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const witaDate = new Date(parsed.getTime() + 8 * 60 * 60 * 1000);
      return witaDate.toISOString().slice(0, 10);
    }
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const dmy = str.match(/^(\d{1,2})[./\-](\d{1,2})\.?[./\-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return str;
}

export function formatIndonesianDate(dateStr: string): string {
  const normalized = normalizeDateStr(dateStr);
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr || '-';
  const [, year, month, day] = match;
  const bulanFull = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const monthName = bulanFull[Number(month) - 1] || month;
  return `${Number(day)} ${monthName} ${year}`;
}

function parseSheetNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const raw = String(val ?? '').trim();
  if (!raw) return 0;
  let cleaned = raw.replace(/rp/gi, '').replace(/\s+/g, '');
  if (/^-?\d+,\d+$/.test(cleaned)) {
    cleaned = cleaned.replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '');
  } else {
    cleaned = cleaned.replace(/[^\d.-]/g, '');
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function normalizeClaimRecordFromSheet(
  raw: Record<string, unknown>,
  fallbackIndex = 0
): ClaimRecord {
  const getCI = (keys: string[]): unknown => {
    for (const k of keys) {
      if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== '') {
        return raw[k];
      }
    }
    const lowerMap = new Map<string, unknown>();
    Object.entries(raw).forEach(([k, v]) => {
      lowerMap.set(k.trim().toLowerCase(), v);
    });
    for (const k of keys) {
      const v = lowerMap.get(k.trim().toLowerCase());
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        return v;
      }
    }
    return '';
  };

  const jasaRsu = parseSheetNumber(getCI(['JASA RSU']));
  const jasaPelayanan = parseSheetNumber(getCI(['JASA PELAYANAN']));
  const rfs = parseSheetNumber(getCI(['RFS']));
  const gizi = parseSheetNumber(getCI(['GIZI']));
  const dmk = parseSheetNumber(getCI(['DMK']));
  const rawTotal = getCI(['TOTAL']);
  const total =
    rawTotal !== '' ? parseSheetNumber(rawTotal) : jasaRsu + jasaPelayanan + rfs + gizi + dmk;
  const bayar = parseSheetNumber(getCI(['Total Pembayaran']));
  const rawSelisih = getCI(['Selisih']);
  const selisih = rawSelisih !== '' ? parseSheetNumber(rawSelisih) : total - bayar;

  const noVal = String(getCI(['NO']) || fallbackIndex + 1).trim();
  const subData = String(getCI(['SUB DATA']) || '').trim();
  const admissionDate = normalizeDateStr(getCI(['ADMISSION_DATE', 'TANGGAL MASUK']));
  const dischargeDate = normalizeDateStr(getCI(['DISCHARGE_DATE', 'TANGGAL KELUAR']));
  const nama = String(getCI(['NAMA']) || '').trim();
  const mrn = String(getCI(['MRN']) || '').trim();
  const jenisPelayanan = String(getCI(['Jenis pelayanan', 'JENIS PELAYANAN']) || '').trim();
  const perusahaan = String(getCI(['perusahaan', 'PENJAMIN', 'penjamin']) || '').trim();
  const bulanTagihan = String(getCI(['Bulan tagihan', 'BULAN TAGIHAN']) || '').trim();
  const noInvoice = String(getCI(['no invoice', 'NO INVOICE']) || '').trim();
  const noSts = String(getCI(['no sts', 'NO STS']) || '').trim();
  const tglBayar = normalizeDateStr(
    getCI(['tgl pembayaran/rekening koran', 'TGL PEMBAYARAN/REKENING KORAN'])
  );
  const namaBank = String(getCI(['NAMA BANK']) || '').trim();
  const ketRaw = String(getCI(['KET']) || '').trim();

  const normalized: ClaimRecord = {
    NO: noVal,
    'SUB DATA': subData,
    ADMISSION_DATE: admissionDate,
    DISCHARGE_DATE: dischargeDate,
    NAMA: nama,
    MRN: mrn,
    'Jenis pelayanan': jenisPelayanan,
    'JASA RSU': jasaRsu,
    'JASA PELAYANAN': jasaPelayanan,
    RFS: rfs,
    GIZI: gizi,
    DMK: dmk,
    TOTAL: total,
    perusahaan,
    'Bulan tagihan': bulanTagihan,
    'no invoice': noInvoice,
    'no sts': noSts,
    'tgl pembayaran/rekening koran': tglBayar,
    'NAMA BANK': namaBank,
    'Total Pembayaran': bayar,
    Selisih: selisih,
    KET: ketRaw,
  };

  if (!normalized.KET) {
    normalized.KET = deriveStatusKet(normalized);
  }
  return normalized;
}

export function formatPeriodBucket(dateStr: string, grain: 'summary' | 'day' | 'month' | 'year'): string {
  const clean = normalizeDateStr(dateStr);
  if (!clean) return 'Tanpa Tanggal';
  if (grain === 'day') return clean;
  if (grain === 'month') return clean.slice(0, 7);
  if (grain === 'year') return clean.slice(0, 4);
  return 'Total';
}

export function formatPeriodLabelReadable(bucket: string, grain: 'summary' | 'day' | 'month' | 'year'): string {
  if (grain === 'month' && /^\d{4}-\d{2}$/.test(bucket)) {
    const [y, m] = bucket.split('-');
    const bulanNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${bulanNames[Number(m) - 1] || m} ${y}`;
  }
  return bucket;
}

const BULAN_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export interface GlobalPeriodBucketInfo {
  key: string;
  label: string;
  tooltipTitle: string;
}

export function getGlobalPeriodBucketInfo(
  dateStr: string,
  grain: GlobalPeriodGrain
): GlobalPeriodBucketInfo {
  const clean = normalizeDateStr(dateStr);
  if (!clean || !/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return {
      key: '__NO_DATE__',
      label: 'Tanpa Tgl',
      tooltipTitle: 'Tanpa Tanggal',
    };
  }

  const [year, month, day] = clean.split('-').map(Number);
  const pad2 = (n: number) => String(n).padStart(2, '0');

  if (grain === 'day') {
    return {
      key: clean,
      label: `${pad2(day)} ${BULAN_SHORT_ID[month - 1]} ${String(year).slice(-2)}`,
      tooltipTitle: `${pad2(day)} ${BULAN_FULL_ID[month - 1]} ${year}`,
    };
  }

  if (grain === 'week') {
    const dt = new Date(Date.UTC(year, month - 1, day));
    const dow = (dt.getUTCDay() + 6) % 7;
    const start = new Date(Date.UTC(year, month - 1, day - dow));
    const end = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 6)
    );
    const thu = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 3)
    );
    const isoYearStart = new Date(Date.UTC(thu.getUTCFullYear(), 0, 1));
    const isoWeek = Math.ceil(
      ((thu.getTime() - isoYearStart.getTime()) / 86400000 + 1) / 7
    );

    const sY = start.getUTCFullYear();
    const sM = start.getUTCMonth();
    const sD = start.getUTCDate();
    const eY = end.getUTCFullYear();
    const eM = end.getUTCMonth();
    const eD = end.getUTCDate();

    const key = `${sY}-${pad2(sM + 1)}-${pad2(sD)}`;
    let shortRange = '';
    if (sY === eY && sM === eM) {
      shortRange = `${pad2(sD)}–${pad2(eD)} ${BULAN_SHORT_ID[sM]} ${String(sY).slice(-2)}`;
    } else if (sY === eY) {
      shortRange = `${pad2(sD)} ${BULAN_SHORT_ID[sM]}–${pad2(eD)} ${BULAN_SHORT_ID[eM]} ${String(eY).slice(-2)}`;
    } else {
      shortRange = `${pad2(sD)} ${BULAN_SHORT_ID[sM]} ${String(sY).slice(-2)}–${pad2(eD)} ${BULAN_SHORT_ID[eM]} ${String(eY).slice(-2)}`;
    }

    const fullRange =
      sY === eY && sM === eM
        ? `${pad2(sD)}–${pad2(eD)} ${BULAN_FULL_ID[sM]} ${sY}`
        : `${pad2(sD)} ${BULAN_SHORT_ID[sM]} ${sY}–${pad2(eD)} ${BULAN_SHORT_ID[eM]} ${eY}`;

    return {
      key,
      label: shortRange,
      tooltipTitle: `Minggu ke-${isoWeek} (${fullRange})`,
    };
  }

  if (grain === 'month') {
    return {
      key: `${year}-${pad2(month)}`,
      label: `${BULAN_SHORT_ID[month - 1]} ${year}`,
      tooltipTitle: `${BULAN_FULL_ID[month - 1]} ${year}`,
    };
  }

  if (grain === 'quarter') {
    const q = Math.floor((month - 1) / 3) + 1;
    const roman = ['I', 'II', 'III', 'IV'][q - 1];
    const rangeDesc = ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Okt–Des'][q - 1];
    return {
      key: `${year}-Q${q}`,
      label: `TW ${roman} ${year}`,
      tooltipTitle: `Triwulan ${roman} (${rangeDesc}) ${year}`,
    };
  }

  if (grain === 'semester') {
    const s = month <= 6 ? 1 : 2;
    const rangeDesc = s === 1 ? 'Jan–Jun' : 'Jul–Des';
    return {
      key: `${year}-S${s}`,
      label: `Sem ${s} ${year}`,
      tooltipTitle: `Semester ${s} (${rangeDesc}) ${year}`,
    };
  }

  return {
    key: String(year),
    label: String(year),
    tooltipTitle: `Tahun ${year}`,
  };
}

export type PiutangStatus = 'belum lunas' | 'sudah bayar belum lunas';

export interface PiutangClassification {
  isPiutang: boolean;
  statusPiutang: PiutangStatus | null;
  piutangNominal: number;
  hasSts: boolean;
  hasTglBayar: boolean;
  hasBank: boolean;
}

export function hasFieldValue(val: unknown): boolean {
  const str = String(val ?? '').trim();
  if (!str) return false;
  const lower = str.toLowerCase();
  return str !== '-' && lower !== 'null' && lower !== 'undefined' && lower !== 'n/a';
}

export function classifyPiutang(row: Partial<ClaimRecord>): PiutangClassification {
  const hasSts = hasFieldValue(row['no sts']);
  const hasTglBayar = hasFieldValue(row['tgl pembayaran/rekening koran']);
  const hasBank = hasFieldValue(row['NAMA BANK']);

  const total = Number(row.TOTAL) || 0;
  const bayar = Number(row['Total Pembayaran']) || 0;
  const hasExplicitSelisih =
    row.Selisih !== undefined && row.Selisih !== null && String(row.Selisih).trim() !== '';
  const selisih = hasExplicitSelisih ? Number(row.Selisih) || 0 : total - bayar;

  // Logika 1: Transaksi yang tidak mempunyai nomor STS, tanggal pembayaran, dan bank
  // masuk dalam piutang dengan keterangan "belum lunas".
  if (!hasSts && !hasTglBayar && !hasBank) {
    return {
      isPiutang: true,
      statusPiutang: 'belum lunas',
      piutangNominal: selisih > 0 ? selisih : Math.max(0, total - bayar),
      hasSts,
      hasTglBayar,
      hasBank,
    };
  }

  // Logika 2: Transaksi yang mempunyai nomor STS, tanggal pembayaran, bank, dan selisih
  // menjadi bagian dari piutang dengan keterangan "sudah bayar belum lunas".
  if (hasSts && hasTglBayar && hasBank && selisih > 0) {
    return {
      isPiutang: true,
      statusPiutang: 'sudah bayar belum lunas',
      piutangNominal: selisih,
      hasSts,
      hasTglBayar,
      hasBank,
    };
  }

  // Fallback jika sebagian data pembayaran (STS / Tgl / Bank) belum lengkap dan masih ada selisih tagihan
  if ((!hasSts || !hasTglBayar || !hasBank) && selisih > 0) {
    return {
      isPiutang: true,
      statusPiutang: 'belum lunas',
      piutangNominal: selisih,
      hasSts,
      hasTglBayar,
      hasBank,
    };
  }

  return {
    isPiutang: false,
    statusPiutang: null,
    piutangNominal: 0,
    hasSts,
    hasTglBayar,
    hasBank,
  };
}

export function deriveStatusKet(row: Partial<ClaimRecord>): string {
  const piutang = classifyPiutang(row);
  if (piutang.isPiutang && piutang.statusPiutang) {
    return piutang.statusPiutang;
  }
  const total = Number(row.TOTAL) || 0;
  const bayar = Number(row['Total Pembayaran']) || 0;
  const selisih =
    row.Selisih !== undefined && row.Selisih !== null && String(row.Selisih).trim() !== ''
      ? Number(row.Selisih) || 0
      : total - bayar;
  if (selisih < 0) return 'lebih bayar';
  if (selisih === 0 && total > 0) return 'Lunas';
  return 'belum lunas';
}

export const DEFAULT_SIGNATORY_ITEMS: SignatoryItem[] = [
  {
    id: 'sig_default_plh_ronald',
    label: 'dr. Ronald Jan Palenteng, Sp.An.TI-FCTA (Plh. Direktur)',
    jabatan: 'Plh. Direktur',
    subJabatan: 'Kepala Bidang Pelayanan',
    nama: 'dr. Ronald Jan Palenteng, Sp.An.TI-FCTA',
    nip: '198101202009031005',
  },
];

export function normalizeSignatoryRows(rows: Record<string, unknown>[]): SignatoryItem[] {
  const result: SignatoryItem[] = [];
  const seen = new Set<string>();

  // Handle sheets where row 1 is a title/banner and the actual column headers sit in row 2..4
  let workingRows = rows;
  if (rows.length >= 2) {
    const firstKeys = Object.keys(rows[0] || {});
    const firstKeysHaveKnownHeader = firstKeys.some((k) =>
      /^(no\.?|nama(\s+pejabat|\s+penanda\s*tangan|\s+lengkap)?|pejabat|jabatan(\s*[12])?|tugas(\s+tambahan|\s+pokok)?|nip|no\.?\s*nip|label|pilihan|pilih\s+penanda\s*tangan)$/i.test(
        k.trim()
      )
    );

    if (!firstKeysHaveKnownHeader) {
      const headerRowIdx = rows.slice(0, 4).findIndex((candidate) => {
        const vals = Object.values(candidate || {}).map((v) => String(v ?? '').trim());
        const matchedHeaderCount = vals.filter((v) =>
          /^(no\.?|nama(\s+pejabat|\s+penanda\s*tangan|\s+lengkap)?|pejabat|jabatan(\s*[12])?|tugas(\s+tambahan|\s+pokok)?|nip|no\.?\s*nip|label|pilihan|pilih\s+penanda\s*tangan)$/i.test(
            v
          )
        ).length;
        return matchedHeaderCount >= 2;
      });

      if (headerRowIdx >= 0) {
        const headerRow = rows[headerRowIdx];
        const colEntries = Object.entries(headerRow).map(([origKey, headerVal], idx) => ({
          origKey,
          headerName: String(headerVal ?? '').trim() || `COL_${idx}`,
        }));
        workingRows = rows.slice(headerRowIdx + 1).map((r) => {
          const remapped: Record<string, unknown> = {};
          colEntries.forEach(({ origKey, headerName }) => {
            remapped[headerName] = r[origKey];
          });
          return remapped;
        });
      }
    }
  }

  const getCI = (row: Record<string, unknown>, keys: string[]): string => {
    for (const k of keys) {
      const v = row[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        return String(v).trim();
      }
    }
    const lowerMap = new Map<string, unknown>();
    Object.entries(row).forEach(([k, v]) => {
      lowerMap.set(k.trim().toLowerCase(), v);
    });
    for (const k of keys) {
      const v = lowerMap.get(k.trim().toLowerCase());
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        return String(v).trim();
      }
    }
    return '';
  };

  const cleanEmptyDash = (val: string): string => {
    const t = val.trim();
    if (!t || t === '-' || /^null$/i.test(t) || /^undefined$/i.test(t)) return '';
    return t;
  };

  workingRows.forEach((row, idx) => {
    if (!row || typeof row !== 'object') return;

    let label = cleanEmptyDash(
      getCI(row, [
        'PILIH PENANDA TANGAN',
        'PILIHAN',
        'LABEL',
        'TAMPILAN',
        'OPSI',
        'DISPLAY',
      ])
    );
    let nama = cleanEmptyDash(
      getCI(row, [
        'NAMA PENANDA TANGAN',
        'NAMA PEJABAT',
        'NAMA_PEJABAT',
        'NAMA',
        'PEJABAT',
        'PENANDA TANGAN',
        'PENANDATANGAN',
        'NAMA LENGKAP',
      ])
    );
    let rawTugas = cleanEmptyDash(
      getCI(row, [
        'TUGAS',
        'TUGAS TAMBAHAN',
        'TUGAS POKOK',
        'TUGAS JABATAN',
        'KETERANGAN TUGAS',
        'JABATAN/TUGAS',
        'ATAS NAMA',
        'STATUS JABATAN',
      ])
    );
    let rawJabatan = cleanEmptyDash(
      getCI(row, [
        'JABATAN',
        'JABATAN DEFINITIF',
        'JABATAN UTAMA',
        'JABATAN PENANDA TANGAN',
        'JABATAN TTD',
        'JABATAN 1',
        'JABATAN 2',
        'SUB JABATAN',
        'SUB_JABATAN',
        'BIDANG',
        'UNIT',
        'KETERANGAN JABATAN',
        'POSISI',
        'TITLE',
        'KETERANGAN',
      ])
    );
    let nip = cleanEmptyDash(getCI(row, ['NIP', 'NO NIP', 'NO. NIP', 'NIP/NRP', 'NRP']));

    // Fallback: inspect positional values if sheet had non-standard column headers
    if (!nama && !label) {
      const vals = Object.values(row)
        .map((v) => String(v ?? '').trim())
        .filter((v) => v && v !== '-' && !/^\d{1,3}$/.test(v));
      if (vals.length >= 1) {
        nama = vals[0];
        const remaining = vals.slice(1);
        const nipIdx = remaining.findIndex((v) => /\d{8,}/.test(v.replace(/\s+/g, '')));
        if (nipIdx >= 0) {
          nip = remaining[nipIdx];
          remaining.splice(nipIdx, 1);
        }
        if (!rawTugas && remaining.length >= 1) rawTugas = remaining[0];
        if (!rawJabatan && remaining.length >= 2) rawJabatan = remaining[1];
      }
    }

    // Extract "Nama (Tugas/Jabatan)" if present in label/nama when both are missing
    if (!nama && label) {
      const m = label.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (m) {
        nama = m[1].trim();
        if (!rawTugas && !rawJabatan) rawTugas = m[2].trim();
      } else {
        nama = label;
      }
    } else if (nama && !rawTugas && !rawJabatan) {
      const m = nama.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (m) {
        if (!label) label = nama;
        nama = m[1].trim();
        rawTugas = m[2].trim();
      }
    }

    // Clean any "NIP." prefix in NIP field
    nip = nip.replace(/^NIP\.?\s*/i, '').trim();

    if (
      !nama ||
      /^(nama|nama pejabat|nama penanda tangan|pejabat|no)$/i.test(nama.trim())
    ) {
      return;
    }

    // Order on official letter:
    // Line 1 (above, bold) = TUGAS (e.g. "Plh. Direktur"), fallback to JABATAN if TUGAS empty
    // Line 2 (below)       = JABATAN (e.g. "Wakil Direktur Keuangan")
    let line1 = rawTugas || rawJabatan || 'Pejabat Penanda Tangan';
    let line2 = rawTugas && rawJabatan ? rawJabatan : '';

    // Avoid duplicating identical Tugas and Jabatan text
    if (
      line1 &&
      line2 &&
      line1.trim().toLowerCase() === line2.trim().toLowerCase()
    ) {
      line2 = '';
    }

    if (!label) {
      label = line1 ? `${nama} (${line1})` : nama;
    }

    const dedupeKey = `${nama.toUpperCase()}||${line1.toUpperCase()}||${line2.toUpperCase()}||${nip.toUpperCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    result.push({
      id: `sig_sheet_${idx}_${nama.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}`,
      label,
      jabatan: line1,
      ...(line2 ? { subJabatan: line2 } : {}),
      nama,
      ...(nip ? { nip } : {}),
    });
  });

  return result;
}


