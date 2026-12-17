import { describe, expect, it } from "vitest"
import {
  buildExceptionReportRows,
  buildReconciliationWorkbook,
  buildSummaryReportRows,
  escapeCsvCell,
  generateCarrierClaimText,
  sanitizeSpreadsheetCell,
  serializeRowsToCsv,
} from "../reportExporter"
import { buildDemoReconciliation } from "../../demo/demoDatasets"
import { isToleranceIssue } from "../../reconciliation/engine"
import { loadExcelJs } from "../../import/spreadsheetParser"
import { en } from "../../../i18n/en"
import { vi } from "../../../i18n/vi"
import {
  buildExportLocaleLabels,
  formatIssueDifference,
  formatIssueTolerance,
  formatIssueValue,
} from "../../../i18n/useI18n"

describe("reportExporter", () => {
  it("neutralizes spreadsheet formula injection on strings while keeping numbers intact", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)")
    expect(sanitizeSpreadsheetCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0")
    expect(sanitizeSpreadsheetCell("-1+2")).toBe("'-1+2")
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

  it("builds localized EN and VI report headers and signed variance rows accurately", () => {
    const { records } = buildDemoReconciliation("ghn")
    const items = records.flatMap((record) =>
      record.issues
        .filter((issue) => !isToleranceIssue(issue))
        .map((issue) => ({
          record,
          issue,
          resolution: { status: "investigating" as const, note: "=HYPERLINK(\"bad\")", updatedAt: "2026-10-10T09:00:00Z" },
        }))
    )

    const enLabels = buildExportLocaleLabels(en, "en")
    const viLabels = buildExportLocaleLabels(vi, "vi")

    const enPayload = buildExceptionReportRows(items, enLabels)
    const viPayload = buildExceptionReportRows(items, viLabels)

    expect(enPayload.headers).toContain("Tracking Code")
    expect(enPayload.headers).toContain("Signed Variance (+/-)")
    expect(enPayload.rows[0]["Resolution Status"]).toBe("Investigating")
    expect(enPayload.rows[0]["Severity"]).toBe("High")

    // Check negative signed COD shortfall on SO-2404 (-85000)
    const codRowEn = enPayload.rows.find((r) => r["Order Code"] === "SO-2404")
    expect(codRowEn?.["Signed Variance (+/-)"]).toBe(-85000)

    expect(viPayload.headers).toContain("Mã vận đơn")
    expect(viPayload.headers).toContain("Chênh lệch có dấu (+/-)")
    const statusIssueRowVi = viPayload.rows.find((r) => r["Loại sai lệch"] === vi.issueTypes.STATUS_MISMATCH.label)
    expect(statusIssueRowVi?.["Giá trị nội bộ"]).toBe("Hoàn hàng")
    expect(statusIssueRowVi?.["Giá trị đối tác"]).toBe("Đang giao")
    expect(statusIssueRowVi?.["Chênh lệch có dấu (+/-)"]).toBe("Hoàn hàng → Đang giao")
    expect(statusIssueRowVi?.["Dung sai"]).toBe("Tuyệt đối")

    const summaryRows = buildSummaryReportRows("Demo GHN", records, {}, enLabels, "2026-10-10T09:00:00Z")
    expect(summaryRows.some((r) => r["Metric"] === "Within-Tolerance Notes (Isolated)")).toBe(true)
    expect(summaryRows.some((r) => r["Metric"] === "Net COD Remittance Variance (VND)")).toBe(true)
  })

  it("exports a styled multi-sheet ExcelJS .xlsx workbook with formula sanitization and VND formats", async () => {
    const { records } = buildDemoReconciliation("multi")
    const issueItems = records.flatMap((record) =>
      record.issues
        .filter((issue) => !isToleranceIssue(issue))
        .map((issue) => ({
          record,
          issue,
          resolution: {
            status: "open" as const,
            note: issue.issueType === "COD_MISMATCH" ? "=SUM(1,2)" : "Checked",
            updatedAt: "2026-12-12T10:00:00Z",
          },
        }))
    )

    const wb = await buildReconciliationWorkbook({
      runName: "Dec Audit",
      records,
      issueItems,
      resolutions: {},
      labels: buildExportLocaleLabels(en, "en"),
      nowIso: "2026-12-12T10:00:00Z",
    })

    const buffer = await wb.xlsx.writeBuffer()
    const ExcelJS = await loadExcelJs()
    const reloaded = new ExcelJS.Workbook()
    await reloaded.xlsx.load(buffer)

    expect(reloaded.worksheets.map((ws) => ws.name)).toEqual(["Summary", "Exceptions", "All Orders"])

    const excSheet = reloaded.getWorksheet("Exceptions")!
    expect(excSheet.getRow(1).getCell(1).font?.bold).toBe(true)

    // Verify formula injection neutralization persisted in XLSX cells
    let foundSanitizedFormula = false
    excSheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return
      const noteCell = String(row.getCell(13).value ?? "")
      if (noteCell === "'=SUM(1,2)") foundSanitizedFormula = true
    })
    expect(foundSanitizedFormula).toBe(true)

    const ordersSheet = reloaded.getWorksheet("All Orders")!
    expect(ordersSheet.rowCount).toBe(records.length + 1)
  })

  it("generates bilingual EN and VI carrier dispute claim drafts grouped by carrier", () => {
    const { records } = buildDemoReconciliation("multi")
    const allItems = records.flatMap((record) =>
      record.issues.map((issue) => ({
        record,
        issue,
        resolution: { status: "open" as const, note: "Need POD check", updatedAt: "" },
      }))
    )

    const ghnClaimEn = generateCarrierClaimText(allItems, "GHN", "en", "Dec Batch")
    expect(ghnClaimEn.carrier).toBe("GHN")
    expect(ghnClaimEn.issueCount).toBeGreaterThan(0)
    expect(ghnClaimEn.text).toContain("[Reconciliation Claim] GHN")
    expect(ghnClaimEn.text).toContain("GHN-240904")
    expect(ghnClaimEn.text).toContain("-85,000 ₫")
    // Tolerance item SO-2407 must NOT be included in dispute claim
    expect(ghnClaimEn.text).not.toContain("GHN-240907")

    const vtpClaimVi = generateCarrierClaimText(allItems, "ViettelPost", "vi", "Kỳ T12")
    expect(vtpClaimVi.text).toContain("[Yêu cầu đối soát] ViettelPost")
    expect(vtpClaimVi.text).toContain("VTP-551402")
    expect(vtpClaimVi.text).toContain("VTP-551408")
  })

  it("formats tolerance, signed dates, and N/A values cleanly across EN and VI", () => {
    expect(formatIssueTolerance("Exact", "vi", vi)).toBe("Tuyệt đối")
    expect(formatIssueTolerance("Exact", "en", en)).toBe("Exact match")
    expect(formatIssueTolerance("5,000 VND", "vi", vi)).toBe("5.000 ₫")
    expect(formatIssueTolerance("5,000 VND", "en", en)).toBe("5,000 ₫")
    expect(formatIssueTolerance("1d", "vi", vi)).toBe("1 ngày")
    expect(formatIssueTolerance("2d", "en", en)).toBe("2 days")
    expect(formatIssueTolerance("N/A", "vi", vi)).toBeNull()
    expect(formatIssueValue("statement_row", "N/A", "vi", vi)).toBe("—")

    const dateDiff = formatIssueDifference(
      {
        id: "x",
        issueType: "DELIVERY_DATE_MISMATCH",
        category: "status",
        severity: "medium",
        fieldName: "delivery_date",
        internalValue: "2026-12-10",
        carrierValue: "2026-12-14",
        difference: 4,
        signedDifference: 4,
        tolerance: "1d",
        explanation: "",
        recommendedAction: "",
      },
      "vi",
      vi
    )
    expect(dateDiff).toBe("+4 ngày")
  })
})
