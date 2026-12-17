import {
  summarizeReconciliation,
  type IssueResolution,
  type ReconciliationIssue,
  type ReconRecord,
  type ResolutionStatus,
} from "../reconciliation/engine"
import type { Locale } from "../../i18n/types"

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
  metricExceptionOrders: string
  metricMatchRate: string
  metricTotalCodVariance: string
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
  colInternalFee: string
  colCarrierFee: string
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
 * while leaving numeric values untouched.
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
    labels.colInternalFee,
    labels.colCarrierFee,
  ]

  const rows = records.map((rec) => ({
    [labels.colCarrier]: rec.carrier,
    [labels.colTrackingCode]: rec.trackingCode ?? "",
    [labels.colOrderCode]: rec.orderCode ?? "",
    [labels.colRecipient]: rec.recipientName ?? "",
    [labels.colRecordStatus]: labels.recordStatusLabels[rec.status],
    [labels.colInternalCod]: Number(rec.internalRow?.cod_amount ?? 0),
    [labels.colCarrierCod]: Number(rec.carrierRow?.cod_amount ?? 0),
    [labels.colInternalFee]: Number(rec.internalRow?.shipping_fee ?? 0),
    [labels.colCarrierFee]: Number(rec.carrierRow?.shipping_fee ?? 0),
  }))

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
    { [labels.metricCol]: labels.metricExceptionOrders, [labels.valueCol]: summary.exceptionOrders },
    { [labels.metricCol]: labels.metricMatchRate, [labels.valueCol]: `${summary.matchRate}%` },
    { [labels.metricCol]: labels.metricTotalCodVariance, [labels.valueCol]: summary.totalCodVariance },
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

export async function exportReconciliationXlsx(params: {
  runName: string
  records: ReconRecord[]
  issueItems: ExportIssueRow[]
  resolutions: Record<string, IssueResolution>
  labels: ExportLocaleLabels
  locale: Locale
  filenamePrefix?: string
}): Promise<void> {
  const XLSX = await import("xlsx")
  const nowIso = new Date().toISOString()

  const summaryRows = buildSummaryReportRows(
    params.runName,
    params.records,
    params.resolutions,
    params.labels,
    nowIso
  )
  const exceptionsPayload = buildExceptionReportRows(params.issueItems, params.labels)
  const ordersPayload = buildAllOrdersReportRows(params.records, params.labels)

  const sanitizeRows = (rows: Record<string, unknown>[]) =>
    rows.map((row) => {
      const next: Record<string, string | number> = {}
      for (const [k, v] of Object.entries(row)) {
        next[k] = sanitizeSpreadsheetCell(v)
      }
      return next
    })

  const wb = XLSX.utils.book_new()
  const wsSummary = XLSX.utils.json_to_sheet(sanitizeRows(summaryRows))
  const wsExceptions = XLSX.utils.json_to_sheet(sanitizeRows(exceptionsPayload.rows), {
    header: exceptionsPayload.headers,
  })
  const wsOrders = XLSX.utils.json_to_sheet(sanitizeRows(ordersPayload.rows), {
    header: ordersPayload.headers,
  })

  XLSX.utils.book_append_sheet(wb, wsSummary, params.labels.sheetSummary.slice(0, 31))
  XLSX.utils.book_append_sheet(wb, wsExceptions, params.labels.sheetExceptions.slice(0, 31))
  XLSX.utils.book_append_sheet(wb, wsOrders, params.labels.sheetAllOrders.slice(0, 31))

  const stamp = nowIso.slice(0, 10)
  const prefix = params.filenamePrefix ?? "OpsFlow_Reconciliation_Report"
  XLSX.writeFile(wb, `${prefix}_${params.locale.toUpperCase()}_${stamp}.xlsx`)
}
