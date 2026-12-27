import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  BatchDecodeOutput,
  CompanyReport,
  CopilotMessage,
} from '../../types/cinova';
import { formatIsoDate, sanitizeExternalUrl, sanitizeFilename } from '../security';

// Brand colors inspired by Comic UI tokens while remaining clean & print-friendly in B&W
const INK: [number, number, number] = [18, 18, 22];
const CREAM: [number, number, number] = [250, 247, 238];
const HERO_BLUE: [number, number, number] = [20, 92, 224];
const HERO_RED: [number, number, number] = [214, 42, 42];
const HERO_YELLOW: [number, number, number] = [245, 194, 18];
const MUTED: [number, number, number] = [88, 88, 98];
const GREEN: [number, number, number] = [22, 130, 64];

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

function getLastY(doc: JsPdfWithAutoTable, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function addPageChrome(doc: JsPdfWithAutoTable, reportLabel: string, generationDate: string) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    if (i === 1) continue; // Cover page stays uncluttered

    // Header rule
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.5);
    doc.line(14, 13, pageWidth - 14, 13);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text('CINOVA', 14, 10.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    doc.text(reportLabel, 30, 10.5);

    // Footer rule
    doc.setDrawColor(190, 190, 196);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`Generated ${generationDate} · Structural check != official MCA verification`, 14, pageHeight - 8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8.5, { align: 'right' });
  }
}

function ensureSpace(doc: JsPdfWithAutoTable, y: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 20) {
    doc.addPage();
    return 22;
  }
  return y;
}

function drawSectionHeading(doc: JsPdfWithAutoTable, title: string, y: number): number {
  const nextY = ensureSpace(doc, y, 16);
  doc.setFillColor(...HERO_YELLOW);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.6);
  doc.rect(14, nextY, 4, 6.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...INK);
  doc.text(title.toUpperCase(), 21, nextY + 5);

  doc.setDrawColor(...INK);
  doc.setLineWidth(0.4);
  doc.line(14, nextY + 8, doc.internal.pageSize.getWidth() - 14, nextY + 8);
  return nextY + 13;
}

function writeWrappedParagraph(
  doc: JsPdfWithAutoTable,
  text: string,
  y: number,
  fontSize: number = 9.5,
  color: [number, number, number] = INK
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(text || 'Not available', pageWidth - 28);
  let cursor = y;
  for (const line of lines) {
    cursor = ensureSpace(doc, cursor, 6);
    doc.text(line, 14, cursor);
    cursor += 4.6;
  }
  return cursor + 2;
}

function drawFinancialBarChart(doc: JsPdfWithAutoTable, report: CompanyReport, startY: number): number {
  const points = report.financials.points;
  if (!report.financials.available || points.length === 0) return startY;

  const y = ensureSpace(doc, startY, 64);
  const chartX = 24;
  const chartW = doc.internal.pageSize.getWidth() - 40;
  const chartH = 38;
  const baseY = y + chartH + 4;

  const maxVal = Math.max(
    1,
    ...points.flatMap((p) => [Math.abs(p.revenueCr ?? 0), Math.abs(p.netProfitCr ?? 0)])
  );

  doc.setFillColor(...CREAM);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.5);
  doc.rect(14, y, doc.internal.pageSize.getWidth() - 28, chartH + 16, 'FD');

  doc.setDrawColor(160, 160, 170);
  doc.setLineWidth(0.25);
  doc.line(chartX, baseY, chartX + chartW, baseY);
  doc.line(chartX, y + 6, chartX + chartW, y + 6);

  const slotW = chartW / Math.max(points.length, 1);
  const barW = Math.min(12, Math.max(4, slotW * 0.28));

  points.forEach((pt, idx) => {
    const cx = chartX + idx * slotW + slotW / 2;
    if (pt.revenueCr !== null && pt.revenueCr >= 0) {
      const h = (pt.revenueCr / maxVal) * (chartH - 4);
      doc.setFillColor(...HERO_BLUE);
      doc.rect(cx - barW - 1, baseY - h, barW, h, 'F');
    }
    if (pt.netProfitCr !== null && pt.netProfitCr >= 0) {
      const h = (pt.netProfitCr / maxVal) * (chartH - 4);
      doc.setFillColor(...GREEN);
      doc.rect(cx + 1, baseY - h, barW, h, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...INK);
    doc.text(pt.period, cx, baseY + 5, { align: 'center' });
  });

  // Legend
  doc.setFillColor(...HERO_BLUE);
  doc.rect(18, baseY + 8, 3, 3, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...INK);
  doc.text(`Revenue (${report.financials.unit})`, 23, baseY + 10.7);

  doc.setFillColor(...GREEN);
  doc.rect(68, baseY + 8, 3, 3, 'F');
  doc.text(`Net Profit (${report.financials.unit})`, 73, baseY + 10.7);

  return baseY + 18;
}

/**
 * Generates and downloads a multi-page Bulk Decoder PDF report containing
 * every decoded CIN/LLPIN, segment breakdown, errors, and duplicate flags.
 */
export function generateBulkDecoderPdf(batch: BatchDecodeOutput): string {
  if (!batch || batch.results.length === 0) {
    throw new Error('Decode at least one CIN or LLPIN before exporting a PDF report.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = formatIsoDate();

  // Cover page
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, pageWidth, 297, 'F');

  doc.setFillColor(...HERO_YELLOW);
  doc.setDrawColor(...INK);
  doc.setLineWidth(1.2);
  doc.rect(14, 18, pageWidth - 28, 72, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...HERO_RED);
  doc.text('CINOVA  ·  BULK IDENTIFIER VALIDATION REPORT', 22, 34);

  doc.setFontSize(28);
  doc.setTextColor(...INK);
  doc.text('CIN & LLPIN', 22, 52);
  doc.text('DECODER DOSSIER', 22, 65);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Decode. Discover. Understand.', 22, 78);

  // Summary box on cover
  const s = batch.summary;
  autoTable(doc, {
    startY: 108,
    margin: { left: 14, right: 14 },
    head: [['Summary Metric', 'Count']],
    body: [
      ['Total Non-Empty Identifiers Checked', String(s.nonEmptyCount)],
      ['Valid Format Count', String(s.validCount)],
      ['Invalid Format Count', String(s.invalidCount)],
      ['CIN Identifiers Detected', String(s.cinCount)],
      ['LLPIN Identifiers Detected', String(s.llpinCount)],
      ['Unrecognised Formats', String(s.unknownCount)],
      ['Duplicate Entries Flagged', String(s.duplicateCount)],
      ['Blank Lines Skipped', String(s.blankLinesSkipped)],
      ['Report Generation Date', dateStr],
    ],
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 244, 238] },
    styles: { fontSize: 10, cellPadding: 3.5, lineColor: INK, lineWidth: 0.2 },
  });

  const disclaimerY = getLastY(doc, 210) + 12;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.7);
  doc.rect(14, disclaimerY, pageWidth - 28, 30, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...HERO_RED);
  doc.text('VERIFICATION NOTICE', 20, disclaimerY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...INK);
  const note = doc.splitTextToSize(
    'This report performs structural format validation of Indian CIN (21-character) and LLPIN (AAA-9999) identifiers using documented MCA rules and NIC 2004/2008 division references. It does not confirm active registration status on the official Ministry of Corporate Affairs (MCA) portal.',
    pageWidth - 40
  );
  doc.text(note, 20, disclaimerY + 14.5);

  // Detailed table page
  doc.addPage();
  let y = drawSectionHeading(doc, 'Batch Results Overview', 22);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Line', 'Identifier', 'Type', 'Status', 'Duplicate', 'Decoded Summary / Errors']],
    body: batch.results.map((r) => {
      const detail = r.isValidFormat
        ? r.type === 'CIN'
          ? `${r.summary.listingStatus ?? ''} · ${r.summary.stateName ?? ''} (${r.summary.stateCode ?? ''}) · ${r.summary.incorporationYear ?? ''} · ${r.summary.companyCategoryCode ?? ''} · NIC ${r.summary.industryCode ?? ''}`
          : 'Valid LLPIN structure (AAA-1234). MCA lookup required for entity details.'
        : r.issues.map((i) => `${i.label}: ${i.message}`).join(' | ');
      return [
        String(r.lineNumber),
        r.normalized,
        r.type,
        r.isValidFormat ? 'VALID' : 'INVALID',
        r.isDuplicate ? `Yes (#${r.duplicateOfLine})` : 'No',
        detail,
      ];
    }),
    headStyles: { fillColor: HERO_BLUE, textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2.5, lineColor: [60, 60, 68], lineWidth: 0.15, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 38, font: 'courier' },
      2: { cellWidth: 14 },
      3: { cellWidth: 16, fontStyle: 'bold' },
      4: { cellWidth: 18 },
      5: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3) {
        data.cell.styles.textColor = data.cell.raw === 'VALID' ? GREEN : HERO_RED;
      }
    },
  });

  // Segment-by-segment breakdowns
  y = getLastY(doc, 60) + 12;
  y = drawSectionHeading(doc, 'Detailed Segment Breakdowns', y);

  for (const r of batch.results) {
    y = ensureSpace(doc, y, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(
      `Line ${r.lineNumber}: ${r.normalized}  [${r.type} · ${r.isValidFormat ? 'VALID FORMAT' : 'INVALID FORMAT'}${r.isDuplicate ? ` · DUPLICATE OF #${r.duplicateOfLine}` : ''}]`,
      14,
      y
    );
    y += 3;

    if (r.segments.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: 14, right: 14 },
        head: [['Pos', 'Segment', 'Value', 'Status', 'Interpretation / Error']],
        body: r.segments.map((seg) => [
          seg.position,
          seg.label,
          seg.rawValue,
          seg.valid ? 'OK' : 'ERROR',
          seg.valid ? seg.decoded ?? seg.note ?? 'Valid' : seg.error ?? 'Invalid segment',
        ]),
        headStyles: { fillColor: [38, 38, 46], textColor: [255, 255, 255], fontSize: 7.2 },
        styles: { fontSize: 7.2, cellPadding: 2, lineColor: [90, 90, 98], lineWidth: 0.15 },
        columnStyles: {
          0: { cellWidth: 13 },
          1: { cellWidth: 30 },
          2: { cellWidth: 22, font: 'courier' },
          3: { cellWidth: 14, fontStyle: 'bold' },
          4: { cellWidth: 'auto' },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            data.cell.styles.textColor = data.cell.raw === 'OK' ? GREEN : HERO_RED;
          }
        },
      });
      y = getLastY(doc, y + 20) + 6;
    } else {
      y = writeWrappedParagraph(
        doc,
        r.issues.map((i) => `${i.label}: ${i.message}`).join(' | ') || r.verificationDisclaimer,
        y + 3,
        8,
        HERO_RED
      );
    }
  }

  addPageChrome(doc, 'Bulk CIN & LLPIN Decoder Report', dateStr);

  const filename = `CINOVA_Bulk_Decoder_Report_${dateStr}.pdf`;
  doc.save(filename);
  return filename;
}

/**
 * Generates and downloads a comprehensive Company Intelligence PDF report.
 */
export function generateCompanyReportPdf(report: CompanyReport): string {
  if (!report || !report.companyName) {
    throw new Error('Company report data is incomplete.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = report.generatedAt || formatIsoDate();

  // Cover page
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, pageWidth, 297, 'F');

  doc.setFillColor(...HERO_BLUE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(1.2);
  doc.rect(14, 18, pageWidth - 28, 76, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...HERO_YELLOW);
  doc.text('CINOVA  ·  COMPANY INTELLIGENCE DOSSIER', 22, 34);

  const titleLines = doc.splitTextToSize(report.companyName, pageWidth - 44);
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text(titleLines.slice(0, 2), 22, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    report.identifier ? `${report.identifierType ?? 'ID'}: ${report.identifier}` : 'Corporate Profile Research Report',
    22,
    74
  );
  doc.text(
    `Mode: ${report.researchMode === 'live_grounded' ? 'Grounded Public Web Research' : 'User-Supplied Evidence Analysis'}`,
    22,
    82
  );

  // Identity snapshot table on cover
  const id = report.decodedIdentity;
  autoTable(doc, {
    startY: 110,
    margin: { left: 14, right: 14 },
    head: [['Report Field', 'Value']],
    body: [
      ['Company Name', report.companyName],
      ['Identifier', report.identifier ?? 'Not available'],
      ['Identifier Type & Format', id ? `${id.type} · ${id.isValidFormat ? 'VALID FORMAT' : 'INVALID FORMAT'}` : 'Not provided'],
      ['Listing Status', id?.summary.listingStatus ?? 'Not available'],
      ['State / Jurisdiction', id?.summary.stateName ? `${id.summary.stateName} (${id.summary.stateCode})` : 'Not available'],
      ['Incorporation Year', id?.summary.incorporationYear ? String(id.summary.incorporationYear) : 'Not available'],
      ['Company Category', id?.summary.companyCategoryName ?? 'Not available'],
      ['Industry Reference', report.industry || 'Not available'],
      ['Report Generation Date', dateStr],
      ['Sources Attached', String(report.sources.length)],
    ],
    headStyles: { fillColor: INK, textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [246, 244, 238] },
    styles: { fontSize: 9.5, cellPadding: 3, lineColor: INK, lineWidth: 0.2 },
  });

  // Page 2+: Full sections
  doc.addPage();
  let y = 22;

  if (id && id.segments.length > 0) {
    y = drawSectionHeading(doc, 'Identifier Segment Breakdown', y);
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Pos', 'Segment', 'Value', 'Status', 'Interpretation / Notes']],
      body: id.segments.map((s) => [
        s.position,
        s.label,
        s.rawValue,
        s.valid ? 'OK' : 'ERROR',
        s.valid ? s.decoded ?? s.note ?? 'Valid' : s.error ?? 'Invalid',
      ]),
      headStyles: { fillColor: [38, 38, 46], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [90, 90, 98], lineWidth: 0.15 },
    });
    y = getLastY(doc, y + 30) + 10;
  }

  y = drawSectionHeading(doc, 'Company Overview', y);
  y = writeWrappedParagraph(doc, report.overview, y);
  y = writeWrappedParagraph(doc, `What the company does: ${report.whatCompanyDoes}`, y);
  y = writeWrappedParagraph(doc, `Business model: ${report.businessModel}`, y + 1);

  y = drawSectionHeading(doc, 'Business Activities & Offerings', y + 4);
  y = writeWrappedParagraph(
    doc,
    report.mainBusinessActivities.length > 0
      ? report.mainBusinessActivities.map((a) => `• ${a}`).join('\n')
      : 'Not available from the retrieved sources.',
    y
  );
  y = writeWrappedParagraph(
    doc,
    `Products & Services: ${
      report.productsAndServices.length > 0
        ? report.productsAndServices.join(', ')
        : 'Not available from the retrieved sources.'
    }`,
    y
  );

  y = drawSectionHeading(doc, 'Historical Developments (3–5 Years)', y + 4);
  if (report.historicalDevelopments.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Year / Date', 'Category', 'Development', 'Source']],
      body: report.historicalDevelopments.map((h) => [
        h.date || h.year,
        h.category,
        `${h.title}: ${h.description}`,
        h.sourceTitle ?? 'Retrieved source',
      ]),
      headStyles: { fillColor: HERO_BLUE, textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [90, 90, 98], lineWidth: 0.15 },
      columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 22 }, 3: { cellWidth: 32 } },
    });
    y = getLastY(doc, y + 30) + 10;
  } else {
    y = writeWrappedParagraph(doc, 'Not available from the retrieved sources.', y);
  }

  y = drawSectionHeading(doc, 'Financial Information', y + 2);
  y = writeWrappedParagraph(doc, report.financials.summary, y);
  if (report.financials.available && report.financials.points.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Period', 'Basis', `Revenue (${report.financials.unit})`, `Net Profit (${report.financials.unit})`, 'Source']],
      body: report.financials.points.map((p) => [
        p.period,
        p.basis ?? 'Unspecified',
        p.revenueCr !== null ? p.revenueCr.toLocaleString('en-IN') : 'Not available',
        p.netProfitCr !== null ? p.netProfitCr.toLocaleString('en-IN') : 'Not available',
        p.sourceTitle,
      ]),
      headStyles: { fillColor: GREEN, textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [90, 90, 98], lineWidth: 0.15 },
    });
    y = getLastY(doc, y + 25) + 8;
    y = drawFinancialBarChart(doc, report, y);
  }

  y = drawSectionHeading(doc, 'Directors & Management', y + 4);
  if (report.directors.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Name', 'Role', 'DIN', 'Appointment Date', 'Source']],
      body: report.directors.map((d) => [
        d.name,
        d.role,
        d.din ?? 'Not available',
        d.appointmentDate ?? 'Not available',
        d.sourceTitle ?? 'Retrieved source',
      ]),
      headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [90, 90, 98], lineWidth: 0.15 },
    });
    y = getLastY(doc, y + 20) + 8;
  } else {
    y = writeWrappedParagraph(doc, 'Not available from the retrieved sources.', y);
  }

  y = drawSectionHeading(doc, 'Corporate Filings', y + 2);
  if (report.corporateFilings.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Form / Type', 'Title', 'Date', 'Summary']],
      body: report.corporateFilings.map((f) => [
        f.formType ?? 'Filing',
        f.title,
        f.date ?? 'N/A',
        f.summary,
      ]),
      headStyles: { fillColor: [50, 50, 62], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [90, 90, 98], lineWidth: 0.15 },
    });
    y = getLastY(doc, y + 20) + 8;
  } else {
    y = writeWrappedParagraph(doc, 'Not available from the retrieved sources.', y);
  }

  y = drawSectionHeading(doc, 'Expansions, Acquisitions & Risks', y + 2);
  y = writeWrappedParagraph(
    doc,
    report.expansionsAndAcquisitions.length > 0
      ? `Expansions & Acquisitions:\n${report.expansionsAndAcquisitions.map((e) => `• ${e}`).join('\n')}`
      : 'Expansions & Acquisitions: Not available from the retrieved sources.',
    y
  );
  y = writeWrappedParagraph(
    doc,
    report.risks.length > 0
      ? `Risks & Considerations:\n${report.risks.map((r) => `• ${r}`).join('\n')}`
      : 'Risks & Considerations: Not available from the retrieved sources.',
    y
  );

  y = drawSectionHeading(doc, 'Verified Facts vs AI Interpretation', y + 4);
  y = writeWrappedParagraph(
    doc,
    report.verifiedFacts.length > 0
      ? `Verified Facts (from retrieved sources):\n${report.verifiedFacts.map((v) => `• ${v}`).join('\n')}`
      : 'Verified Facts: Review source list below.',
    y
  );
  y = writeWrappedParagraph(
    doc,
    report.aiInterpretation.length > 0
      ? `AI Analytical Interpretation:\n${report.aiInterpretation.map((v) => `• ${v}`).join('\n')}`
      : 'AI Analytical Interpretation: None added.',
    y
  );

  if (report.savedCopilotInsights && report.savedCopilotInsights.length > 0) {
    y = drawSectionHeading(doc, 'Saved CINOVA Copilot Insights', y + 4);
    for (const insight of report.savedCopilotInsights) {
      y = writeWrappedParagraph(doc, `Q: ${insight.question}\nA: ${insight.answer}`, y, 8.8);
    }
  }

  y = drawSectionHeading(doc, 'Data Limitations & Verification Status', y + 4);
  y = writeWrappedParagraph(
    doc,
    [
      '• Structural identifier validation confirms format only and does not replace official MCA Master Data verification.',
      ...report.dataLimitations.map((l) => `• ${l}`),
    ].join('\n'),
    y,
    8.5,
    MUTED
  );

  y = drawSectionHeading(doc, 'Sources & References', y + 4);
  if (report.sources.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Type', 'Title / Publisher', 'Date', 'URL']],
      body: report.sources.map((src) => [
        src.sourceType,
        `${src.title}${src.publisher ? ` (${src.publisher})` : ''}`,
        src.publicationDate ?? 'N/A',
        sanitizeExternalUrl(src.url) ?? 'Provided locally',
      ]),
      headStyles: { fillColor: HERO_BLUE, textColor: [255, 255, 255], fontSize: 7.5 },
      styles: { fontSize: 7.2, cellPadding: 2, lineColor: [90, 90, 98], lineWidth: 0.15, overflow: 'linebreak' },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 3) {
          const url = sanitizeExternalUrl(String(data.cell.raw));
          if (url) {
            doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url });
          }
        }
      },
    });
  } else {
    writeWrappedParagraph(doc, 'No external source URLs recorded.', y, 8.5, MUTED);
  }

  addPageChrome(doc, `${report.companyName} — Company Report`, dateStr);

  const safeName = sanitizeFilename(report.companyName, 'Company');
  const filename = `CINOVA_${safeName}_Company_Report.pdf`;
  doc.save(filename);
  return filename;
}

/**
 * Generates and downloads a PDF export of a CINOVA Copilot conversation.
 */
export function generateCopilotTranscriptPdf(
  companyName: string,
  identifier: string | undefined,
  messages: CopilotMessage[]
): string {
  if (messages.length === 0) {
    throw new Error('Ask at least one question before exporting the conversation.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = formatIsoDate();

  doc.setFillColor(...HERO_YELLOW);
  doc.setDrawColor(...INK);
  doc.setLineWidth(1);
  doc.rect(14, 16, pageWidth - 28, 34, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...INK);
  doc.text('CINOVA COPILOT TRANSCRIPT', 20, 30);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${companyName}${identifier ? `  ·  ${identifier}` : ''}  ·  ${dateStr}`, 20, 41);

  let y = 60;
  for (const msg of messages) {
    y = ensureSpace(doc, y, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...(msg.role === 'user' ? HERO_BLUE : INK));
    doc.text(msg.role === 'user' ? 'USER QUESTION' : 'CINOVA COPILOT', 14, y);
    y += 5;
    y = writeWrappedParagraph(doc, msg.content, y, 9.2);

    if (msg.citations && msg.citations.length > 0) {
      const cites = msg.citations
        .map((c) => `Source: ${c.documentName}${c.periodOrDate ? ` (${c.periodOrDate})` : ''}${c.url ? ` — ${c.url}` : ''}`)
        .join('\n');
      y = writeWrappedParagraph(doc, cites, y, 7.6, MUTED);
    }
    y += 4;
  }

  addPageChrome(doc, `${companyName} — Copilot Transcript`, dateStr);

  const safeName = sanitizeFilename(companyName, 'Company');
  const filename = `CINOVA_${safeName}_Copilot_Transcript_${dateStr}.pdf`;
  doc.save(filename);
  return filename;
}
