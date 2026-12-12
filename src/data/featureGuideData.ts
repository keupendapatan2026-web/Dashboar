export interface GuideFeatureRow {
  fitur: string;
  fungsi: string;
  caraPakai: string;
}

export interface GuideSection {
  id: string;
  nomor: string;
  judul: string;
  ringkasan: string;
  poinUtama: string[];
  tabelHeader: [string, string, string];
  tabelBaris: GuideFeatureRow[];
}

export const GUIDE_METADATA = {
  judulDokumen: 'Panduan Lengkap Fitur Aplikasi',
  subJudul: 'Sistem Monitoring Pendapatan, Klaim & Rekonsiliasi BLUD',
  instansi: 'RSUD dr. H. Jusuf SK — Provinsi Kalimantan Utara',
  versi: 'Edisi Desember 2026',
};

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'dashboard-kpi',
    nomor: '01',
    judul: 'Dashboard Utama, KPI & Insight Keuangan',
    ringkasan:
      'Halaman utama menyajikan ringkasan kondisi tagihan, pembayaran masuk rekening, piutang aktif, capaian target penjamin, serta analisis otomatis yang langsung menyesuaikan kombinasi filter.',
    poinUtama: [
      '4 Kartu KPI interaktif yang sekaligus berfungsi sebagai pintasan filter atau navigasi cepat.',
      'Widget Progres Realisasi vs Target per Penjamin dengan indikator warna capaian (>= 100% hijau, >= 70% kuning, < 70% biru).',
      'Panel Analisis Singkat & Insight Keuangan otomatis menghitung tingkat kolektibilitas, kontributor penjamin terbesar, komponen tarif dominan, dan total piutang aktif.',
    ],
    tabelHeader: ['Komponen KPI / Panel', 'Rumus / Sumber Data', 'Aksi Interaktif'],
    tabelBaris: [
      {
        fitur: 'Total Tagihan (Bruto)',
        fungsi: 'Akumulasi kolom TOTAL (Jasa RSU + Jasa Pelayanan + RFS + Gizi + DMK) dari data terfilter.',
        caraPakai: 'Klik kartu untuk mereset filter status pembayaran menjadi semua status.',
      },
      {
        fitur: 'Total Pembayaran (Terbayar)',
        fungsi: 'Akumulasi Total Pembayaran dan persentase kolektibilitas (Terbayar / Tagihan x 100%).',
        caraPakai: 'Klik kartu untuk menyaring cepat transaksi berstatus Lunas.',
      },
      {
        fitur: 'Total Piutang Aktif',
        fungsi: 'Akumulasi nominal piutang dari transaksi belum lunas dan sudah bayar belum lunas.',
        caraPakai: 'Klik kartu untuk langsung membuka tab Monitoring Piutang.',
      },
      {
        fitur: 'Capaian Target Penjamin',
        fungsi: 'Perbandingan realisasi tagihan terhadap total target penjamin (menyesuaikan filter Penjamin).',
        caraPakai: 'Klik kartu untuk menuju halaman Penjamin & Target.',
      },
    ],
  },
  {
    id: 'filter-realtime',
    nomor: '02',
    judul: 'Filter Multi-Select Real-Time & Rentang Tanggal',
    ringkasan:
      'Seluruh grafik, KPI, insight, dan tabel data merespons penyaringan secara langsung tanpa memuat ulang halaman.',
    poinUtama: [
      'Pencarian teks cepat untuk Nama Pasien, No. RM (MRN), No. Invoice, maupun Sub Pendapatan.',
      '6 dropdown multi-select dilengkapi kotak pencarian internal, Pilih Semua, dan Hapus Pilihan.',
      'Pencocokan filter Penjamin dan Sub Pendapatan bersifat case-insensitive agar data dari Google Sheets dan Excel selalu konsisten.',
    ],
    tabelHeader: ['Jenis Filter', 'Sumber Pilihan Otomatis', 'Keterangan Penggunaan'],
    tabelBaris: [
      {
        fitur: 'Sub Pendapatan (SUB DATA)',
        fungsi: 'Data transaksi (SUB DATA) + kolom SUB KATAGORI dari sheet JAMINAN_SUBPENDAPATAN / Excel.',
        caraPakai: 'Pilih satu atau beberapa kategori pendapatan sekaligus untuk evaluasi per pos pendapatan.',
      },
      {
        fitur: 'Penjamin / Perusahaan',
        fungsi: 'Data transaksi (perusahaan) + Target + Master Penjamin + kolom PENJAMIN dari sheet JAMINAN_SUBPENDAPATAN.',
        caraPakai: 'Mendukung filter gabungan beberapa perusahaan/penjamin (BPJS, TC, Jasaraharja, Asuransi lain).',
      },
      {
        fitur: 'Layanan, Status, Bank & No. STS',
        fungsi: 'Jenis pelayanan (RAJAL/RANAP/LAIN LAIN), status bayar (KET), bank penerima, dan nomor STS.',
        caraPakai: 'Gunakan untuk audit setoran per bank atau melacak nomor STS tertentu.',
      },
      {
        fitur: 'Basis Filter Tanggal & Preset',
        fungsi: 'Dapat memilih Tgl Pelayanan (ADMISSION_DATE) atau Tgl Pembayaran / Rekening Koran.',
        caraPakai: 'Tersedia tombol Preset Periode cepat serta tombol Reset Filter untuk kembali ke tampilan awal.',
      },
    ],
  },
  {
    id: 'grafik-analitik',
    nomor: '03',
    judul: 'Visualisasi 2 Grafik Analitik Interaktif',
    ringkasan:
      'Menampilkan perbandingan tagihan vs pembayaran per jaminan/layanan serta tren Pendapatan & Piutang Global lintas periode yang responsif untuk mode terang maupun gelap.',
    poinUtama: [
      'Grafik Pendapatan per Jaminan / Layanan dapat diubah sumbu pengelompokannya beserta agregasi Total, Harian, Bulanan, dan Tahunan.',
      'Grafik Pendapatan & Piutang Global dilengkapi slicer periode lengkap: Per Hari, Per Minggu, Per Bulan, Per Triwulan, Per Semester, dan Per Tahun.',
      'Tooltip menampilkan nominal Rupiah lengkap, jumlah transaksi, tingkat kolektibilitas, dan rasio piutang secara presisi.',
    ],
    tabelHeader: ['Grafik', 'Jenis Visualisasi', 'Pengaturan yang Tersedia'],
    tabelBaris: [
      {
        fitur: 'Pendapatan Berdasarkan Jaminan / Layanan',
        fungsi: 'Bar Chart (Agregat Tagihan vs Terbayar) atau Stacked Bar Chart (Tren Waktu).',
        caraPakai: 'Pilih kategori (Jaminan/Layanan), interval (Agregat/Tanggal/Bulan/Tahun), dan basis tanggal.',
      },
      {
        fitur: 'Pendapatan & Piutang Global',
        fungsi: 'Grouped Bar Chart yang membandingkan Pendapatan (Tagihan), Terbayar (Realisasi), dan Piutang Aktif secara global.',
        caraPakai: 'Gunakan slicer Per Hari / Per Minggu / Per Bulan / Per Triwulan / Per Semester / Per Tahun serta pilih basis tanggal.',
      },
    ],
  },
  {
    id: 'tab-eksplorasi',
    nomor: '04',
    judul: 'Tab Data: Transaksi, Monitoring Piutang & Dokumen STS',
    ringkasan:
      'Bagian penjelajah data menyediakan tiga tab terpadu untuk melihat rincian berkas pasien, mengaudit piutang sesuai aturan keuangan BLUD, dan mencetak dokumen resmi STS.',
    poinUtama: [
      'Monitoring Piutang menerapkan 2 logika klasifikasi otomatis: "belum lunas" dan "sudah bayar belum lunas".',
      'Klik baris pada tabel Transaksi atau Monitoring Piutang untuk membuka modal rincian lengkap beserta aksi Edit & Hapus.',
      'Tab STS otomatis menyusun Surat Tanda Setoran (STS) lengkap dengan terbilang Rupiah dan siap cetak.',
    ],
    tabelHeader: ['Tab / Logika', 'Aturan & Isi Tampilan', 'Manfaat Operasional'],
    tabelBaris: [
      {
        fitur: 'Ringkasan & Rincian Transaksi',
        fungsi: 'Tabel semua transaksi terfilter dengan sorting kolom, pilihan jumlah baris (15/30/50/100), dan paginasi.',
        caraPakai: 'Klik judul kolom untuk mengurutkan data atau klik baris pasien untuk melihat modal rincian.',
      },
      {
        fitur: 'Monitoring Piutang — Belum Lunas',
        fungsi: 'Transaksi yang tidak memiliki No. STS, Tgl Pembayaran, dan Bank (atau dokumen belum lengkap dengan selisih > 0).',
        caraPakai: 'Gunakan tombol filter "Belum Lunas" untuk menindaklanjuti klaim yang belum disetor sama sekali.',
      },
      {
        fitur: 'Monitoring Piutang — Sudah Bayar Belum Lunas',
        fungsi: 'Transaksi yang sudah memiliki No. STS, Tgl Pembayaran, dan Bank, namun masih memiliki Selisih > 0.',
        caraPakai: 'Gunakan tombol filter "Sudah Bayar Belum Lunas" untuk rekonsiliasi kurang bayar / selisih klaim.',
      },
      {
        fitur: 'Rekapitulasi No. STS & Dokumen STS',
        fungsi: 'Rekap setoran per No. STS, rincian kode rekening BLUD (4.1.04.16.01.0001–0005), terbilang otomatis, dan rincian layanan.',
        caraPakai: 'Pilih No. STS di daftar atau dropdown lalu klik "Cetak STS" untuk mencetak/menyimpan dokumen STS.',
      },
    ],
  },
  {
    id: 'penjamin-target-input',
    nomor: '05',
    judul: 'Manajemen Penjamin, Target Pendapatan & Input Data',
    ringkasan:
      'Pengguna dapat mengelola daftar penjamin/perusahaan, menetapkan target klaim tahunan/triwulanan, serta menambah atau mengedit transaksi pasien secara langsung di browser.',
    poinUtama: [
      'Tab Pengaturan Target di menu Setting menampung Master Daftar Penjamin/Perusahaan serta Pengaturan Target Nominal per Penjamin.',
      'Penambahan penjamin baru otomatis langsung muncul pada dropdown Filter Dashboard, Form Input Data, dan Form Target.',
      'Form Input Data menghitung otomatis Total Tagihan, Selisih, serta status KET berdasarkan kelengkapan STS, Bank, Tgl Bayar, dan nominal pembayaran.',
    ],
    tabelHeader: ['Menu / Fitur', 'Kapabilitas Utama', 'Penyimpanan & Sinkronisasi'],
    tabelBaris: [
      {
        fitur: 'Master Daftar Penjamin (Setting > Pengaturan Target)',
        fungsi: 'Tambah nama penjamin manual, hapus penjamin manual, atau impor massal dari file Excel.',
        caraPakai: 'Buka menu Setting lalu pilih bar menu Pengaturan Target, kemudian tambah penjamin atau klik Impor Penjamin Excel.',
      },
      {
        fitur: 'Pengaturan Target Pendapatan',
        fungsi: 'Atur nominal target dan keterangan periode per penjamin, lalu pantau selisih dan % capaian real-time.',
        caraPakai: 'Klik "Atur Target" pada baris penjamin atau isi form target dan klik Simpan Target.',
      },
      {
        fitur: 'Input Data & Edit Transaksi',
        fungsi: 'Form 3 tahap (Identitas Pasien, Penjamin/STS/Rekening Koran, 5 Komponen Tarif) + riwayat entri manual.',
        caraPakai: 'Gunakan "Simpan & Tambah Lagi" untuk input beruntun atau "Simpan & Buka Dashboard" setelah selesai.',
      },
      {
        fitur: 'Ketahanan Data Saat Pindah Menu',
        fungsi: 'Setiap perubahan otomatis disimpan di localStorage browser dan dijadwalkan Auto-Push ke Google Sheets.',
        caraPakai: 'Berpindah halaman melalui Sidebar maupun bar menu Setting tidak menghilangkan perubahan yang baru dibuat.',
      },
    ],
  },
  {
    id: 'data-cloud-excel',
    nomor: '06',
    judul: 'Data & Cloud Sync (Menu Setting > Data & Cloud)',
    ringkasan:
      'Pusat integrasi data di dalam bar menu Setting yang menghubungkan aplikasi dengan Google Sheets secara real-time serta menyediakan template Excel multi-sheet dan ekspor laporan.',
    poinUtama: [
      'Auto-Sync Real-Time memeriksa versi perubahan pada Google Sheets setiap 5 detik secara otomatis.',
      'Mendukung pembacaan sheet JAMINAN_SUBPENDAPATAN (kolom PENJAMIN dan SUB KATAGORI) baik dari Apps Script maupun tautan Google Sheet.',
      'Template Excel resmi (.xlsx) berisi 4 sheet lengkap: data 1, penjamin, JAMINAN_SUBPENDAPATAN, dan panduan.',
    ],
    tabelHeader: ['Fitur Data & Cloud', 'Deskripsi Teknis & Format', 'Cara Menggunakan'],
    tabelBaris: [
      {
        fitur: 'Buka Google Sheet & Pengaturan Link',
        fungsi: 'Menghubungkan URL file Google Spreadsheet tempat data disimpan agar bisa dibuka langsung dalam tab baru.',
        caraPakai: 'Buka Setting > Data & Cloud lalu klik "Buka Google Sheet" atau atur tautannya di panel Pengaturan Tautan Google Sheet.',
      },
      {
        fitur: 'Sinkronisasi Sheet JAMINAN_SUBPENDAPATAN',
        fungsi: 'Mengisi pilihan Filter Penjamin (kolom PENJAMIN) dan Filter Sub Pendapatan (kolom SUB KATAGORI).',
        caraPakai: 'Salin kode Apps Script (doGet) dari panel pengaturan ke Code.gs & deploy ulang agar sinkron otomatis.',
      },
      {
        fitur: 'Template & Unggah Excel (.xlsx / .xls)',
        fungsi: 'Mendukung mode "Ganti Seluruh Data" atau "Gabungkan (Append)" serta membaca sheet data 1, penjamin, dan JAMINAN_SUBPENDAPATAN.',
        caraPakai: 'Unduh template Excel terlebih dahulu bila ada penyesuaian massal, lalu unggah kembali dengan drag-and-drop.',
      },
      {
        fitur: 'Download Laporan Excel / CSV & Tema',
        fungsi: 'Ekspor dataset Sesuai Filter Aktif atau Seluruh Dataset ke .xlsx/.csv, plus opsi Reset ke 30 Data Bawaan & Dark Mode.',
        caraPakai: 'Pilih cakupan data yang diinginkan lalu klik Download Excel (.xlsx) atau Download CSV (.csv).',
      },
    ],
  },
  {
    id: 'pelunasan-setting-akses',
    nomor: '07',
    judul: 'Share Link Dashboard & Menu Setting (Bar Menu)',
    ringkasan:
      'Setiap user login menggunakan email dan password yang dibuat Operator Aplikasi dengan pembatasan akses halaman sesuai peran tugasnya. Menu Setting menyediakan bar menu terpadu untuk Akses User & Role, Pengaturan Target, Data & Cloud, serta Panduan & PDF. (Catatan: Halaman Pelunasan saat ini dinonaktifkan).',
    poinUtama: [
      'Manajemen hanya mengakses Dashboard beserta seluruh fitur analitik di dalamnya dan tombol Share Link Dashboard.',
      'Kabid Pendapatan dan Operator Aplikasi memiliki akses penuh ke Dashboard, Input Data, dan bar menu Setting (Akses User & Role, Pengaturan Target, Data & Cloud, serta Panduan & PDF).',
      'Operator Claim hanya mengakses halaman Input Data; halaman Pelunasan saat ini dinonaktifkan.',
    ],
    tabelHeader: ['Peran / Fitur', 'Hak Akses Halaman', 'Keterangan Operasional'],
    tabelBaris: [
      {
        fitur: 'Manajemen (+ Share Link Dashboard)',
        fungsi: 'Hanya dapat mengakses halaman Dashboard beserta filter, grafik, tab monitoring, dan Share Link Dashboard.',
        caraPakai: 'Klik "Share Link Dashboard" untuk membuat, menyalin, atau mencabut tautan lihat-saja bagi penerima.',
      },
      {
        fitur: 'Kabid Pendapatan & Operator Aplikasi',
        fungsi: 'Akses penuh ke Dashboard, Input Data, dan menu Setting (Akses User, Pengaturan Target, Data & Cloud, Panduan PDF).',
        caraPakai: 'Gunakan bar menu di bagian atas halaman Setting untuk berpindah antar modul administrasi dan dokumentasi.',
      },
      {
        fitur: 'Operator Claim',
        fungsi: 'Hanya dapat mengakses halaman Input Data untuk mencatat berkas klaim pasien.',
        caraPakai: 'Login dengan email terdaftar; aplikasi langsung mengarahkan ke formulir Input Data.',
      },
      {
        fitur: 'Operator Pendapatan (Pelunasan Nonaktif)',
        fungsi: 'Halaman Pelunasan sedang dinonaktifkan sementara; akses diarahkan ke halaman Dashboard (hanya lihat).',
        caraPakai: 'Pengguna dapat memantau data pendapatan dan status piutang melalui halaman Dashboard.',
      },
    ],
  },
];
