import type { InferenceResult } from "./ImportEngine"

const internalShipmentSchema = [
  { id: "order_code", label: "Mã đơn hàng", type: "string", required: true, aliases: ["ma don", "order_id", "order code", "mã đơn", "mã nội bộ"] },
  { id: "tracking_code", label: "Mã vận đơn", type: "string", required: false, aliases: ["ma van don", "tracking", "bill_code", "mã vận đơn"] },
  { id: "recipient_name", label: "Tên người nhận", type: "string", required: false, aliases: ["ten nguoi nhan", "nguoi nhan", "khach hang"] },
  { id: "recipient_phone", label: "Số điện thoại", type: "string", required: false, aliases: ["sdt", "dien thoai", "phone"] },
  { id: "raw_address", label: "Địa chỉ", type: "string", required: false, aliases: ["dia chi", "địa chỉ giao", "delivery address"] },
  { id: "shipping_fee", label: "Phí vận chuyển dự kiến", type: "money", required: false, aliases: ["phi ship", "shipping_fee", "cước", "phí vận chuyển"] },
  { id: "cod_amount", label: "Tiền thu hộ (COD)", type: "money", required: false, aliases: ["tien thu ho", "cod", "thu hộ"] },
  { id: "weight", label: "Khối lượng", type: "number", required: false, aliases: ["khoi luong", "trong luong", "weight", "kg", "gram"] },
  { id: "status", label: "Trạng thái", type: "string", required: true, aliases: ["trang thai", "status", "tình trạng"] },
]

const carrierStatementSchema = [
  { id: "tracking_code", label: "Mã vận đơn", type: "string", required: true, aliases: ["ma van don", "tracking", "bill_code", "mã vận đơn", "mã phiếu gửi"] },
  { id: "order_code", label: "Mã đơn hàng", type: "string", required: false, aliases: ["ma don", "order_id", "order code", "mã đơn tham chiếu", "khách hàng"] },
  { id: "shipping_fee", label: "Cước phí", type: "money", required: true, aliases: ["cước", "phí vận chuyển", "tổng phí", "phí dịch vụ", "fee"] },
  { id: "cod_amount", label: "COD", type: "money", required: true, aliases: ["tien thu ho", "cod", "thu hộ", "tiền hàng"] },
  { id: "surcharge", label: "Phụ phí", type: "money", required: false, aliases: ["phu phi", "phí trả hàng", "phí bảo hiểm", "surcharge"] },
  { id: "cod_remittance", label: "Tiền đối soát", type: "money", required: false, aliases: ["tiền chuyển khoản", "tiền thực nhận", "đối soát", "thanh toán"] },
  { id: "weight", label: "Khối lượng tính phí", type: "number", required: true, aliases: ["khoi luong", "trọng lượng", "vtl", "weight"] },
  { id: "status", label: "Trạng thái", type: "string", required: true, aliases: ["trang thai", "status", "tình trạng", "ghi chú"] },
  { id: "delivery_date", label: "Ngày giao", type: "date", required: false, aliases: ["ngay giao", "hoàn thành", "ngày phát", "date"] },
]

function normalizeString(str: string): string {
  return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
}

export type SourceType = "internal" | "carrier"

export function inferColumns(columns: string[], sampleRows: Record<string, any>[], sourceType: SourceType): InferenceResult[] {
  const schema = sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema

  return columns.map(col => {
    const normCol = normalizeString(col)
    
    // Simple heuristic matching
    let bestMatch = null
    let highestScore = 0

    for (const field of schema) {
      if (normalizeString(field.label) === normCol || field.id === normCol) {
        bestMatch = field
        highestScore = 100
        break
      }

      for (const alias of field.aliases) {
        if (normCol.includes(normalizeString(alias))) {
          if (highestScore < 80) {
            bestMatch = field
            highestScore = 80
          }
        }
      }
    }

    const sampleValues = sampleRows.slice(0, 3).map(row => row[col]).filter(v => v !== undefined && v !== null && v !== "")

    let confidence: InferenceResult["confidence"] = "none"
    let reason = "Không tìm thấy mẫu phù hợp"

    if (highestScore === 100) {
      confidence = "high"
      reason = "Khớp hoàn toàn với tên cột chuẩn"
    } else if (highestScore >= 80) {
      confidence = "medium"
      reason = "Tương tự với alias phổ biến"
    }

    return {
      sourceColumn: col,
      inferredField: bestMatch ? bestMatch.id : null,
      confidence,
      reason,
      sampleValues,
    }
  })
}

export function getStandardFields(sourceType: SourceType) {
  return sourceType === "internal" ? internalShipmentSchema : carrierStatementSchema
}
