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
    aliases: ["ma don hang", "ma don", "order_code", "order_id", "order code", "ma noi bo", "so don"],
  },
  {
    id: "tracking_code",
    label: "Mã vận đơn",
    labelEn: "Tracking code",
    type: "string",
    required: false,
    aliases: ["ma van don", "tracking_code", "tracking", "waybill", "bill_code", "ma buu gui"],
  },
  {
    id: "carrier",
    label: "Đơn vị vận chuyển",
    labelEn: "Carrier",
    type: "string",
    required: false,
    aliases: ["don vi van chuyen", "nha van chuyen", "carrier", "dvvc", "hang van chuyen", "doi tac"],
  },
  {
    id: "recipient_name",
    label: "Tên người nhận",
    labelEn: "Recipient name",
    type: "string",
    required: false,
    aliases: ["ten nguoi nhan", "nguoi nhan", "recipient", "recipient_name", "khach hang", "customer"],
  },
  {
    id: "recipient_phone",
    label: "Số điện thoại",
    labelEn: "Phone",
    type: "string",
    required: false,
    aliases: ["so dien thoai", "sdt", "dien thoai", "phone", "recipient_phone"],
  },
  {
    id: "raw_address",
    label: "Địa chỉ giao",
    labelEn: "Delivery address",
    type: "string",
    required: false,
    aliases: ["dia chi giao", "dia chi", "delivery address", "address", "raw_address"],
  },
  {
    id: "shipping_fee",
    label: "Phí vận chuyển dự kiến",
    labelEn: "Expected shipping fee",
    type: "money",
    required: false,
    aliases: ["phi van chuyen du kien", "phi van chuyen", "phi ship", "phi giao hang", "shipping_fee", "cuoc phi", "cuoc"],
  },
  {
    id: "cod_amount",
    label: "Tiền thu hộ (COD)",
    labelEn: "COD amount",
    type: "money",
    required: false,
    aliases: ["tien thu ho (cod)", "tien thu ho", "cod_amount", "cod", "thu ho", "so tien thu ho"],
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
    aliases: ["trang thai", "status", "tinh trang", "trang thai don"],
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
      "ma van don",
      "ma buu gui",
      "ma phieu gui",
      "ma dh",
      "tracking_code",
      "tracking",
      "waybill",
      "bill_code",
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
      "ma don hang",
      "ma don tham chieu",
      "ma tham chieu",
      "ma kh",
      "ma don",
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
    aliases: ["don vi van chuyen", "nha van chuyen", "carrier", "dvvc"],
  },
  {
    id: "shipping_fee",
    label: "Cước phí",
    labelEn: "Shipping fee",
    type: "money",
    required: true,
    aliases: [
      "phi giao hang",
      "phi van chuyen",
      "phi ship",
      "cuoc phi",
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
    aliases: ["tien thu ho (cod)", "tien thu ho", "so tien thu ho", "tien cod", "cod_amount", "thu ho", "cod"],
  },
  {
    id: "surcharge",
    label: "Phụ phí",
    labelEn: "Surcharge",
    type: "money",
    required: false,
    aliases: ["phu phi", "phi tra hang", "phi bao hiem", "phi chuyen hoan", "surcharge"],
  },
  {
    id: "cod_remittance",
    label: "Tiền đối soát thực nhận",
    labelEn: "Net COD remittance",
    type: "money",
    required: false,
    aliases: ["tien doi soat", "tien chuyen khoan", "tien thuc nhan", "cod_remittance", "remittance", "doi soat"],
  },
  {
    id: "weight",
    label: "Khối lượng tính phí",
    labelEn: "Billed weight",
    type: "number",
    required: false,
    aliases: ["can nang", "khoi luong", "trong luong", "vtl", "weight"],
  },
  {
    id: "status",
    label: "Trạng thái",
    labelEn: "Carrier status",
    type: "string",
    required: true,
    aliases: ["trang thai don hang", "trang thai dh", "trang thai", "status", "tinh trang"],
  },
  {
    id: "delivery_date",
    label: "Ngày giao",
    labelEn: "Delivery date",
    type: "date",
    required: false,
    aliases: ["ngay giao", "ngay hoan thanh", "ngay phat", "delivery_date", "date"],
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

export function getStandardFields(sourceType: SourceType): StandardFieldDefinition[] {
  return sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema
}
