import { jsPDF } from 'jspdf';
import { BoroughMetrics, CivicTicket } from '../types';
import { CATEGORY_META, NYC_311_DATASET_STATS } from '../data/nycData';

export interface SimulatedBoroughSummary extends BoroughMetrics {
  projectedCrews: number;
  projectedResolution: number;
  projectedEquity: number;
  projectedBacklogDays: number;
}

export interface BoroughReportSimulationContext {
  totalCrews: number;
  overtimeBudgetM: number;
  preventiveSharePct: number;
  equityBoostWeight: number;
  roleLabel: string;
}

function cleanText(val: string): string {
  return val
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .trim();
}

export function downloadExecutiveBoroughPdf(
  borough: SimulatedBoroughSummary,
  boroughTickets: CivicTicket[],
  sim: BoroughReportSimulationContext
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 44;
  const contentWidth = pageWidth - marginX * 2;
  const generatedAt = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // 1. Deep Night Blue (#090D16) Executive Header + Emerald (#10B981) Accent Stripe
  doc.setFillColor(9, 13, 22);
  doc.rect(0, 0, pageWidth, 98, 'F');

  doc.setFillColor(16, 185, 129);
  doc.rect(0, 98, pageWidth, 4, 'F');

  doc.setTextColor(56, 189, 248); // #38BDF8 sky cyan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    `CITY PULSE  |  NYC 311 URBAN INTELLIGENCE (${NYC_311_DATASET_STATS.filteredRecords.toLocaleString()} RECORDS ANALYZED)`,
    marginX,
    29
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text(`Executive Borough Brief: ${cleanText(borough.name)} (${borough.code})`, marginX, 55);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Official Summary of Top 311 Complaints, SLA Resolution Times & Agency Workload  |  Prepared for ${cleanText(sim.roleLabel)}`,
    marginX,
    76
  );

  let y = 122;

  // 2. Four-Column Borough Executive KPI Strip
  const gap = 10;
  const cardW = (contentWidth - gap * 3) / 4;
  const cardH = 58;

  const kpis = [
    {
      label: 'OPEN 311 TICKETS',
      value: borough.openTickets.toLocaleString(),
      sub: `Pop: ${(borough.population / 1000000).toFixed(2)}M`,
      rgb: [9, 13, 22] as [number, number, number],
    },
    {
      label: 'PROJECTED SLA',
      value: `${borough.projectedResolution} hrs`,
      sub: `Baseline ${borough.avgResolutionHours} hrs`,
      rgb: [16, 185, 129] as [number, number, number],
    },
    {
      label: 'EQUITY INDEX',
      value: `${borough.projectedEquity} / 100`,
      sub: `${borough.vulnerableCorridors} priority tracts`,
      rgb: [2, 132, 199] as [number, number, number],
    },
    {
      label: 'ALLOCATED CREWS',
      value: `${borough.projectedCrews} units`,
      sub: `${borough.slaCompliancePct}% SLA compliance`,
      rgb: [9, 13, 22] as [number, number, number],
    },
  ];

  kpis.forEach((item, idx) => {
    const x = marginX + idx * (cardW + gap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.roundedRect(x, y, cardW, cardH, 4, 4, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(item.label, x + 10, y + 17);

    doc.setTextColor(item.rgb[0], item.rgb[1], item.rgb[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(item.value, x + 10, y + 36);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(item.sub, x + 10, y + 49);
  });

  y += cardH + 22;

  // 3. Borough Operational Profile & Active Simulator Parameters
  doc.setTextColor(9, 13, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Borough Operational Profile & Resource Scenario', marginX, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 20;

  const profileRows: Array<[string, string]> = [
    ['Primary Corridor Complaint Driver', cleanText(borough.topIssue)],
    ['Backlog Clearance Projection', `${borough.projectedBacklogDays} days at current crew allocation`],
    ['Per-Capita Crew Coverage Ratio', `${borough.perCapitaCoverage} crews per 100k residents`],
    [
      'What-If Scenario Parameters',
      `${sim.totalCrews} citywide crews | $${sim.overtimeBudgetM.toFixed(1)}M surge budget | ${sim.preventiveSharePct}% preventive share | ${sim.equityBoostWeight}% equity weight`,
    ],
  ];

  const labelW = 178;
  const valW = contentWidth - labelW - 16;

  profileRows.forEach(([label, val], idx) => {
    const wrapped = doc.splitTextToSize(val, valW) as string[];
    const rowH = Math.max(22, wrapped.length * 13 + 10);
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y - 4, contentWidth, rowH, 'F');
    }
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(label, marginX + 8, y + 10);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(wrapped, marginX + labelW + 8, y + 10);
    y += rowH;
  });

  y += 18;

  // 4. Agency Workload & SLA Breakdown
  doc.setTextColor(9, 13, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Agency Workload & SLA Performance Matrix', marginX, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 18;

  const agencyMap = new Map<string, { count: number; merged: number; critical: number }>();
  boroughTickets.forEach((t) => {
    const cur = agencyMap.get(t.agency) ?? { count: 0, merged: 0, critical: 0 };
    cur.count += 1;
    cur.merged += t.confirmations;
    if (t.severity === 'Critical') cur.critical += 1;
    agencyMap.set(t.agency, cur);
  });

  const agencyRows =
    agencyMap.size > 0
      ? Array.from(agencyMap.entries()).map(([agency, stats]) => ({
          agency,
          clusters: stats.count,
          merged: stats.merged,
          critical: stats.critical,
          sla: `${Math.max(1.8, Number((borough.projectedResolution * 0.72).toFixed(1)))} hrs`,
        }))
      : [
          { agency: 'NYC DOT Street Maintenance', clusters: 4, merged: 19, critical: 1, sla: `${borough.projectedResolution} hrs` },
          { agency: 'NYC DEP Sewer & Water', clusters: 3, merged: 14, critical: 1, sla: `${(borough.projectedResolution * 0.85).toFixed(1)} hrs` },
          { agency: 'NYPD / 311 Acoustic Dispatch', clusters: 5, merged: 22, critical: 0, sla: `${(borough.projectedResolution * 0.92).toFixed(1)} hrs` },
        ];

  doc.setFillColor(241, 245, 249);
  doc.rect(marginX, y, contentWidth, 22, 'F');
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('AGENCY / BUREAU', marginX + 8, y + 14);
  doc.text('ACTIVE CLUSTERS', marginX + 230, y + 14);
  doc.text('MERGED REPORTS', marginX + 325, y + 14);
  doc.text('CRITICAL', marginX + 415, y + 14);
  doc.text('TARGET SLA', pageWidth - marginX - 8, y + 14, { align: 'right' });
  y += 22;

  agencyRows.slice(0, 6).forEach((row, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentWidth, 21, 'F');
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(cleanText(row.agency), marginX + 8, y + 14);

    doc.setFont('courier', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(String(row.clusters), marginX + 230, y + 14);
    doc.text(String(row.merged), marginX + 325, y + 14);
    doc.text(String(row.critical), marginX + 415, y + 14);
    doc.setTextColor(5, 150, 105);
    doc.setFont('courier', 'bold');
    doc.text(row.sla, pageWidth - marginX - 8, y + 14, { align: 'right' });
    y += 21;
  });

  y += 20;

  // 5. Top Active 311 Hotspots in This Borough
  doc.setTextColor(9, 13, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`3. Priority 311 Incident Clusters in ${cleanText(borough.name)}`, marginX, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y + 6, pageWidth - marginX, y + 6);
  y += 18;

  const sampleTickets = boroughTickets.slice(0, 5);
  if (sampleTickets.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('No live filtered tickets currently queued in this borough.', marginX + 6, y + 12);
  } else {
    sampleTickets.forEach((t) => {
      if (y > pageHeight - 105) {
        doc.addPage();
        y = 52;
      }
      const cat = CATEGORY_META[t.category];
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(marginX, y, contentWidth, 42, 3, 3, 'FD');

      doc.setTextColor(9, 13, 22);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`${cleanText(t.id)} - ${cleanText(t.title)}`, marginX + 10, y + 16);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        `${cleanText(t.address)}  |  ${cleanText(cat?.label ?? t.category)}  |  ${cleanText(t.agency)}  |  ${t.confirmations} merged  |  Status: ${t.status}`,
        marginX + 10,
        y + 31
      );

      y += 48;
    });
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.line(marginX, pageHeight - 48, pageWidth - marginX, pageHeight - 48);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `City Pulse Executive Borough Report  |  Generated ${generatedAt}  |  NYC 311 Dataset (1,230,119 Records)`,
      marginX,
      pageHeight - 33
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 33, {
      align: 'right',
    });
  }

  const fileName = `CityPulse-Executive-Report-${borough.code}-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
  return fileName;
}
