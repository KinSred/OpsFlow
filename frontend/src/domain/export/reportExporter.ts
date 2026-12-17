import type ExcelJSType from "exceljs"
import {
  isToleranceIssue,
  summarizeReconciliation,
  type IssueResolution,
  type ReconciliationIssue,
  type ReconRecord,
  type ResolutionStatus,
} from "../reconciliation/engine"
import type { CarrierCode } from "../import/normalization"
import { loadExcelJs } from "../import/spreadsheetParser"
import type { Locale } from "../../i18n/types"
import { en } from "../../i18n/en"
import { vi } from "../../i18n/vi"

export interface ExportIssueRow {
  record: ReconRecord
  issue: ReconciliationIssue
  resolution: IssueResolution
}

export interface ExportLocaleLabels {
  sheetSummary: string
  sheetExceptions: string
  sheetAllOrders: string
  metricCol: string
  valueCol: string
  metricRunName: string
  metricExportedAt: string
  metricTotalOrders: string
  metricMatchedOrders: string
  metricToleranceOrders: string
  metricToleranceNotes: string
  metricToleranceVariance: string
  metricExceptionOrders: string
  metricMatchRate: string
  metricTotalCodVariance: string
  metricNetCodVariance: string
  metricTotalRemittanceVariance: string
  metricTotalFeeVariance: string
  metricTotalFinancialVariance: string
  metricResolvedIssues: string
  colCarrier: string
  colTrackingCode: string
  colOrderCode: string
  colRecipient: string
  colRecordStatus: string
  colInternalCod: string
  colCarrierCod: string
  colCodDelta: string
  colInternalFee: string
  colCarrierFee: string
  colFeeDelta: string
  colIssueType: string
  colSeverity: string
  colField: string
  colInternalValue: string
  colCarrierValue: string
  colDifference: string
  colTolerance: string
  colResolutionStatus: string
  colAuditNote: string
  colUpdatedAt: string
  statusLabels: Record<ResolutionStatus, string>
  recordStatusLabels: Record<ReconRecord["status"], string>
  severityLabels: Record<ReconciliationIssue["severity"], string>
  issueTypeLabel: (issueType: ReconciliationIssue["issueType"]) => string
  fieldLabel: (fieldName: string) => string
  formatValue: (fieldName: string, value: string | number | null) => string | number
  formatDifference: (issue: ReconciliationIssue) => string | number
  formatTolerance: (tolerance: string) => string
}

/**
 * Prevents spreadsheet formula injection (CSV / Excel cells starting with =, +, -, @)
 * while leaving genuine numeric values untouched.
 */
export function sanitizeSpreadsheetCell(value: unknown): string | number {
  if (value === null || value === undefined) return ""
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  const str = String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`
  }
  return str
}

export function escapeCsvCell(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value)
  const str = String(safe)
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function serializeRowsToCsv(headers: string[], rows: Record<string, unknown>[]): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(",")
  const dataLines = rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(","))
  return "\uFEFF" + [headerLine, ...dataLines].join("\r\n") + "\r\n"
}

export function buildExceptionReportRows(
  items: ExportIssueRow[],
  labels: ExportLocaleLabels
): { headers: string[]; rows: Record<string, unknown>[] } {
  const headers = [
    labels.colCarrier,
    labels.colTrackingCode,
    labels.colOrderCode,
    labels.colRecipient,
    labels.colIssueType,
    labels.colSeverity,
    labels.colField,
    labels.colInternalValue,
    labels.colCarrierValue,
    labels.colDifference,
    labels.colTolerance,
    labels.colResolutionStatus,
    labels.colAuditNote,
    labels.colUpdatedAt,
  ]

  const rows = items.map(({ record, issue, resolution }) => ({
    [labels.colCarrier]: record.carrier,
    [labels.colTrackingCode]: record.trackingCode ?? "",
    [labels.colOrderCode]: record.orderCode ?? "",
    [labels.colRecipient]: record.recipientName ?? "",
    [labels.colIssueType]: labels.issueTypeLabel(issue.issueType),
    [labels.colSeverity]: labels.severityLabels[issue.severity],
    [labels.colField]: labels.fieldLabel(issue.fieldName),
    [labels.colInternalValue]: labels.formatValue(issue.fieldName, issue.internalValue),
    [labels.colCarrierValue]: labels.formatValue(issue.fieldName, issue.carrierValue),
    [labels.colDifference]: labels.formatDifference(issue),
    [labels.colTolerance]: labels.formatTolerance(issue.tolerance),
    [labels.colResolutionStatus]: labels.statusLabels[resolution.status],
    [labels.colAuditNote]: resolution.note,
    [labels.colUpdatedAt]: resolution.updatedAt,
  }))

  return { headers, rows }
}

export function buildAllOrdersReportRows(
  records: ReconRecord[],
  labels: ExportLocaleLabels
): { headers: string[]; rows: Record<string, unknown>[] } {
  const headers = [
    labels.colCarrier,
    labels.colTrackingCode,
    labels.colOrderCode,
    labels.colRecipient,
    labels.colRecordStatus,
    labels.colInternalCod,
    labels.colCarrierCod,
    labels.colCodDelta,
    labels.colInternalFee,
    labels.colCarrierFee,
    labels.colFeeDelta,
  ]

  const rows = records.map((rec) => {
    const intCod = Number(rec.internalRow?.cod_amount ?? 0)
    const carCod = Number(rec.carrierRow?.cod_amount ?? 0)
    const intFee = Number(rec.internalRow?.shipping_fee ?? 0)
    const carFee = Number(rec.carrierRow?.shipping_fee ?? 0)
    const codDelta = rec.internalRow && rec.carrierRow ? carCod - intCod : rec.carrierRow ? carCod : -intCod
    const feeDelta = rec.internalRow && rec.carrierRow ? carFee - intFee : rec.carrierRow ? carFee : -intFee

    return {
      [labels.colCarrier]: rec.carrier,
      [labels.colTrackingCode]: rec.trackingCode ?? "",
      [labels.colOrderCode]: rec.orderCode ?? "",
      [labels.colRecipient]: rec.recipientName ?? "",
      [labels.colRecordStatus]: labels.recordStatusLabels[rec.status],
      [labels.colInternalCod]: intCod,
      [labels.colCarrierCod]: carCod,
      [labels.colCodDelta]: codDelta,
      [labels.colInternalFee]: intFee,
      [labels.colCarrierFee]: carFee,
      [labels.colFeeDelta]: feeDelta,
    }
  })

  return { headers, rows }
}

export function buildSummaryReportRows(
  runName: string,
  records: ReconRecord[],
  resolutions: Record<string, IssueResolution>,
  labels: ExportLocaleLabels,
  exportedAtIso: string
): Record<string, unknown>[] {
  const summary = summarizeReconciliation(records, resolutions)
  return [
    { [labels.metricCol]: labels.metricRunName, [labels.valueCol]: runName },
    { [labels.metricCol]: labels.metricExportedAt, [labels.valueCol]: exportedAtIso },
    { [labels.metricCol]: labels.metricTotalOrders, [labels.valueCol]: summary.totalOrders },
    { [labels.metricCol]: labels.metricMatchedOrders, [labels.valueCol]: summary.matchedOrders },
    { [labels.metricCol]: labels.metricToleranceOrders, [labels.valueCol]: summary.matchedWithToleranceOrders },
    { [labels.metricCol]: labels.metricToleranceNotes, [labels.valueCol]: summary.toleranceIssueCount },
    { [labels.metricCol]: labels.metricToleranceVariance, [labels.valueCol]: summary.toleranceVariance },
    { [labels.metricCol]: labels.metricExceptionOrders, [labels.valueCol]: summary.exceptionOrders },
    { [labels.metricCol]: labels.metricMatchRate, [labels.valueCol]: `${summary.matchRate}%` },
    { [labels.metricCol]: labels.metricTotalCodVariance, [labels.valueCol]: summary.totalCodVariance },
    { [labels.metricCol]: labels.metricNetCodVariance, [labels.valueCol]: summary.netCodVariance },
    { [labels.metricCol]: labels.metricTotalRemittanceVariance, [labels.valueCol]: summary.totalRemittanceVariance },
    { [labels.metricCol]: labels.metricTotalFeeVariance, [labels.valueCol]: summary.totalFeeVariance },
    { [labels.metricCol]: labels.metricTotalFinancialVariance, [labels.valueCol]: summary.totalFinancialVariance },
    {
      [labels.metricCol]: labels.metricResolvedIssues,
      [labels.valueCol]: `${summary.resolutionCounts.resolved} / ${summary.resolutionCounts.total}`,
    },
  ]
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportExceptionsCsv(
  items: ExportIssueRow[],
  labels: ExportLocaleLabels,
  locale: Locale,
  filenamePrefix = "OpsFlow_Exceptions"
): void {
  const { headers, rows } = buildExceptionReportRows(items, labels)
  const csv = serializeRowsToCsv(headers, rows)
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const stamp = new Date().toISOString().slice(0, 10)
  triggerBrowserDownload(blob, `${filenamePrefix}_${locale.toUpperCase()}_${stamp}.csv`)
}

function styleExcelWorksheet(
  ws: ExcelJSType.Worksheet,
  headers: string[],
  rows: Record<string, unknown>[],
  options: {
    vndColumns?: Set<string>
    signedVndColumns?: Set<string>
  } = {}
): void {
  const headerRow = ws.addRow(headers.map((h) => sanitizeSpreadsheetCell(h)))
  headerRow.height = 24
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 }
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F5E7A" },
    }
    cell.alignment = { vertical: "middle", horizontal: "left" }
    cell.border = {
      bottom: { style: "thin", color: { argb: "FF0B465C" } },
    }
  })

  const maxLengths = headers.map((h) => h.length + 3)

  rows.forEach((row, rowIndex) => {
    const values = headers.map((h, colIdx) => {
      const safe = sanitizeSpreadsheetCell(row[h])
      const textLen = String(safe).length + 2
      if (textLen > maxLengths[colIdx]) {
        maxLengths[colIdx] = textLen
      }
      return safe
    })

    const excelRow = ws.addRow(values)
    excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headers[colNumber - 1] ?? ""
      if (rowIndex % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF7F9FB" },
        }
      }
      cell.border = {
        bottom: { style: "hair", color: { argb: "FFDCE4EE" } },
      }
      if (typeof cell.value === "number") {
        cell.alignment = { vertical: "middle", horizontal: "right" }
        if (options.signedVndColumns?.has(header)) {
          cell.numFmt = "+#,##0;-#,##0;0"
        } else if (options.vndColumns?.has(header)) {
          cell.numFmt = "#,##0"
        }
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" }
      }
    })
  })

  headers.forEach((_, idx) => {
    const col = ws.getColumn(idx + 1)
    col.width = Math.max(12, Math.min(44, maxLengths[idx] ?? 16))
  })

  ws.views = [{ state: "frozen", ySplit: 1 }]
  if (headers.length > 0 && rows.length > 0) {
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: rows.length + 1, column: headers.length },
    }
  }
}

export async function buildReconciliationWorkbook(params: {
  runName: string
  records: ReconRecord[]
  issueItems: ExportIssueRow[]
  resolutions: Record<string, IssueResolution>
  labels: ExportLocaleLabels
  nowIso?: string
}): Promise<ExcelJSType.Workbook> {
  const ExcelJS = await loadExcelJs()
  const nowIso = params.nowIso ?? new Date().toISOString()

  const summaryRows = buildSummaryReportRows(
    params.runName,
    params.records,
    params.resolutions,
    params.labels,
    nowIso
  )
  const exceptionsPayload = buildExceptionReportRows(params.issueItems, params.labels)
  const ordersPayload = buildAllOrdersReportRows(params.records, params.labels)

  const wb = new ExcelJS.Workbook()
  wb.creator = "OpsFlow"
  wb.created = new Date(nowIso)

  // Sheet 1: Summary
  const wsSummary = wb.addWorksheet(params.labels.sheetSummary.slice(0, 31))
  const summaryHeaders = [params.labels.metricCol, params.labels.valueCol]
  styleExcelWorksheet(wsSummary, summaryHeaders, summaryRows, {
    vndColumns: new Set([params.labels.valueCol]),
  })
  // Override signed net COD row format in Summary
  wsSummary.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    const metricVal = String(row.getCell(1).value ?? "")
    const valCell = row.getCell(2)
    if (metricVal === params.labels.metricNetCodVariance && typeof valCell.value === "number") {
      valCell.numFmt = "+#,##0;-#,##0;0"
    }
  })

  // Sheet 2: Exceptions
  const wsExceptions = wb.addWorksheet(params.labels.sheetExceptions.slice(0, 31))
  styleExcelWorksheet(wsExceptions, exceptionsPayload.headers, exceptionsPayload.rows, {
    vndColumns: new Set([params.labels.colInternalValue, params.labels.colCarrierValue]),
    signedVndColumns: new Set([params.labels.colDifference]),
  })

  // Sheet 3: All Orders
  const wsOrders = wb.addWorksheet(params.labels.sheetAllOrders.slice(0, 31))
  styleExcelWorksheet(wsOrders, ordersPayload.headers, ordersPayload.rows, {
    vndColumns: new Set([
      params.labels.colInternalCod,
      params.labels.colCarrierCod,
      params.labels.colInternalFee,
      params.labels.colCarrierFee,
    ]),
    signedVndColumns: new Set([params.labels.colCodDelta, params.labels.colFeeDelta]),
  })

  return wb
}

export async function exportReconciliationXlsx(params: {
  runName: string
  records: ReconRecord[]
  issueItems: ExportIssueRow[]
  resolutions: Record<string, IssueResolution>
  labels: ExportLocaleLabels
  locale: Locale
  filenamePrefix?: string
}): Promise<void> {
  const nowIso = new Date().toISOString()
  const wb = await buildReconciliationWorkbook({ ...params, nowIso })
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  const stamp = nowIso.slice(0, 10)
  const prefix = params.filenamePrefix ?? "OpsFlow_Reconciliation_Report"
  triggerBrowserDownload(blob, `${prefix}_${params.locale.toUpperCase()}_${stamp}.xlsx`)
}

export interface CarrierClaimSummary {
  carrier: CarrierCode
  issueCount: number
  orderCount: number
  totalClaimAmount: number
  signedNetImpact: number
  text: string
}

function formatClaimVnd(amount: number, locale: Locale, signed = false): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0
  const prefix = signed && num > 0 ? "+" : ""
  const formatted = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(num)
  return `${prefix}${formatted} ₫`
}

function formatClaimIssueDiff(issue: ReconciliationIssue, locale: Locale): string {
  const t = locale === "vi" ? vi : en
  if (issue.issueType === "STATUS_MISMATCH") {
    const map = t.canonicalStatus as Record<string, string>
    const intLabel = typeof issue.internalValue === "string" ? (map[issue.internalValue] ?? issue.internalValue) : "—"
    const carLabel = typeof issue.carrierValue === "string" ? (map[issue.carrierValue] ?? issue.carrierValue) : "—"
    return `${intLabel} -> ${carLabel}`
  }
  const numeric = typeof issue.signedDifference === "number" ? issue.signedDifference : issue.difference
  if (typeof numeric === "number") {
    if (issue.fieldName === "weight") {
      const prefix = numeric > 0 ? "+" : ""
      return `${prefix}${new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(numeric)} g`
    }
    if (issue.fieldName === "delivery_date") {
      const prefix = numeric > 0 ? "+" : ""
      return `${prefix}${numeric} ${locale === "vi" ? "ngày" : Math.abs(numeric) === 1 ? "day" : "days"}`
    }
    return formatClaimVnd(numeric, locale, true)
  }
  return "—"
}

function isFinancialIssue(issue: ReconciliationIssue): boolean {
  return (
    issue.issueType === "COD_MISMATCH" ||
    issue.issueType === "COD_REMITTANCE_MISMATCH" ||
    issue.issueType === "SHIPPING_FEE_MISMATCH" ||
    issue.issueType === "SURCHARGE_MISMATCH" ||
    issue.issueType === "MISSING_IN_CARRIER_STATEMENT" ||
    issue.issueType === "MISSING_IN_INTERNAL_DATA"
  )
}

/**
 * Generates a bilingual (EN / VI) carrier dispute claim draft ready to paste into
 * GHN / GHTK / ViettelPost / J&T / SPX support tickets or reconciliation emails.
 */
export function generateCarrierClaimText(
  items: ExportIssueRow[],
  carrier: CarrierCode,
  locale: Locale,
  runName?: string
): CarrierClaimSummary {
  const t = locale === "vi" ? vi : en
  const carrierName = t.carriers[carrier]

  const filtered = items.filter(
    (item) => item.record.carrier === carrier && !isToleranceIssue(item.issue)
  )

  const uniqueOrders = new Set(
    filtered.map((item) => item.record.trackingCode || item.record.orderCode || item.record.id)
  )

  let totalClaimAmount = 0
  let signedNetImpact = 0

  for (const { issue } of filtered) {
    if (!isFinancialIssue(issue) || typeof issue.difference !== "number") continue
    totalClaimAmount += issue.difference
    if (typeof issue.signedDifference === "number") {
      signedNetImpact += issue.signedDifference
    }
  }

  const batchLabel = runName || (locale === "vi" ? "Kỳ đối soát hiện tại" : "Current settlement batch")
  const dateStamp = new Date().toISOString().slice(0, 10)

  if (filtered.length === 0) {
    return {
      carrier,
      issueCount: 0,
      orderCount: 0,
      totalClaimAmount: 0,
      signedNetImpact: 0,
      text:
        locale === "vi"
          ? `Không có ngoại lệ cần khiếu nại cho nhà vận chuyển ${carrierName}.`
          : `No blocking discrepancies to claim for ${carrierName}.`,
    }
  }

  const lines: string[] = []

  if (locale === "vi") {
    lines.push(`Tiêu đề: [Yêu cầu đối soát] ${carrierName} — ${uniqueOrders.size} vận đơn sai lệch (${batchLabel})`)
    lines.push("")
    lines.push(`Kính gửi Bộ phận Đối soát & CSKH ${carrierName},`)
    lines.push("")
    lines.push(
      `Qua kiểm tra bảng kê kỳ "${batchLabel}" (ngày lập: ${dateStamp}), chúng tôi ghi nhận ${filtered.length} sai lệch trên ${uniqueOrders.size} vận đơn với tổng giá trị chênh lệch cần tra soát là ${formatClaimVnd(totalClaimAmount, "vi")}.`
    )
    lines.push("")
    lines.push("DANH SÁCH VẬN ĐƠN CẦN TRA SOÁT:")
    lines.push("STT | Mã vận đơn | Mã đơn hàng | Loại sai lệch | Nội bộ | Đối tác | Chênh lệch (+/-) | Ghi chú")
    lines.push("--- | --- | --- | --- | --- | --- | --- | ---")
  } else {
    lines.push(`Subject: [Reconciliation Claim] ${carrierName} — ${uniqueOrders.size} discrepant shipment(s) (${batchLabel})`)
    lines.push("")
    lines.push(`Dear ${carrierName} Reconciliation & Support Team,`)
    lines.push("")
    lines.push(
      `Following our audit of settlement batch "${batchLabel}" (date: ${dateStamp}), we identified ${filtered.length} discrepancy item(s) across ${uniqueOrders.size} shipment(s) with a total financial exposure of ${formatClaimVnd(totalClaimAmount, "en")}.`
    )
    lines.push("")
    lines.push("DISCREPANT SHIPMENTS:")
    lines.push("# | Waybill | Order Code | Discrepancy | Internal | Carrier | Variance (+/-) | Audit Note")
    lines.push("--- | --- | --- | --- | --- | --- | --- | ---")
  }

  filtered.forEach(({ record, issue, resolution }, idx) => {
    const waybill = record.trackingCode || "—"
    const orderCode = record.orderCode || "—"
    const issueLabel = t.issueTypes[issue.issueType].label
    const intVal = formatRawValueForClaim(issue.fieldName, issue.internalValue, locale)
    const carVal = formatRawValueForClaim(issue.fieldName, issue.carrierValue, locale)
    const diffStr = formatClaimIssueDiff(issue, locale)
    const note = resolution.note ? resolution.note.replace(/\r?\n/g, " ") : "—"
    lines.push(`${idx + 1} | ${waybill} | ${orderCode} | ${issueLabel} | ${intVal} | ${carVal} | ${diffStr} | ${note}`)
  })

  lines.push("")
  if (locale === "vi") {
    lines.push(`Tổng giá trị yêu cầu kiểm tra / hoàn điều chỉnh: ${formatClaimVnd(totalClaimAmount, "vi")}`)
    lines.push("Đề nghị Quý đối tác kiểm tra lại chứng từ giao hàng, cước phí và phản hồi phương án bù trừ trong kỳ đối soát gần nhất.")
    lines.push("")
    lines.push("Trân trọng,")
    lines.push("Bộ phận Vận hành & Kế toán Đối soát")
  } else {
    lines.push(`Total Disputed Financial Exposure: ${formatClaimVnd(totalClaimAmount, "en")}`)
    lines.push("Please review delivery proof (POD), billed weight/rate cards, and confirm the adjustment in the next payout cycle.")
    lines.push("")
    lines.push("Best regards,")
    lines.push("Operations & Reconciliation Accounting Team")
  }

  return {
    carrier,
    issueCount: filtered.length,
    orderCount: uniqueOrders.size,
    totalClaimAmount,
    signedNetImpact,
    text: lines.join("\n"),
  }
}

function formatRawValueForClaim(
  fieldName: string,
  val: string | number | null,
  locale: Locale
): string {
  const t = locale === "vi" ? vi : en
  if (val === null || val === undefined || val === "" || val === "N/A") return "—"
  if (fieldName === "status" && typeof val === "string") {
    const map = t.canonicalStatus as Record<string, string>
    return map[val] ?? val
  }
  if (
    typeof val === "number" &&
    (fieldName === "cod_amount" ||
      fieldName === "shipping_fee" ||
      fieldName === "surcharge" ||
      fieldName === "cod_remittance")
  ) {
    return formatClaimVnd(val, locale, false)
  }
  if (typeof val === "number" && fieldName === "weight") {
    return `${new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(val)} g`
  }
  return String(val)
}
