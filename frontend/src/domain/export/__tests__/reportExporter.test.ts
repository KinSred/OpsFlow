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
import {
  buildExportLocaleLabels,
  formatIssueTolerance,
  formatIssueValue,
} from "../../../i18n/useI18n"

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

    const enLabels = buildExportLocaleLabels(en, "en")
    const viLabels = buildExportLocaleLabels(vi, "vi")

    const enPayload = buildExceptionReportRows(items, enLabels)
    const viPayload = buildExceptionReportRows(items, viLabels)

    expect(enPayload.headers).toContain("Tracking Code")
    expect(enPayload.headers).toContain("Resolution Status")
    expect(enPayload.rows[0]["Resolution Status"]).toBe("Investigating")
    expect(enPayload.rows[0]["Audit Note"]).toBe("Ticket #882")
    expect(enPayload.rows[0]["Severity"]).toBe("High")
    expect(enPayload.rows[0]["Field"]).toBe("Shipping fee")

    expect(viPayload.headers).toContain("Mã vận đơn")
    expect(viPayload.headers).toContain("Trạng thái xử lý")
    expect(viPayload.rows[0]["Trạng thái xử lý"]).toBe("Đang kiểm tra")
    expect(viPayload.rows[0]["Mức độ"]).toBe("Cao")
    expect(viPayload.rows[0]["Trường dữ liệu"]).toBe("Phí vận chuyển")

    const statusIssueRowVi = viPayload.rows.find((r) => r["Loại sai lệch"] === vi.issueTypes.STATUS_MISMATCH.label)
    expect(statusIssueRowVi?.["Giá trị nội bộ"]).toBe("Hoàn hàng")
    expect(statusIssueRowVi?.["Giá trị đối tác"]).toBe("Đang giao")
    expect(statusIssueRowVi?.["Chênh lệch"]).toBe("Hoàn hàng → Đang giao")
    expect(statusIssueRowVi?.["Dung sai"]).toBe("Tuyệt đối")

    const summaryRows = buildSummaryReportRows("Demo GHN", records, {}, enLabels, "2026-10-10T09:00:00Z")
    expect(summaryRows.some((r) => r["Metric"] === "Total Orders Reconciled")).toBe(true)
  })

  it("formats tolerance and N/A values cleanly across EN and VI", () => {
    expect(formatIssueTolerance("Exact", "vi", vi)).toBe("Tuyệt đối")
    expect(formatIssueTolerance("Exact", "en", en)).toBe("Exact match")
    expect(formatIssueTolerance("5,000 VND", "vi", vi)).toBe("5.000 ₫")
    expect(formatIssueTolerance("5,000 VND", "en", en)).toBe("5,000 ₫")
    expect(formatIssueTolerance("N/A", "vi", vi)).toBeNull()
    expect(formatIssueValue("statement_row", "N/A", "vi", vi)).toBe("—")
  })
})
