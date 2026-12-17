import type { InferenceReasonCode, InferenceResult } from "./ImportEngine"
import { stripDiacritics } from "./normalization"

export interface StandardFieldDefinition {
  id: string
  label: string
  labelEn: string
  type: "string" | "money" | "number" | "date"
  required: boolean
  aliases: string[]
}

export const internalShipmentSchema: StandardFieldDefinition[] = [
  {
    id: "order_code",
    label: "Mã đơn hàng",
    labelEn: "Order code",
    type: "string",
    required: true,
    aliases: [
      "ma don hang",
      "ma don shopee",
      "ma don sapo",
      "ma don kiotviet",
      "ma hoa don",
      "so hoa don",
      "ma don",
      "order_code",
      "order_id",
      "order code",
      "order sn",
      "order_sn",
      "ma noi bo",
      "so don",
    ],
  },
  {
    id: "tracking_code",
    label: "Mã vận đơn",
    labelEn: "Tracking code",
    type: "string",
    required: false,
    aliases: [
      "ma van don",
      "ma van chuyen",
      "ma van don jt",
      "ma van don spx",
      "spx tracking number",
      "tracking number",
      "tracking_code",
      "tracking",
      "waybill",
      "bill_code",
      "billcode",
      "ma bill",
      "ma buu gui",
    ],
  },
  {
    id: "carrier",
    label: "Đơn vị vận chuyển",
    labelEn: "Carrier",
    type: "string",
    required: false,
    aliases: [
      "don vi van chuyen",
      "doi tac giao hang",
      "don vi giao hang",
      "nha van chuyen",
      "shipping provider",
      "shipping carrier",
      "carrier",
      "dvvc",
      "dtgh",
      "hang van chuyen",
      "doi tac",
    ],
  },
  {
    id: "recipient_name",
    label: "Tên người nhận",
    labelEn: "Recipient name",
    type: "string",
    required: false,
    aliases: [
      "ten nguoi nhan",
      "nguoi nhan hang",
      "nguoi nhan",
      "ten khach hang",
      "buyer name",
      "consignee",
      "recipient",
      "recipient_name",
      "khach hang",
      "customer",
    ],
  },
  {
    id: "recipient_phone",
    label: "Số điện thoại",
    labelEn: "Phone",
    type: "string",
    required: false,
    aliases: [
      "so dien thoai",
      "dien thoai khach hang",
      "sdt nguoi nhan",
      "so dt",
      "sdt",
      "dien thoai",
      "buyer phone",
      "phone",
      "recipient_phone",
    ],
  },
  {
    id: "raw_address",
    label: "Địa chỉ giao",
    labelEn: "Delivery address",
    type: "string",
    required: false,
    aliases: ["dia chi giao", "dia chi nhan", "dia chi", "delivery address", "address", "raw_address"],
  },
  {
    id: "shipping_fee",
    label: "Phí vận chuyển dự kiến",
    labelEn: "Expected shipping fee",
    type: "money",
    required: false,
    aliases: [
      "phi van chuyen du kien",
      "phi tra dtgh",
      "phi van chuyen",
      "phi ship",
      "phi giao hang",
      "estimated shipping fee",
      "shipping_fee",
      "cuoc van chuyen",
      "cuoc phi",
      "cuoc",
    ],
  },
  {
    id: "surcharge",
    label: "Phụ phí dự kiến",
    labelEn: "Expected surcharge",
    type: "money",
    required: false,
    aliases: [
      "phu phi du kien",
      "phu phi",
      "phi bao hiem",
      "estimated surcharge",
      "expected surcharge",
      "surcharge",
    ],
  },
  {
    id: "cod_amount",
    label: "Tiền thu hộ (COD)",
    labelEn: "COD amount",
    type: "money",
    required: false,
    aliases: [
      "tien thu ho (cod)",
      "tien thu ho cod",
      "tien thu ho",
      "thu ho cod",
      "cod thu ho",
      "gia tri thu ho",
      "cod_amount",
      "cod",
      "thu ho",
      "so tien thu ho",
    ],
  },
  {
    id: "weight",
    label: "Khối lượng",
    labelEn: "Weight",
    type: "number",
    required: false,
    aliases: ["khoi luong", "trong luong", "can nang", "weight"],
  },
  {
    id: "status",
    label: "Trạng thái",
    labelEn: "Status",
    type: "string",
    required: true,
    aliases: [
      "trang thai giao hang",
      "trang thai van don",
      "trang thai don hang",
      "trang thai don",
      "trang thai",
      "order status",
      "delivery status",
      "status",
      "tinh trang",
    ],
  },
  {
    id: "delivery_date",
    label: "Ngày giao dự kiến",
    labelEn: "Delivery date",
    type: "date",
    required: false,
    aliases: [
      "ngay giao du kien",
      "ngay giao hang",
      "ngay giao",
      "ngay hoan thanh",
      "thoi gian giao hang",
      "expected delivery date",
      "delivery_date",
      "delivery date",
      "completed time",
      "ngay phat",
    ],
  },
]

export const carrierStatementSchema: StandardFieldDefinition[] = [
  {
    id: "tracking_code",
    label: "Mã vận đơn",
    labelEn: "Tracking code",
    type: "string",
    required: true,
    aliases: [
      "ma van don ghn",
      "ma van don jt",
      "ma van don j&t",
      "ma van don spx",
      "spx tracking number",
      "ma van don",
      "so van don",
      "ma van chuyen",
      "ma buu gui",
      "ma phieu gui",
      "ma dh",
      "waybill number",
      "waybill no",
      "tracking number",
      "tracking_code",
      "tracking",
      "waybill",
      "bill_code",
      "billcode",
      "ma bill",
    ],
  },
  {
    id: "order_code",
    label: "Mã đơn hàng",
    labelEn: "Order code",
    type: "string",
    required: false,
    aliases: [
      "ma don hang khach hang",
      "ma don hang shop",
      "ma don shopee",
      "ma don khach hang",
      "ma don hang",
      "ma don tham chieu",
      "ma tham chieu",
      "ma kh",
      "ma don",
      "order sn",
      "order_sn",
      "customer order id",
      "client order code",
      "merchant order id",
      "order_code",
      "order_id",
      "order code",
      "reference",
    ],
  },
  {
    id: "carrier",
    label: "Đơn vị vận chuyển",
    labelEn: "Carrier",
    type: "string",
    required: false,
    aliases: [
      "don vi van chuyen",
      "hang van chuyen",
      "doi tac giao hang",
      "nha van chuyen",
      "shipping carrier",
      "shipping provider",
      "carrier",
      "dvvc",
      "dtgh",
    ],
  },
  {
    id: "shipping_fee",
    label: "Cước phí",
    labelEn: "Shipping fee",
    type: "money",
    required: true,
    aliases: [
      "phi giao hang thuc te",
      "phi van chuyen thuc te",
      "actual shipping fee",
      "buyer paid shipping fee",
      "phi giao hang",
      "phi van chuyen",
      "phi ship",
      "cuoc van chuyen",
      "cuoc phi",
      "tong cuoc",
      "cuoc chinh",
      "tong phi",
      "phi dich vu",
      "shipping_fee",
      "fee",
      "cuoc",
    ],
  },
  {
    id: "cod_amount",
    label: "Tiền thu hộ (COD)",
    labelEn: "COD collected",
    type: "money",
    required: true,
    aliases: [
      "tien thu ho (cod)",
      "tien thu ho cod",
      "tien thu ho",
      "so tien thu ho",
      "thu ho cod",
      "gia tri cod",
      "tong thu ho",
      "tien cod",
      "cod collected",
      "cod value",
      "cod_amount",
      "cod amount",
      "thu ho",
      "cod",
    ],
  },
  {
    id: "surcharge",
    label: "Phụ phí",
    labelEn: "Surcharge",
    type: "money",
    required: false,
    aliases: [
      "phu phi",
      "phi tra hang",
      "phi bao hiem",
      "phi khai gia",
      "phi vuot can",
      "phi luu kho",
      "phi phat sinh",
      "phi chuyen hoan",
      "extra fee",
      "other fee",
      "insurance fee",
      "return fee",
      "surcharge",
    ],
  },
  {
    id: "cod_remittance",
    label: "Tiền đối soát thực nhận",
    labelEn: "Net COD remittance",
    type: "money",
    required: false,
    aliases: [
      "tien chuyen khoan thuc nhan",
      "tien doi soat",
      "tien chuyen khoan",
      "so tien thanh toan",
      "tien thanh toan",
      "tien thuc nhan",
      "thuc nhan",
      "net remittance",
      "net payout",
      "payout amount",
      "cod_remittance",
      "remittance",
      "doi soat",
    ],
  },
  {
    id: "weight",
    label: "Khối lượng tính phí",
    labelEn: "Billed weight",
    type: "number",
    required: false,
    aliases: [
      "khoi luong tinh cuoc",
      "khoi luong quy doi",
      "trong luong tinh phi",
      "billed weight",
      "chargeable weight",
      "actual weight",
      "can nang",
      "khoi luong",
      "trong luong",
      "vtl",
      "weight",
    ],
  },
  {
    id: "status",
    label: "Trạng thái",
    labelEn: "Carrier status",
    type: "string",
    required: true,
    aliases: [
      "trang thai don hang",
      "trang thai giao hang",
      "trang thai van don",
      "trang thai dh",
      "trang thai",
      "delivery status",
      "parcel status",
      "tinh trang giao hang",
      "status",
      "tinh trang",
    ],
  },
  {
    id: "delivery_date",
    label: "Ngày giao",
    labelEn: "Delivery date",
    type: "date",
    required: false,
    aliases: [
      "ngay giao hang thanh cong",
      "ngay phat thanh cong",
      "ngay giao hang",
      "ngay ky nhan",
      "ngay giao",
      "ngay hoan thanh",
      "ngay phat",
      "thoi gian giao hang",
      "completed time",
      "delivered at",
      "sign time",
      "delivery_date",
      "delivery date",
      "date",
    ],
  },
]

function normalizeHeader(str: string): string {
  return stripDiacritics(str)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

export type SourceType = "internal" | "carrier"

interface CandidateScore {
  colIndex: number
  fieldId: string
  score: number
  reasonCode: InferenceReasonCode
}

export function inferColumns(
  columns: string[],
  sampleRows: Record<string, unknown>[],
  sourceType: SourceType
): InferenceResult[] {
  const schema = sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema
  const candidates: CandidateScore[] = []

  columns.forEach((col, colIndex) => {
    const normCol = normalizeHeader(col)
    if (!normCol) return

    for (const field of schema) {
      const normLabel = normalizeHeader(field.label)
      const normLabelEn = normalizeHeader(field.labelEn)
      const normId = normalizeHeader(field.id)

      if (normCol === normId || normCol === normLabel || normCol === normLabelEn) {
        candidates.push({ colIndex, fieldId: field.id, score: 100, reasonCode: "exact_match" })
        continue
      }

      let bestAliasScore = 0
      let bestReason: InferenceReasonCode = "no_match"

      for (const alias of field.aliases) {
        const normAlias = normalizeHeader(alias)
        if (normCol === normAlias) {
          bestAliasScore = 98
          bestReason = "exact_match"
          break
        }
        if (normCol.includes(normAlias)) {
          // Prefer longer, more specific aliases so "tien thu ho (cod)" beats "cod"
          const specificity = Math.min(14, Math.floor(normAlias.length / 2))
          const score = 78 + specificity
          if (score > bestAliasScore) {
            bestAliasScore = score
            bestReason = "alias_match"
          }
        }
      }

      if (bestAliasScore > 0) {
        candidates.push({ colIndex, fieldId: field.id, score: bestAliasScore, reasonCode: bestReason })
      }
    }
  })

  // Greedily assign highest-scoring unique (column, field) pairs first
  candidates.sort((a, b) => b.score - a.score)
  const assignedCol = new Map<number, CandidateScore>()
  const usedFieldIds = new Set<string>()

  for (const cand of candidates) {
    if (assignedCol.has(cand.colIndex) || usedFieldIds.has(cand.fieldId)) continue
    assignedCol.set(cand.colIndex, cand)
    usedFieldIds.add(cand.fieldId)
  }

  return columns.map((col, idx) => {
    const match = assignedCol.get(idx)
    const sampleValues = sampleRows
      .slice(0, 3)
      .map((row) => row[col])
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")

    let confidence: InferenceResult["confidence"] = "none"
    let reasonCode: InferenceReasonCode = "no_match"
    let reason = "No matching standard field"

    if (match) {
      reasonCode = match.reasonCode
      if (match.score >= 95) {
        confidence = "high"
        reason = "Exact match with standard field"
      } else if (match.score >= 82) {
        confidence = "medium"
        reason = "Matched common carrier alias"
      } else {
        confidence = "low"
        reason = "Partial alias match"
      }
    }

    return {
      sourceColumn: col,
      inferredField: match ? match.fieldId : null,
      confidence,
      reasonCode,
      reason,
      sampleValues,
    }
  })
}

export interface HeaderRowDetection {
  headerRowIndex: number
  confidence: number
}

function looksNumericOrDateValue(val: unknown): boolean {
  if (typeof val === "number" || val instanceof Date) return true
  const s = String(val ?? "").trim()
  if (!s) return false
  if (/^[-+]?[\d.,\s]+(?:\s*(?:₫|đ|vnd|g|kg|%))?$/i.test(s)) return true
  if (/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.test(s)) return true
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T\s].*)?$/.test(s)) return true
  return false
}

/**
 * Scans up to the first 20 rows of a 2D spreadsheet/CSV matrix to automatically
 * locate the real header row, skipping Vietnamese carrier title/banner/period rows.
 */
export function detectHeaderRow(
  matrix: unknown[][],
  sourceType: SourceType
): HeaderRowDetection {
  const maxRows = Math.min(20, matrix.length)
  if (maxRows === 0) return { headerRowIndex: 0, confidence: 0 }

  const schema = sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema
  const requiredSet = new Set(schema.filter((f) => f.required).map((f) => f.id))

  let bestIndex = 0
  let bestScore = -Infinity
  let bestMatchedCount = 0
  let bestNonEmptyCount = 0

  for (let rowIdx = 0; rowIdx < maxRows; rowIdx++) {
    const rawRow = matrix[rowIdx]
    if (!Array.isArray(rawRow)) continue

    const cells = rawRow.map((cell) => {
      if (cell === null || cell === undefined) return ""
      if (cell instanceof Date) return cell.toISOString()
      return String(cell).replace(/^\uFEFF/, "").trim()
    })

    const nonEmptyPairs = rawRow
      .map((raw, idx) => ({ raw, text: cells[idx] ?? "" }))
      .filter((p) => p.text.length > 0)

    const nonEmptyCount = nonEmptyPairs.length
    if (nonEmptyCount < 2) continue

    const numericOrDateCount = nonEmptyPairs.filter((p) => looksNumericOrDateValue(p.raw)).length
    const textCellCount = nonEmptyCount - numericOrDateCount
    if (textCellCount < 2) continue

    const inferences = inferColumns(cells, [], sourceType)

    let score = 0
    let matchedCount = 0

    for (const inf of inferences) {
      if (!inf.inferredField) continue
      matchedCount++
      if (inf.reasonCode === "exact_match") {
        score += 15
      } else if (inf.reasonCode === "alias_match") {
        score += 9
      }
      if (requiredSet.has(inf.inferredField)) {
        score += 8
      }
    }

    if (matchedCount === 0) continue
    // Only skip past row 0 when a later row genuinely looks like a multi-column schema header
    if (rowIdx > 0 && matchedCount < 2) continue

    // Small reward for having multiple distinct text column names
    score += Math.min(6, textCellCount)

    // Penalize metadata lines such as "Kỳ đối soát: 01/12/2026"
    if (nonEmptyCount <= 3 && nonEmptyPairs.some((p) => p.text.includes(":"))) {
      score -= 12
    }

    // Penalize data/summary rows where at least half of cells are numeric or dates
    if (numericOrDateCount / nonEmptyCount >= 0.5) {
      score -= 25
    }

    if (score > bestScore) {
      bestScore = score
      bestIndex = rowIdx
      bestMatchedCount = matchedCount
      bestNonEmptyCount = nonEmptyCount
    }
  }

  if (bestScore <= 0 || bestMatchedCount === 0) {
    return { headerRowIndex: 0, confidence: 0 }
  }

  const denominator = Math.min(Math.max(bestNonEmptyCount, 2), 6)
  const confidence = Math.min(1, Math.round((bestMatchedCount / denominator) * 100) / 100)
  return { headerRowIndex: bestIndex, confidence }
}

export function getStandardFields(sourceType: SourceType): StandardFieldDefinition[] {
  return sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema
}
