import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GUIDE_METADATA, GUIDE_SECTIONS } from '../data/featureGuideData';

export function downloadFeatureGuidePdf(): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;
  const contentWidth = pageWidth - marginX * 2;
  const generatedDate = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Top Header Banner on Page 1
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setFillColor(37, 99, 235); // blue-600 accent strip
  doc.rect(0, 40, pageWidth, 1.5, 'F');

  doc.setTextColor(147, 197, 253); // blue-300
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(GUIDE_METADATA.instansi.toUpperCase(), marginX, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(GUIDE_METADATA.judulDokumen, marginX, 23);

  doc.setTextColor(203, 213, 225); // slate-300
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(GUIDE_METADATA.subJudul, marginX, 30);

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Dicetak: ${generatedDate}  |  ${GUIDE_METADATA.versi}`, marginX, 36);

  let cursorY = 50;

  // Executive Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Ringkasan Sistem', marginX + 4, cursorY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const introText =
    'Aplikasi ini dirancang untuk memantau pendapatan klaim BLUD RSUD dr. H. Jusuf SK secara real-time, memetakan piutang berdasarkan status STS dan selisih rekening koran, mencetak dokumen Surat Tanda Setoran (STS), mengelola target penjamin, serta menyinkronkan data dengan Google Sheets dan file Excel.';
  const introLines = doc.splitTextToSize(introText, contentWidth - 8);
  doc.text(introLines, marginX + 4, cursorY + 13);

  cursorY += 32;

  // Quick Navigation / Table of Contents Summary Table
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['No.', 'Modul & Fitur Utama', 'Cakupan Fungsional']],
    body: GUIDE_SECTIONS.map((sec) => [
      sec.nomor,
      sec.judul,
      sec.ringkasan,
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [30, 58, 138], // blue-900
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 58, fontStyle: 'bold' },
      2: { cellWidth: contentWidth - 70 },
    },
  });

  cursorY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY) + 10;

  // Render Each Detailed Section
  GUIDE_SECTIONS.forEach((sec) => {
    if (cursorY > pageHeight - 60) {
      doc.addPage();
      cursorY = 18;
    }

    // Section Heading
    doc.setFillColor(239, 246, 255); // blue-50
    doc.setDrawColor(191, 219, 254); // blue-200
    doc.roundedRect(marginX, cursorY, contentWidth, 10, 1.5, 1.5, 'FD');

    doc.setTextColor(30, 64, 175); // blue-800
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${sec.nomor}. ${sec.judul}`, marginX + 3.5, cursorY + 6.7);
    cursorY += 14;

    // Section Summary
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const summaryLines = doc.splitTextToSize(sec.ringkasan, contentWidth);
    doc.text(summaryLines, marginX, cursorY);
    cursorY += summaryLines.length * 4.5 + 2;

    // Bullet Points
    sec.poinUtama.forEach((pt) => {
      if (cursorY > pageHeight - 30) {
        doc.addPage();
        cursorY = 18;
      }
      const bulletLines = doc.splitTextToSize(`• ${pt}`, contentWidth - 4);
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(8.7);
      doc.text(bulletLines, marginX + 2, cursorY);
      cursorY += bulletLines.length * 4.3 + 1;
    });

    cursorY += 2;

    // Feature Detail Table
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [sec.tabelHeader],
      body: sec.tabelBaris.map((row) => [row.fitur, row.fungsi, row.caraPakai]),
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        cellPadding: 2.8,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        valign: 'top',
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 44, fontStyle: 'bold', textColor: [15, 23, 42] },
        1: { cellWidth: 68 },
        2: { cellWidth: contentWidth - 112 },
      },
    });

    cursorY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY) + 10;
  });

  // Footer with page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Panduan Fitur Aplikasi Monitoring Klaim & Pendapatan BLUD · RSUD dr. H. Jusuf SK',
      marginX,
      pageHeight - 8
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const fileName = `Panduan_Fitur_Monitoring_Klaim_RSUD_Jusuf_SK_${new Date()
    .toISOString()
    .slice(0, 10)}.pdf`;
  doc.save(fileName);
  return fileName;
}
