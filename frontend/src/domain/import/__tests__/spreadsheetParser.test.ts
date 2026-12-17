import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import {
  assertSupportedSpreadsheetName,
  extractTableFromMatrix,
  LEGACY_XLS_ERROR_CODE,
  parseCsvToMatrix,
  parseSpreadsheetFile,
  unwrapExcelCellValue,
} from "../spreadsheetParser"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const samplesDir = path.resolve(__dirname, "../../../../public/samples")

describe("spreadsheetParser (ExcelJS + CSV)", () => {
  it("parses bundled ViettelPost .xlsx sample with banner rows and multi-sheet selection", async () => {
    const filePath = path.join(samplesDir, "viettelpost_statement.xlsx")
    const buf = fs.readFileSync(filePath)
    const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)

    const fakeFile = {
      name: "viettelpost_statement.xlsx",
      size: buf.byteLength,
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      text: async () => "",
      arrayBuffer: async () => arrayBuffer,
    }

    const { parseResult, allRows } = await parseSpreadsheetFile(fakeFile, "carrier")

    expect(parseResult.metadata.sheetNames).toEqual(["Chi tiết đối soát", "Tổng hợp kỳ"])
    expect(parseResult.metadata.selectedSheet).toBe("Chi tiết đối soát")
    expect(parseResult.metadata.detectedHeaderRowIndex).toBe(4) // Row 5 after 4 banner rows
    expect(parseResult.metadata.headerRowIndex).toBe(4)
    expect(allRows).toHaveLength(9)
    expect(parseResult.preview.columns).toContain("Mã bưu gửi")
    expect(parseResult.preview.columns).toContain("Số tiền thu hộ")

    // Verify sheet switching works cleanly
    const { parseResult: summarySheet } = await parseSpreadsheetFile(fakeFile, "carrier", {
      sheetName: "Tổng hợp kỳ",
    })
    expect(summarySheet.metadata.selectedSheet).toBe("Tổng hợp kỳ")
    expect(summarySheet.preview.columns).toEqual(["Chỉ tiêu", "Giá trị"])
    expect(summarySheet.totalRows).toBe(4)
  })

  it("blocks legacy binary .xls files with dedicated security error code", () => {
    expect(() => assertSupportedSpreadsheetName("legacy_statement.xls")).toThrow(
      LEGACY_XLS_ERROR_CODE
    )
    expect(assertSupportedSpreadsheetName("modern.xlsx")).toBe("xlsx")
    expect(assertSupportedSpreadsheetName("export.CSV")).toBe("csv")
  })

  it("auto-detects header row on CSV files containing leading title/banner rows", () => {
    const csv = [
      "\uFEFFBẢNG KÊ ĐỐI SOÁT GHN",
      "Kỳ: 01/12/2026 - 15/12/2026",
      "Mã Vận Đơn GHN,Mã Đơn Hàng Khách Hàng,Tiền Thu Hộ (COD),Phí Giao Hàng,Trạng Thái Đơn Hàng",
      "GHN-001,SO-001,450000,28000,Giao thành công",
      "GHN-002,SO-002,320000,25000,Giao thành công",
    ].join("\n")

    const matrix = parseCsvToMatrix(csv)
    const table = extractTableFromMatrix(matrix, "carrier")

    expect(table.detectedHeaderRowIndex).toBe(2)
    expect(table.columns).toContain("Mã Vận Đơn GHN")
    expect(table.rows).toHaveLength(2)
    expect(table.rows[0]["Mã Vận Đơn GHN"]).toBe("GHN-001")
  })

  it("unwraps ExcelJS richText, formula result, hyperlink, and error cell values", () => {
    expect(unwrapExcelCellValue({ richText: [{ text: "GHN" }, { text: "-01" }] })).toBe("GHN-01")
    expect(unwrapExcelCellValue({ formula: "SUM(A1:A2)", result: 150000 })).toBe(150000)
    expect(unwrapExcelCellValue({ text: "SO-100", hyperlink: "https://example.com" })).toBe("SO-100")
    expect(unwrapExcelCellValue({ error: "#DIV/0!" })).toBe("")
  })
})
