import * as XLSX from 'xlsx';
import type {
  ClaimRecord,
  JaminanSubpendapatanItem,
  PenjaminTarget,
  SignatoryItem,
} from '../types/claim';
import {
  deriveStatusKet,
  normalizeDateStr,
  normalizeSignatoryRows,
} from '../data/initialData';

export interface ParsedPenjaminImport {
  penjamin: string;
  nominal: number;
  periode: string;
}

export interface ParsedWorkbookResult {
  claimRows: ClaimRecord[];
  penjaminEntries: ParsedPenjaminImport[];
  subKategoriEntries: string[];
  jaminanSubpendapatanEntries: JaminanSubpendapatanItem[];
  tandaTanganEntries: SignatoryItem[];
}

export function downloadClaimAndPenjaminTemplate(
  penjaminOptions: string[],
  targets: PenjaminTarget[]
): void {
  const sampleClaimRows = [
    {
      NO: '1',
      'SUB DATA': 'BPJS',
      ADMISSION_DATE: '2026-01-10',
      DISCHARGE_DATE: '2026-01-12',
      NAMA: 'CONTOH PASIEN LUNAS',
      MRN: '440001',
      'Jenis pelayanan': 'RANAP',
      'JASA RSU': 5000000,
      'JASA PELAYANAN': 2500000,
      RFS: 1500000,
      GIZI: 200000,
      DMK: 10000,
      TOTAL: 9210000,
      perusahaan: 'BPJS',
      'Bulan tagihan': 'Januari',
      'no invoice': '10',
      'no sts': '315',
      'tgl pembayaran/rekening koran': '2026-02-15',
      'NAMA BANK': 'BRI',
      'Total Pembayaran': 9210000,
      Selisih: 0,
      KET: 'Lunas',
    },
    {
      NO: '2',
      'SUB DATA': 'PENDAPATAN ASURANSI MANDIRI INHEALTH',
      ADMISSION_DATE: '2026-01-14',
      DISCHARGE_DATE: '2026-01-15',
      NAMA: 'CONTOH PIUTANG BELUM LUNAS',
      MRN: '440002',
      'Jenis pelayanan': 'RAJAL',
      'JASA RSU': 3000000,
      'JASA PELAYANAN': 1500000,
      RFS: 500000,
      GIZI: 0,
      DMK: 10000,
      TOTAL: 5010000,
      perusahaan: 'MANDIRI INHEALTH',
      'Bulan tagihan': 'Januari',
      'no invoice': '11',
      'no sts': '',
      'tgl pembayaran/rekening koran': '',
      'NAMA BANK': '',
      'Total Pembayaran': 0,
      Selisih: 5010000,
      KET: 'belum lunas',
    },
    {
      NO: '3',
      'SUB DATA': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )',
      ADMISSION_DATE: '2026-01-18',
      DISCHARGE_DATE: '2026-01-20',
      NAMA: 'CONTOH SUDAH BAYAR BELUM LUNAS',
      MRN: '440003',
      'Jenis pelayanan': 'RANAP',
      'JASA RSU': 6000000,
      'JASA PELAYANAN': 3000000,
      RFS: 1000000,
      GIZI: 200000,
      DMK: 10000,
      TOTAL: 10210000,
      perusahaan: 'TC',
      'Bulan tagihan': 'Januari',
      'no invoice': '12',
      'no sts': '320',
      'tgl pembayaran/rekening koran': '2026-02-20',
      'NAMA BANK': 'BPD',
      'Total Pembayaran': 8000000,
      Selisih: 2210000,
      KET: 'sudah bayar belum lunas',
    },
  ];

  const targetByPenjamin = new Map<string, PenjaminTarget>();
  targets.forEach((t) => {
    targetByPenjamin.set(t.penjamin.trim().toUpperCase(), t);
  });

  const mergedPenjamins = [
    ...new Set([
      ...penjaminOptions.map((p) => p.trim().toUpperCase()).filter(Boolean),
      'MANDIRI INHEALTH',
    ]),
  ];

  const penjaminRows = mergedPenjamins.map((p) => {
    const existingTarget = targetByPenjamin.get(p);
    return {
      'NAMA PENJAMIN': p,
      'TARGET NOMINAL': existingTarget ? Number(existingTarget.nominal) || 0 : 0,
      'PERIODE TARGET': existingTarget?.periode || 'Target Tahun 2026',
    };
  });

  const guideRows = [
    {
      BAGIAN: 'Sheet "data 1" - Sub Pendapatan (SUB DATA)',
      ATURAN:
        'Isi kolom SUB DATA sesuai kategori pendapatan (contoh: BPJS, PENDAPATAN ASURANSI MANDIRI INHEALTH). Nilai baru otomatis muncul pada filter Sub Pendapatan di Dashboard.',
    },
    {
      BAGIAN: 'Sheet "data 1" - Penjamin / Perusahaan (perusahaan)',
      ATURAN:
        'Isi kolom perusahaan dengan nama penjamin (contoh: BPJS, TC, JASARAHARJA, MANDIRI INHEALTH). Nama penjamin baru otomatis terdaftar saat Excel diunggah.',
    },
    {
      BAGIAN: 'Monitoring Piutang - Status "belum lunas"',
      ATURAN:
        'Kosongkan kolom "no sts", "tgl pembayaran/rekening koran", dan "NAMA BANK" jika transaksi belum memiliki setoran STS/pembayaran.',
    },
    {
      BAGIAN: 'Monitoring Piutang - Status "sudah bayar belum lunas"',
      ATURAN:
        'Isi "no sts", "tgl pembayaran/rekening koran", dan "NAMA BANK", serta pastikan kolom "Selisih" bernilai > 0 (TOTAL - Total Pembayaran > 0).',
    },
    {
      BAGIAN: 'Sheet "penjamin" - Master Penjamin & Target',
      ATURAN:
        'Tambahkan baris baru pada kolom NAMA PENJAMIN untuk mendaftarkan penjamin baru sekaligus mengatur TARGET NOMINAL dan PERIODE TARGET.',
    },
  ];

  const wb = XLSX.utils.book_new();

  const wsData = XLSX.utils.json_to_sheet(sampleClaimRows);
  wsData['!cols'] = [
    { wch: 6 },
    { wch: 44 },
    { wch: 15 },
    { wch: 15 },
    { wch: 30 },
    { wch: 12 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 15 },
    { wch: 22 },
    { wch: 15 },
    { wch: 12 },
    { wch: 12 },
    { wch: 24 },
    { wch: 14 },
    { wch: 18 },
    { wch: 15 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsData, 'data 1');

  const wsPenjamin = XLSX.utils.json_to_sheet(penjaminRows);
  wsPenjamin['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, wsPenjamin, 'penjamin');

  const jaminanSubRows = [
    {
      PENJAMIN: 'BPJS',
      'SUB KATAGORI': 'BPJS',
    },
    {
      PENJAMIN: 'TC',
      'SUB KATAGORI': 'PENDAPATAN JAMINAN SOSIAL KETENAGAKERJAAN ( TRAUMA CENTER )',
    },
    {
      PENJAMIN: 'MANDIRI INHEALTH',
      'SUB KATAGORI': 'PENDAPATAN ASURANSI MANDIRI INHEALTH',
    },
  ];
  const wsJaminanSub = XLSX.utils.json_to_sheet(jaminanSubRows);
  wsJaminanSub['!cols'] = [{ wch: 28 }, { wch: 56 }];
  XLSX.utils.book_append_sheet(wb, wsJaminanSub, 'JAMINAN_SUBPENDAPATAN');

  const tandaTanganRows = [
    {
      LABEL: 'dr. Ronald Jan Palenteng, Sp.An.TI-FCTA (Plh. Direktur)',
      NAMA: 'dr. Ronald Jan Palenteng, Sp.An.TI-FCTA',
      TUGAS: 'Plh. Direktur',
      JABATAN: 'Kepala Bidang Pelayanan',
      NIP: '198101202009031005',
    },
  ];
  const wsTandaTangan = XLSX.utils.json_to_sheet(tandaTanganRows);
  wsTandaTangan['!cols'] = [
    { wch: 48 },
    { wch: 24 },
    { wch: 28 },
    { wch: 38 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTandaTangan, 'TANDA TANGAN');

  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 42 }, { wch: 95 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'panduan');

  XLSX.writeFile(wb, 'Template_Klaim_Penjamin_RSUD_Jusuf_SK.xlsx');
}

function getStringField(
  row: Record<string, unknown>,
  candidates: string[]
): string {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  const normalizedMap = new Map<string, unknown>();
  Object.entries(row).forEach(([k, v]) => {
    normalizedMap.set(k.trim().toLowerCase(), v);
  });
  for (const key of candidates) {
    const val = normalizedMap.get(key.trim().toLowerCase());
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

export function parseUploadedWorkbook(buffer: ArrayBuffer): ParsedWorkbookResult {
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });

  const sheetNamesLower = new Map<string, string>();
  workbook.SheetNames.forEach((name) => {
    sheetNamesLower.set(name.trim().toLowerCase(), name);
  });

  // 1. Parse Penjamin sheet if present, or detect if first sheet is a penjamin-only file
  const penjaminSheetName =
    sheetNamesLower.get('penjamin') ||
    sheetNamesLower.get('master penjamin') ||
    sheetNamesLower.get('daftar penjamin');

  const penjaminEntries: ParsedPenjaminImport[] = [];
  const subKategoriEntries: string[] = [];
  const jaminanSubpendapatanEntries: JaminanSubpendapatanItem[] = [];

  const parsePenjaminRows = (rows: Record<string, unknown>[], isJaminanSheet = false) => {
    rows.forEach((r) => {
      const name = getStringField(r, [
        'NAMA PENJAMIN',
        'NAMA PENJAMIN / PERUSAHAAN',
        'PENJAMIN',
        'JAMINAN',
        'PERUSAHAAN',
        'perusahaan',
      ]).toUpperCase();
      if (name && name !== '-') {
        const rawNominal = getStringField(r, [
          'TARGET NOMINAL',
          'TARGET NOMINAL (RP)',
          'TARGET',
          'NOMINAL',
        ]);
        const nominal = Number(rawNominal.replace(/[^\d.-]/g, '')) || 0;
        const periode =
          getStringField(r, ['PERIODE TARGET', 'PERIODE', 'KETERANGAN']) ||
          'Target Tahun 2026';
        penjaminEntries.push({ penjamin: name, nominal, periode });
      }
      const subKat = getStringField(r, [
        'SUB KATAGORI',
        'SUB KATEGORI',
        'SUB PENDAPATAN',
        'SUB_PENDAPATAN',
        'KATEGORI PENDAPATAN',
        'SUB DATA',
      ]);
      if (subKat && subKat !== '-') {
        subKategoriEntries.push(subKat);
      }
      if (isJaminanSheet && ((name && name !== '-') || (subKat && subKat !== '-'))) {
        const jenisPelayanan = getStringField(r, ['JENIS PELAYANAN', 'LAYANAN']).toUpperCase();
        const namaBank = getStringField(r, ['NAMA BANK', 'BANK']).toUpperCase();
        jaminanSubpendapatanEntries.push({
          penjamin: name && name !== '-' ? name : '',
          subKategori: subKat && subKat !== '-' ? subKat : '',
          ...(jenisPelayanan ? { jenisPelayanan } : {}),
          ...(namaBank ? { namaBank } : {}),
        });
      }
    });
  };

  if (penjaminSheetName) {
    const pSheet = workbook.Sheets[penjaminSheetName];
    const pRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(pSheet, {
      defval: '',
    });
    parsePenjaminRows(pRows, false);
  }

  const jaminanSubSheetName =
    sheetNamesLower.get('jaminan_subpendapatan') ||
    sheetNamesLower.get('jaminan subpendapatan');
  if (jaminanSubSheetName) {
    const jsSheet = workbook.Sheets[jaminanSubSheetName];
    const jsRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(jsSheet, {
      defval: '',
    });
    parsePenjaminRows(jsRows, true);
  }

  const tandaTanganSheetName =
    sheetNamesLower.get('tanda tangan') ||
    sheetNamesLower.get('tanda_tangan') ||
    sheetNamesLower.get('penanda tangan');
  let tandaTanganEntries: SignatoryItem[] = [];
  if (tandaTanganSheetName) {
    const ttSheet = workbook.Sheets[tandaTanganSheetName];
    const ttRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ttSheet, {
      defval: '',
    });
    tandaTanganEntries = normalizeSignatoryRows(ttRows);
  }

  // 2. Parse Claim sheet ('data 1' or first non-guide/non-penjamin/non-signatory sheet)
  const explicitDataSheet = sheetNamesLower.get('data 1');
  const fallbackSheet = workbook.SheetNames.find((name) => {
    const lower = name.trim().toLowerCase();
    return (
      lower !== 'panduan' &&
      lower !== 'invoice' &&
      lower !== penjaminSheetName?.trim().toLowerCase() &&
      lower !== jaminanSubSheetName?.trim().toLowerCase() &&
      lower !== tandaTanganSheetName?.trim().toLowerCase()
    );
  });
  const dataSheetName = explicitDataSheet || fallbackSheet;

  const claimRows: ClaimRecord[] = [];
  if (dataSheetName) {
    const sheet = workbook.Sheets[dataSheetName];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });

    // Check if user uploaded a single-sheet Penjamin/JAMINAN_SUBPENDAPATAN file without 'data 1'
    const looksLikePenjaminOnly =
      !explicitDataSheet &&
      !penjaminSheetName &&
      !jaminanSubSheetName &&
      jsonRows.length > 0 &&
      jsonRows.some(
        (r) =>
          Boolean(
            getStringField(r, [
              'NAMA PENJAMIN',
              'NAMA PENJAMIN / PERUSAHAAN',
              'PENJAMIN',
              'SUB KATAGORI',
            ])
          ) && !r.NAMA
      );

    if (looksLikePenjaminOnly) {
      parsePenjaminRows(jsonRows);
    } else {
      jsonRows
        .filter((r) => r.NAMA || r.MRN || Number(r.TOTAL) > 0)
        .forEach((r, idx) => {
          const jasaRsu = Number(r['JASA RSU']) || 0;
          const jasaPel = Number(r['JASA PELAYANAN']) || 0;
          const rfs = Number(r.RFS) || 0;
          const gizi = Number(r.GIZI) || 0;
          const dmk = Number(r.DMK) || 0;
          const total = Number(r.TOTAL) || jasaRsu + jasaPel + rfs + gizi + dmk;
          const bayar = Number(r['Total Pembayaran']) || 0;
          const selisih =
            r.Selisih !== '' && r.Selisih !== undefined
              ? Number(r.Selisih)
              : total - bayar;

          const noSts = String(r['no sts'] ?? '').trim();
          const tglBayar = normalizeDateStr(r['tgl pembayaran/rekening koran']);
          const namaBank = String(r['NAMA BANK'] ?? '').trim();
          const derivedKet = deriveStatusKet({
            TOTAL: total,
            'Total Pembayaran': bayar,
            Selisih: selisih,
            'no sts': noSts,
            'tgl pembayaran/rekening koran': tglBayar,
            'NAMA BANK': namaBank,
          });

          claimRows.push({
            NO: String(r.NO || idx + 1),
            'SUB DATA': String(r['SUB DATA'] || '-').trim(),
            ADMISSION_DATE: normalizeDateStr(r.ADMISSION_DATE) || '-',
            DISCHARGE_DATE: normalizeDateStr(r.DISCHARGE_DATE) || '-',
            NAMA: String(r.NAMA || '-').trim(),
            MRN: String(r.MRN || '-').trim(),
            'Jenis pelayanan': String(r['Jenis pelayanan'] || 'LAIN LAIN').trim(),
            'JASA RSU': jasaRsu,
            'JASA PELAYANAN': jasaPel,
            RFS: rfs,
            GIZI: gizi,
            DMK: dmk,
            TOTAL: total,
            perusahaan: String(r.perusahaan || '-').trim(),
            'Bulan tagihan': String(r['Bulan tagihan'] || 'April').trim(),
            'no invoice': String(r['no invoice'] || '-').trim(),
            'no sts': noSts,
            'tgl pembayaran/rekening koran': tglBayar,
            'NAMA BANK': namaBank,
            'Total Pembayaran': bayar,
            Selisih: selisih,
            KET: String(r.KET || '').trim() || derivedKet,
          });
        });
    }
  }

  return {
    claimRows,
    penjaminEntries,
    subKategoriEntries,
    jaminanSubpendapatanEntries,
    tandaTanganEntries,
  };
}
