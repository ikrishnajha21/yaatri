import { jsPDF } from 'jspdf';
import type { TripPlan } from '../types/trip';
import { computeBudgetSummary, computeExpenseSettlements, formatClock12h } from './tripUtils';

/** Sanitizes strings for jsPDF WinAnsi built-in fonts so arrows/symbols never garble. */
function pdfSafe(input: string): string {
  return String(input ?? '')
    .replace(/→/g, '->')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '-')
    .replace(/·/g, '|')
    .replace(/₹/g, 'INR ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

/**
 * Generates and downloads a clean styled PDF travel guide for the active YaaTri trip (Feature 25).
 * Uses RGB arrays aligned with the canonical palette (no raw hex outside tokens.css).
 */
export function downloadTripPdfGuide(trip: TripPlan): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  let y = 0;

  const ensureSpace = (needed = 48) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      doc.setFillColor(251, 247, 238);
      doc.rect(0, 0, pageW, pageH, 'F');
      y = margin;
    }
  };

  // Page 1 ivory canvas
  doc.setFillColor(251, 247, 238);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Deep forest header band
  doc.setFillColor(23, 74, 52);
  doc.rect(0, 0, pageW, 122, 'F');
  doc.setDrawColor(196, 154, 69);
  doc.setLineWidth(1.5);
  doc.line(0, 122, pageW, 122);

  doc.setTextColor(196, 154, 69);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('YAATRI WINTER TRAVEL GUIDE  |  ATHARVA UNIVERSITY', margin, 36);

  doc.setTextColor(251, 247, 238);
  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  const titleLines = doc.splitTextToSize(pdfSafe(trip.title), pageW - margin * 2);
  doc.text(titleLines.slice(0, 1), margin, 72);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    pdfSafe(
      `${trip.destinations.join(' -> ')}  |  ${trip.startDate} to ${trip.endDate}  |  ${trip.travelers.length} travelers  |  ${trip.season}`
    ),
    margin,
    98
  );

  y = 152;
  doc.setTextColor(36, 33, 30);
  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  const summaryLines = doc.splitTextToSize(pdfSafe(trip.summary), pageW - margin * 2);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 15 + 14;

  // Budget summary bar
  const budget = computeBudgetSummary(trip);
  doc.setFillColor(242, 236, 224);
  doc.roundedRect(margin, y, pageW - margin * 2, 52, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(23, 74, 52);
  doc.text('BUDGET SUMMARY (INR)', margin + 14, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(36, 33, 30);
  doc.text(
    pdfSafe(
      `Cap: INR ${Math.round(budget.totalCap).toLocaleString('en-IN')}    |    Logged: INR ${Math.round(budget.totalActual).toLocaleString('en-IN')}    |    Per person: INR ${Math.round(budget.perTravelerActual).toLocaleString('en-IN')}`
    ),
    margin + 14,
    y + 38
  );
  y += 76;

  // Day-wise Itinerary
  for (const day of trip.days) {
    ensureSpace(84);
    doc.setFillColor(140, 27, 34);
    doc.rect(margin, y, 4, 22, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(23, 74, 52);
    doc.text(pdfSafe(`Day ${day.dayNumber}: ${day.city} - ${day.theme}`), margin + 12, y + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 95, 88);
    doc.text(pdfSafe(day.date), pageW - margin - 60, y + 14);
    y += 32;

    for (const item of day.items) {
      ensureSpace(54);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(36, 33, 30);
      doc.text(
        pdfSafe(`${formatClock12h(item.startTime)} - ${formatClock12h(item.endTime)}   ${item.title}`),
        margin + 12,
        y
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(140, 27, 34);
      doc.text(`INR ${Math.round(item.costInr).toLocaleString('en-IN')}`, pageW - margin - 72, y);
      y += 14;

      doc.setTextColor(80, 76, 70);
      const desc = doc.splitTextToSize(
        pdfSafe(
          `${item.location} | ${item.category} | Hours ${item.openTime}-${item.closeTime} - ${item.description}`
        ),
        pageW - margin * 2 - 20
      );
      doc.text(desc, margin + 12, y);
      y += desc.length * 12 + 10;
    }
    y += 8;
  }

  // Group settlement summary
  const { transfers } = computeExpenseSettlements(trip);
  if (transfers.length > 0) {
    ensureSpace(80);
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(23, 74, 52);
    doc.text('Group Expense Settlements', margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(36, 33, 30);
    for (const t of transfers) {
      ensureSpace(18);
      doc.text(
        pdfSafe(`- ${t.fromName} pays ${t.toName}: INR ${Math.round(t.amountInr).toLocaleString('en-IN')}`),
        margin + 10,
        y
      );
      y += 16;
    }
    y += 12;
  }

  // Packing & Documents
  ensureSpace(90);
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(23, 74, 52);
  doc.text('Packing & Travel Documents', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(36, 33, 30);
  for (const p of trip.packingList) {
    ensureSpace(16);
    doc.text(pdfSafe(`${p.packed ? '[x]' : '[ ]'} ${p.label} - ${p.reason}`), margin + 10, y);
    y += 14;
  }
  y += 6;
  for (const c of trip.checklist) {
    ensureSpace(16);
    doc.text(pdfSafe(`${c.done ? '[x]' : '[ ]'} ${c.label} (${c.kind})`), margin + 10, y);
    y += 14;
  }

  // Footer emergency line
  ensureSpace(40);
  y += 12;
  doc.setDrawColor(196, 154, 69);
  doc.line(margin, y, pageW - margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(95, 90, 82);
  const emergency = trip.destinationInfo
    .map((d) => `${d.name}: Police ${d.emergencyPolice}, Medical ${d.emergencyMedical}`)
    .join('  |  ');
  const emLines = doc.splitTextToSize(
    pdfSafe(`Emergency: ${emergency}  |  Sample prices are illustrative estimates.`),
    pageW - margin * 2
  );
  doc.text(emLines, margin, y);

  const safeSlug = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 42);
  doc.save(`yaatri-${safeSlug || 'travel-guide'}.pdf`);
}
