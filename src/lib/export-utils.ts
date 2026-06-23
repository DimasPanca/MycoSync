'use client'

import type { ReportData } from './reports'
import { formatCurrency } from './utils'

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Rows shared by CSV + XLSX exports. */
function buildRows(report: ReportData): (string | number)[][] {
  const rows: (string | number)[][] = []
  rows.push([`MycoSync Monthly Report — ${report.monthLabel}`])
  rows.push([])
  rows.push(['Summary'])
  rows.push(['Total Harvest (kg)', report.summary.totalHarvestKg.toFixed(2)])
  rows.push(['Total Revenue (IDR)', Math.round(report.summary.totalRevenue)])
  rows.push(['Waste Revenue (IDR)', Math.round(report.summary.wasteRevenue)])
  rows.push(['Batches Completed', report.summary.batchesCompleted])
  rows.push(['Batches Failed', report.summary.batchesFailed])
  rows.push(['Success Rate (%)', report.summary.successRate.toFixed(1)])
  rows.push([])
  rows.push(['ROI'])
  rows.push(['Revenue (IDR)', Math.round(report.roi.revenue)])
  rows.push(['Cost (IDR)', Math.round(report.roi.cost)])
  rows.push(['Profit (IDR)', Math.round(report.roi.profit)])
  rows.push(['ROI (%)', report.roi.roiPercent.toFixed(1)])
  rows.push([])
  rows.push(['Per-Member Breakdown'])
  rows.push(['Member', 'Role', 'Harvests', 'Weight (kg)', 'Revenue (IDR)'])
  for (const m of report.members) {
    rows.push([m.name, m.role, m.harvestCount, m.totalWeightKg.toFixed(2), Math.round(m.revenue)])
  }
  return rows
}

export function exportReportCSV(report: ReportData) {
  const rows = buildRows(report)
  const csv = rows
    .map((r) =>
      r
        .map((cell) => {
          const s = String(cell)
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
        })
        .join(',')
    )
    .join('\n')
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `mycosync-report-${report.month}.csv`)
}

export async function exportReportXLSX(report: ReportData) {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.aoa_to_sheet(buildRows(report))
  ws['!cols'] = [{ wch: 24 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 16 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Report')
  XLSX.writeFile(wb, `mycosync-report-${report.month}.xlsx`)
}

export async function exportReportPDF(report: ReportData) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const left = 48
  let y = 56

  doc.setFontSize(18)
  doc.setTextColor('#1A5319')
  doc.text('MycoSync', left, y)
  doc.setFontSize(12)
  doc.setTextColor('#508D4E')
  doc.text(`Monthly Report — ${report.monthLabel}`, left, (y += 20))

  doc.setDrawColor('#80AF81')
  doc.line(left, (y += 12), 547, y)

  // Summary
  doc.setFontSize(13)
  doc.setTextColor('#1A5319')
  doc.text('Summary', left, (y += 28))
  doc.setFontSize(10)
  doc.setTextColor('#333')
  const sum = report.summary
  const summaryLines = [
    `Total harvest: ${sum.totalHarvestKg.toFixed(2)} kg`,
    `Total revenue: ${formatCurrency(sum.totalRevenue)}`,
    `Waste revenue: ${formatCurrency(sum.wasteRevenue)}`,
    `Batches completed: ${sum.batchesCompleted}   |   failed: ${sum.batchesFailed}`,
    `Success rate: ${sum.successRate.toFixed(1)}%`,
  ]
  for (const line of summaryLines) doc.text(line, left, (y += 16))

  // ROI
  doc.setFontSize(13)
  doc.setTextColor('#1A5319')
  doc.text('Return on Investment', left, (y += 28))
  doc.setFontSize(10)
  doc.setTextColor('#333')
  const roiLines = [
    `Revenue: ${formatCurrency(report.roi.revenue)}`,
    `Cost: ${formatCurrency(report.roi.cost)}  (baglog ${formatCurrency(report.roi.baglogCost)} + ops ${formatCurrency(report.roi.operationalCost)})`,
    `Profit: ${formatCurrency(report.roi.profit)}`,
    `ROI: ${report.roi.roiPercent.toFixed(1)}%`,
  ]
  for (const line of roiLines) doc.text(line, left, (y += 16))

  // Member table
  doc.setFontSize(13)
  doc.setTextColor('#1A5319')
  doc.text('Per-Member Breakdown', left, (y += 28))
  y += 10

  const cols = [left, left + 170, left + 260, left + 350, left + 440]
  doc.setFontSize(9)
  doc.setTextColor('#666')
  doc.text('Member', cols[0], y)
  doc.text('Role', cols[1], y)
  doc.text('Harvests', cols[2], y)
  doc.text('Weight', cols[3], y)
  doc.text('Revenue', cols[4], y)
  doc.setDrawColor('#ddd')
  doc.line(left, (y += 6), 547, y)

  doc.setTextColor('#222')
  for (const m of report.members) {
    y += 16
    if (y > 780) {
      doc.addPage()
      y = 56
    }
    doc.text(m.name.slice(0, 26), cols[0], y)
    doc.text(m.role, cols[1], y)
    doc.text(String(m.harvestCount), cols[2], y)
    doc.text(`${m.totalWeightKg.toFixed(1)} kg`, cols[3], y)
    doc.text(formatCurrency(m.revenue), cols[4], y)
  }
  if (report.members.length === 0) {
    doc.setTextColor('#999')
    doc.text('No harvest activity this month.', left, (y += 16))
  }

  doc.save(`mycosync-report-${report.month}.pdf`)
}
