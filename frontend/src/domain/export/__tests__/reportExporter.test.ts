import { describe, expect, it } from "vitest"
import {
  buildExceptionReportRows,
  buildSummaryReportRows,
  escapeCsvCell,
  sanitizeSpreadsheetCell,
  serializeRowsToCsv,
} from "../reportExporter"
import { buildDemoReconciliation } from "../../demo/demoDatasets"
import { en } from "../../../i18n/en"
import { vi } from "../../../i18n/vi"
import { buildExportLocaleLabels } from "../../../i18n/useI18n"

describe("reportExporter", () => {
  it("neutralizes spreadsheet formula injection on strings while keeping numbers intact", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)")
    expect(sanitizeSpreadsheetCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0")
    expect(sanitizeSpreadsheetCell("@alert")).toBe("'@alert")
    expect(sanitizeSpreadsheetCell(-45000)).toBe(-45000)
    expect(sanitizeSpreadsheetCell(150000)).toBe(150000)
  })

  it("quotes CSV cells containing commas, quotes, or newlines and prepends UTF-8 BOM", () => {
    expect(escapeCsvCell('Note, "urgent"')).toBe('"Note, ""urgent"""')
    const csv = serializeRowsToCsv(["Mã đơn", "Ghi chú"], [
      { "Mã đơn": "SO-2404", "Ghi chú": "Lệch COD, cần tra soát" },
    ])
    expect(csv.startsWith("\uFEFF")).toBe(true)
    expect(csv).toContain('"Lệch COD, cần tra soát"')
  })

  it("builds localized EN and VI report headers and rows accurately", () => {
    const { records } = buildDemoReconciliation("ghn")
    const items = records.flatMap((record) =>
      record.issues.map((issue) => ({
        record,
        issue,
        resolution: { status: "investigating" as const, note: "Ticket #882", updatedAt: "2026-10-10T09:00:00Z" },
      }))
    )

    const enLabels = buildExportLocaleLabels(en)
    const viLabels = buildExportLocaleLabels(vi)

    const enPayload = buildExceptionReportRows(items, enLabels)
    const viPayload = buildExceptionReportRows(items, viLabels)

    expect(enPayload.headers).toContain("Tracking Code")
    expect(enPayload.headers).toContain("Resolution Status")
    expect(enPayload.rows[0]["Resolution Status"]).toBe("Investigating")
    expect(enPayload.rows[0]["Audit Note"]).toBe("Ticket #882")

    expect(viPayload.headers).toContain("Mã vận đơn")
    expect(viPayload.headers).toContain("Trạng thái xử lý")
    expect(viPayload.rows[0]["Trạng thái xử lý"]).toBe("Đang kiểm tra")

    const summaryRows = buildSummaryReportRows("Demo GHN", records, {}, enLabels, "2026-10-10T09:00:00Z")
    expect(summaryRows.some((r) => r["Metric"] === "Total Orders Reconciled")).toBe(true)
  })
})
