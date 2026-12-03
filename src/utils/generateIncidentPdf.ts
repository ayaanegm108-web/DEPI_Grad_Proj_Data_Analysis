import { jsPDF } from 'jspdf';
import { CivicTicket } from '../types';
import { BOROUGH_DATA, CATEGORY_META } from '../data/nycData';

interface LoadedImageAsset {
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageAsJpegDataUrl(src: string): Promise<LoadedImageAsset | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 300) * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.85),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sanitizePdfText(value: string): string {
  // Built-in jsPDF Helvetica supports Latin-1; normalize fancy punctuation cleanly
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .trim();
}

function getSeverityRgb(severity: CivicTicket['severity']): [number, number, number] {
  if (severity === 'Critical') return [185, 28, 28]; // red-700
  if (severity === 'High') return [180, 83, 9]; // amber-700
  return [29, 78, 216]; // blue-700
}

function getStatusRgb(status: CivicTicket['status']): [number, number, number] {
  if (status === 'Resolved') return [4, 120, 87]; // emerald-700
  if (status === 'Dispatched') return [29, 78, 216]; // blue-700
  if (status === 'Triaged') return [15, 23, 42]; // slate-900
  return [180, 83, 9]; // amber-700
}

export interface IncidentPdfOptions {
  wasMergedDuplicate?: boolean;
  mergedDistanceMeters?: number;
}

export async function downloadIncidentReportPdf(
  ticket: CivicTicket,
  options: IncidentPdfOptions = {}
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 612pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 792pt
  const marginX = 44;
  const contentWidth = pageWidth - marginX * 2;

  const categoryMeta = CATEGORY_META[ticket.category];
  const boroughMeta = BOROUGH_DATA.find((b) => b.id === ticket.borough);
  const generatedTimestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // 1. Institutional Deep Civic Navy Header Banner
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 94, 'F');

  // Accent stripe along bottom of header
  doc.setFillColor(29, 78, 216); // #1D4ED8
  doc.rect(0, 94, pageWidth, 4, 'F');

  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CITY PULSE  |  NYC 311 CIVIC INTELLIGENCE & PUBLIC SAFETY', marginX, 30);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('311 Incident Report Summary', marginX, 55);

  doc.setTextColor(203, 213, 225); // slate-300
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    'Official Citizen Record Receipt - Retained for Personal & Agency Reference',
    marginX,
    74
  );

  // Right-side Ticket Reference Box in Header
  doc.setFillColor(30, 41, 59); // slate-800
  doc.roundedRect(pageWidth - marginX - 164, 22, 164, 52, 4, 4, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('311 SERVICE REQUEST ID', pageWidth - marginX - 154, 37);

  doc.setTextColor(255, 255, 255);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(sanitizePdfText(ticket.id), pageWidth - marginX - 154, 54);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Logged: ${sanitizePdfText(ticket.createdAt)}`,
    pageWidth - marginX - 154,
    67
  );

  let y = 118;

  // Optional 200m Duplicate Merge Callout Strip
  if (options.wasMergedDuplicate) {
    doc.setFillColor(254, 243, 199); // amber-100
    doc.setDrawColor(217, 119, 6); // amber-600
    doc.setLineWidth(0.8);
    doc.roundedRect(marginX, y, contentWidth, 30, 4, 4, 'FD');
    doc.setTextColor(146, 64, 14); // amber-800
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const distNote =
      typeof options.mergedDistanceMeters === 'number'
        ? ` (${options.mergedDistanceMeters}m from primary pin)`
        : '';
    doc.text(
      `200m Geospatial Merge Confirmation: Endorsed existing ticket ${sanitizePdfText(ticket.id)}${distNote}.`,
      marginX + 12,
      y + 18.5
    );
    y += 42;
  }

  // 2. Four-Column Status & Routing KPI Strip
  const kpiGap = 10;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiH = 54;

  const kpis: Array<{
    label: string;
    value: string;
    rgb?: [number, number, number];
  }> = [
    {
      label: 'REPORT STATUS',
      value: ticket.status,
      rgb: getStatusRgb(ticket.status),
    },
    {
      label: 'SEVERITY LEVEL',
      value: ticket.severity,
      rgb: getSeverityRgb(ticket.severity),
    },
    {
      label: 'ROUTED AGENCY',
      value: ticket.agency,
      rgb: [15, 23, 42],
    },
    {
      label: '200m CONFIRMATIONS',
      value: `${ticket.confirmations} ${ticket.confirmations === 1 ? 'Report' : 'Merged'}`,
      rgb: [15, 23, 42],
    },
  ];

  kpis.forEach((item, idx) => {
    const bx = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setLineWidth(0.7);
    doc.roundedRect(bx, y, kpiW, kpiH, 4, 4, 'FD');

    doc.setTextColor(100, 116, 139); // slate-500
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(item.label, bx + 10, y + 18);

    const [r, g, b] = item.rgb ?? [15, 23, 42];
    doc.setTextColor(r, g, b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(sanitizePdfText(item.value), bx + 10, y + 38);
  });

  y += kpiH + 20;

  // 3. Incident Summary Details Section
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Incident Classification & Location', marginX, y);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.8);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 20;

  const detailRows: Array<[string, string]> = [
    ['Incident Title', sanitizePdfText(ticket.title)],
    [
      'Hazard Category',
      sanitizePdfText(categoryMeta ? categoryMeta.label : ticket.category),
    ],
    [
      'NYC Borough',
      boroughMeta ? `${boroughMeta.name} (${boroughMeta.code})` : ticket.borough,
    ],
    ['Street Address', sanitizePdfText(ticket.address)],
    ['Assigned Agency', sanitizePdfText(ticket.agency)],
    ['Current Status', sanitizePdfText(ticket.status)],
  ];

  const labelColW = 130;
  const valColW = contentWidth - labelColW - 16;

  detailRows.forEach(([label, val], index) => {
    const wrappedVal = doc.splitTextToSize(val || '-', valColW) as string[];
    const rowH = Math.max(22, wrappedVal.length * 13 + 10);

    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y - 4, contentWidth, rowH, 'F');
    }

    doc.setTextColor(71, 85, 105); // slate-600
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(label, marginX + 8, y + 10);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(wrappedVal, marginX + labelColW + 8, y + 10);

    y += rowH;
  });

  y += 14;

  // 4. Geospatial Coordinates & 200m Radius Pin Card
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Verified Map Coordinates & Geospatial Telemetry', marginX, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 16;

  const geoBoxH = 98;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.75);
  doc.roundedRect(marginX, y, contentWidth, geoBoxH, 4, 4, 'FD');

  // Left: Vector Mini-Reticle Map Schematic showing pin + 200m scan ring
  const mapX = marginX + 12;
  const mapY = y + 11;
  const mapW = 114;
  const mapH = 76;

  doc.setFillColor(226, 232, 240); // light slate street grid backdrop
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(mapX, mapY, mapW, mapH, 3, 3, 'FD');

  // Street grid lines inside mini-map
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  for (let gx = mapX + 19; gx < mapX + mapW; gx += 19) {
    doc.line(gx, mapY, gx, mapY + mapH);
  }
  for (let gy = mapY + 19; gy < mapY + mapH; gy += 19) {
    doc.line(mapX, gy, mapX + mapW, gy);
  }

  const cx = mapX + mapW / 2;
  const cy = mapY + mapH / 2;

  // 200m geospatial circle ring
  doc.setDrawColor(29, 78, 216);
  doc.setFillColor(219, 234, 254);
  doc.setLineWidth(1.1);
  doc.circle(cx, cy, 24, 'FD');

  // Crosshair axes
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.5);
  doc.line(cx - 32, cy, cx + 32, cy);
  doc.line(cx, cy - 28, cx, cy + 28);

  // Center pin dot
  const [sevR, sevG, sevB] = getSeverityRgb(ticket.severity);
  doc.setFillColor(sevR, sevG, sevB);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1.2);
  doc.circle(cx, cy, 4.5, 'FD');

  doc.setTextColor(30, 58, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text('200m RADIUS', mapX + 6, mapY + mapH - 5);

  // Right: Exact GPS Coordinates & Google Maps link
  const coordX = mapX + mapW + 18;
  const latFormatted = `${Math.abs(ticket.lat).toFixed(6)} deg ${ticket.lat >= 0 ? 'N' : 'S'}`;
  const lngFormatted = `${Math.abs(ticket.lng).toFixed(6)} deg ${ticket.lng >= 0 ? 'E' : 'W'}`;
  const decimalPair = `${ticket.lat.toFixed(6)}, ${ticket.lng.toFixed(6)}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${ticket.lat.toFixed(6)},${ticket.lng.toFixed(6)}`;

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('LATITUDE', coordX, y + 22);
  doc.text('LONGITUDE', coordX + 165, y + 22);

  doc.setTextColor(15, 23, 42);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(latFormatted, coordX, y + 36);
  doc.text(lngFormatted, coordX + 165, y + 36);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Decimal WGS84: ${decimalPair}  |  Deduplication Zone: 200m Haversine`, coordX, y + 56);

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.textWithLink('Open Exact Incident Coordinates in Google Maps ->', coordX, y + 76, {
    url: mapsUrl,
  });

  y += geoBoxH + 22;

  // 5. Field Observations / Citizen Notes
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Field Observations & Report Notes', marginX, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 18;

  const notesText = sanitizePdfText(
    ticket.description || 'No additional field observations recorded.'
  );
  const wrappedNotes = doc.splitTextToSize(notesText, contentWidth - 20) as string[];
  const notesBoxH = Math.max(46, wrappedNotes.length * 14 + 20);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, contentWidth, notesBoxH, 4, 4, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(wrappedNotes, marginX + 10, y + 17);

  y += notesBoxH + 20;

  // 6. Optional Photo Evidence Attachment
  if (ticket.evidencePreviewUrl) {
    const imgAsset = await loadImageAsJpegDataUrl(ticket.evidencePreviewUrl);
    if (imgAsset) {
      const remainingSpace = pageHeight - y - 74;
      if (remainingSpace < 120) {
        doc.addPage();
        y = 48;
      }

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('4. Attached Citizen Photo Evidence', marginX, y);
      doc.setDrawColor(226, 232, 240);
      doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
      y += 16;

      const maxImgW = 210;
      const maxImgH = Math.min(130, pageHeight - y - 76);
      const ratio = Math.min(maxImgW / imgAsset.width, maxImgH / imgAsset.height);
      const drawW = Math.max(60, imgAsset.width * ratio);
      const drawH = Math.max(45, imgAsset.height * ratio);

      doc.setDrawColor(203, 213, 225);
      doc.rect(marginX, y, drawW + 4, drawH + 4, 'S');
      doc.addImage(imgAsset.dataUrl, 'JPEG', marginX + 2, y + 2, drawW, drawH);

      const metaX = marginX + drawW + 18;
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('Attached File:', metaX, y + 16);
      doc.setTextColor(15, 23, 42);
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.text(
        sanitizePdfText(ticket.evidenceFileName || 'citizen_photo_evidence.jpg'),
        metaX,
        y + 30
      );
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        'Embedded directly client-side for your personal 311 record.',
        metaX,
        y + 46
      );
    }
  }

  // 7. Institutional Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.7);
    doc.line(marginX, pageHeight - 50, pageWidth - marginX, pageHeight - 50);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `Generated by City Pulse NYC 311 Platform on ${generatedTimestamp}  |  For life-threatening emergencies always dial 911.`,
      marginX,
      pageHeight - 35
    );
    doc.text(
      `Ref: ${sanitizePdfText(ticket.id)}  |  Page ${p} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 35,
      { align: 'right' }
    );
  }

  const safeId = ticket.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `NYC-311-Summary-${safeId}.pdf`;
  doc.save(fileName);
  return fileName;
}

export interface DispatchSummaryPdfRow {
  ticket: CivicTicket;
  slaStatus: 'on_track' | 'at_risk' | 'breached' | 'resolved';
  slaCountdown: string;
}

export function downloadDispatchSummaryPdf(
  rows: DispatchSummaryPdfRow[],
  meta: {
    officialName?: string;
    agency?: string;
    filterNote?: string;
  } = {}
): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 792pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 612pt
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;
  const generatedTimestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Institutional Deep Navy & Teal Header
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setFillColor(13, 148, 136); // #0D9488 Teal accent
  doc.rect(0, 82, pageWidth, 3.5, 'F');

  doc.setTextColor(94, 234, 212); // teal-300
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CITY PULSE  |  OFFICIAL MUNICIPAL DISPATCH & SLA COMPLIANCE SUMMARY', marginX, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Live Dispatch Queue & SLA Threshold Brief', marginX, 49);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    sanitizePdfText(
      `Prepared for: ${meta.officialName || 'Municipal Operations Commander'} (${meta.agency || 'NYC Office of Civic Intelligence'})${meta.filterNote ? `  |  ${meta.filterNote}` : ''}`
    ),
    marginX,
    67
  );

  doc.setTextColor(203, 213, 225);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Generated: ${generatedTimestamp}`, pageWidth - marginX, 67, { align: 'right' });

  // SLA Health KPI Strip
  const onTrackCount = rows.filter((r) => r.slaStatus === 'on_track').length;
  const atRiskCount = rows.filter((r) => r.slaStatus === 'at_risk').length;
  const breachedCount = rows.filter((r) => r.slaStatus === 'breached').length;
  const resolvedCount = rows.filter((r) => r.slaStatus === 'resolved').length;
  const compliancePct =
    rows.length > 0
      ? Math.round(((onTrackCount + resolvedCount) / rows.length) * 100)
      : 100;

  let y = 102;
  const kpiGap = 10;
  const kpiW = (contentWidth - kpiGap * 4) / 5;
  const kpiH = 48;

  const kpis: Array<{ label: string; value: string; rgb: [number, number, number] }> = [
    { label: 'TOTAL QUEUE', value: String(rows.length), rgb: [15, 23, 42] },
    { label: 'ON TRACK (<85%)', value: String(onTrackCount), rgb: [5, 150, 105] },
    { label: 'AT RISK (85-100%)', value: String(atRiskCount), rgb: [217, 119, 6] },
    { label: 'SLA BREACHED', value: String(breachedCount), rgb: [220, 38, 38] },
    { label: 'SLA COMPLIANCE', value: `${compliancePct}% (Target 85%)`, rgb: [13, 148, 136] },
  ];

  kpis.forEach((item, idx) => {
    const bx = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.7);
    doc.roundedRect(bx, y, kpiW, kpiH, 4, 4, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(item.label, bx + 10, y + 16);

    doc.setTextColor(item.rgb[0], item.rgb[1], item.rgb[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(item.value, bx + 10, y + 36);
  });

  y += kpiH + 18;

  // Table Header
  const cols = [
    { label: 'TICKET ID', x: marginX + 6, w: 96 },
    { label: 'INCIDENT & CATEGORY', x: marginX + 104, w: 206 },
    { label: 'BOROUGH / ADDRESS', x: marginX + 314, w: 146 },
    { label: 'AGENCY', x: marginX + 464, w: 66 },
    { label: 'SEVERITY', x: marginX + 534, w: 58 },
    { label: 'STATUS', x: marginX + 596, w: 62 },
    { label: 'SLA COUNTDOWN', x: marginX + 662, w: 58 },
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(marginX, topY, contentWidth, 22, 'F');
    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    cols.forEach((col) => {
      doc.text(col.label, col.x, topY + 14);
    });
  };

  drawTableHeader(y);
  y += 22;

  rows.forEach((row, idx) => {
    const tk = row.ticket;
    const rowH = 26;
    if (y + rowH > pageHeight - 44) {
      doc.addPage();
      y = 38;
      drawTableHeader(y);
      y += 22;
    }

    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentWidth, rowH, 'F');
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(marginX, y + rowH, marginX + contentWidth, y + rowH);

    const catMeta = CATEGORY_META[tk.category];
    const borMeta = BOROUGH_DATA.find((b) => b.id === tk.borough);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(2, 132, 199);
    doc.text(sanitizePdfText(tk.id).slice(0, 17), cols[0].x, y + 15);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const titleShort = sanitizePdfText(tk.title).slice(0, 38);
    doc.text(titleShort, cols[1].x, y + 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(catMeta ? catMeta.label : tk.category), cols[1].x, y + 21);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    doc.text(
      sanitizePdfText(`${borMeta ? borMeta.code : tk.borough} - ${tk.address}`).slice(0, 28),
      cols[2].x,
      y + 15
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(tk.agency).slice(0, 11), cols[3].x, y + 15);

    const [sr, sg, sb] = getSeverityRgb(tk.severity);
    doc.setTextColor(sr, sg, sb);
    doc.text(tk.severity, cols[4].x, y + 15);

    const [str, stg, stb] = getStatusRgb(tk.status);
    doc.setTextColor(str, stg, stb);
    doc.text(sanitizePdfText(tk.status).slice(0, 11), cols[5].x, y + 15);

    const slaRgb: [number, number, number] =
      row.slaStatus === 'breached'
        ? [220, 38, 38]
        : row.slaStatus === 'at_risk'
        ? [217, 119, 6]
        : [5, 150, 105];
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(slaRgb[0], slaRgb[1], slaRgb[2]);
    doc.text(sanitizePdfText(row.slaCountdown).slice(0, 15), cols[6].x, y + 15);

    y += rowH;
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      'City Pulse Civic Intelligence PoC  |  85% Municipal SLA Compliance Target  |  Official Operations Summary',
      marginX,
      pageHeight - 20
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 20, {
      align: 'right',
    });
  }

  const fileName = `CityPulse-Dispatch-SLA-Summary-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
  return fileName;
}

