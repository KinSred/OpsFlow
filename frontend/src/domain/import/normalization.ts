/**
 * Normalization Module
 * Cleans and standardizes raw carrier & ERP values into canonical formats.
 */

export type CanonicalStatus =
  | "pending"
  | "in_transit"
  | "delivered"
  | "delivery_failed"
  | "returned"
  | "cancelled"
  | "unknown"

export type CarrierCode = "GHN" | "GHTK" | "ViettelPost" | "Other"

export interface ColumnMappingInput {
  sourceColumn: string
  targetField: string | null
}

/**
 * Removes Vietnamese and Latin diacritics, mapping đ/Đ -> d/D.
 */
export function stripDiacritics(input: string): string {
  return input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

export function normalizeString(val: unknown): string {
  if (val === null || val === undefined) return ""
  return String(val).trim()
}

/**
 * Parses numbers from VND/USD/CSV strings including Vietnamese thousand dots
 * (e.g. "150.000 ₫", "1.250.000 VND"), comma thousands ("150,000", "1,250.50"),
 * and decimal kilograms ("0.85", "1,4").
 */
export function normalizeNumber(val: unknown): number {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : 0
  }

  const raw = normalizeString(val)
  if (!raw) return 0

  const isNegative = raw.startsWith("-") || (raw.startsWith("(") && raw.endsWith(")"))
  const cleaned = raw.replace(/[^0-9.,]/g, "")
  if (!cleaned) return 0

  const hasDot = cleaned.includes(".")
  const hasComma = cleaned.includes(",")

  let normalized = cleaned

  if (hasDot && hasComma) {
    const lastDot = cleaned.lastIndexOf(".")
    const lastComma = cleaned.lastIndexOf(",")
    if (lastComma > lastDot) {
      // European / Vietnamese format: 1.250.000,50
      normalized = cleaned.replace(/\./g, "").replace(",", ".")
    } else {
      // Standard US format: 1,250,000.50
      normalized = cleaned.replace(/,/g, "")
    }
  } else if (hasDot) {
    const parts = cleaned.split(".")
    if (parts.length > 2) {
      // Multiple dots: 1.250.000 -> thousands separators
      normalized = cleaned.replace(/\./g, "")
    } else if (/^[1-9]\d{0,2}\.\d{3}$/.test(cleaned)) {
      // Single dot with 3 trailing digits and non-zero leading group: 150.000, 25.000
      normalized = cleaned.replace(".", "")
    }
  } else if (hasComma) {
    const parts = cleaned.split(",")
    if (parts.length > 2) {
      // Multiple commas: 1,250,000 -> thousands separators
      normalized = cleaned.replace(/,/g, "")
    } else if (/^[1-9]\d{0,2},\d{3}$/.test(cleaned)) {
      // Single comma with 3 trailing digits: 150,000
      normalized = cleaned.replace(",", "")
    } else {
      // Decimal comma: 1,5 -> 1.5
      normalized = cleaned.replace(",", ".")
    }
  }

  const num = Number.parseFloat(normalized)
  if (!Number.isFinite(num)) return 0
  return isNegative ? -Math.abs(num) : num
}

/**
 * Normalizes weight into grams. Converts kilograms to grams when the source
 * column header indicates kg (e.g. "Cân nặng (kg)", "Weight kg").
 */
export function normalizeWeight(val: unknown, sourceColumn?: string): number {
  const numeric = normalizeNumber(val)
  if (numeric <= 0) return 0

  const colNorm = sourceColumn ? stripDiacritics(sourceColumn).toLowerCase() : ""
  const isKgHeader = /\(\s*kg\s*\)|\bkg\b/.test(colNorm)

  if (isKgHeader) {
    return Math.round(numeric * 1000)
  }

  return Math.round(numeric)
}

export function normalizeStatus(rawStatus: unknown): CanonicalStatus {
  const str = stripDiacritics(normalizeString(rawStatus)).toLowerCase()
  if (!str) return "unknown"

  if (str.includes("that bai") || str.includes("fail") || str.includes("khong giao duoc")) {
    return "delivery_failed"
  }
  if (/\bhuy\b/.test(str) || str.includes("cancel")) {
    return "cancelled"
  }
  if (
    str.includes("hoan hang") ||
    str.includes("da hoan") ||
    str.includes("chuyen hoan") ||
    str.includes("tra hang") ||
    str.includes("return") ||
    /^hoan$/.test(str)
  ) {
    return "returned"
  }
  if (
    str.includes("da giao") ||
    str.includes("giao thanh cong") ||
    str.includes("phat thanh cong") ||
    str.includes("hoan thanh") ||
    str.includes("delivered") ||
    str.includes("thanh cong")
  ) {
    return "delivered"
  }
  if (
    str.includes("dang giao") ||
    str.includes("dang phat") ||
    str.includes("delivering") ||
    str.includes("in transit") ||
    str.includes("in_transit") ||
    str.includes("luan chuyen")
  ) {
    return "in_transit"
  }
  if (
    /\bcho\b/.test(str) ||
    str.includes("pending") ||
    str.includes("lay hang") ||
    str.includes("moi tao")
  ) {
    return "pending"
  }

  return "unknown"
}

export function normalizeCarrier(
  rawCarrier?: unknown,
  trackingCode?: string,
  fallback: CarrierCode = "Other"
): CarrierCode {
  const combined = stripDiacritics(`${normalizeString(rawCarrier)} ${trackingCode ?? ""}`).toLowerCase()

  if (combined.includes("ghtk") || combined.includes("giao hang tiet kiem")) {
    return "GHTK"
  }
  if (combined.includes("ghn") || combined.includes("giao hang nhanh")) {
    return "GHN"
  }
  if (
    combined.includes("viettel") ||
    combined.includes("vtp") ||
    /\bvt[-_\d]/.test(combined)
  ) {
    return "ViettelPost"
  }

  return fallback
}

export function normalizeRecord(
  record: Record<string, unknown>,
  mappings: ColumnMappingInput[],
  defaultCarrier?: CarrierCode
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {}

  for (const mapping of mappings) {
    if (!mapping.targetField) continue

    const rawValue = record[mapping.sourceColumn]

    switch (mapping.targetField) {
      case "cod_amount":
      case "shipping_fee":
      case "surcharge":
        normalized[mapping.targetField] = normalizeNumber(rawValue)
        break
      case "cod_remittance": {
        const str = normalizeString(rawValue)
        if (str !== "") {
          normalized[mapping.targetField] = normalizeNumber(rawValue)
        }
        break
      }
      case "weight":
        normalized[mapping.targetField] = normalizeWeight(rawValue, mapping.sourceColumn)
        break
      case "status":
        normalized[mapping.targetField] = normalizeStatus(rawValue)
        normalized.raw_status = normalizeString(rawValue)
        break
      case "carrier":
        normalized[mapping.targetField] = normalizeCarrier(rawValue, undefined, defaultCarrier ?? "Other")
        break
      default:
        normalized[mapping.targetField] = normalizeString(rawValue)
        break
    }
  }

  const tracking = typeof normalized.tracking_code === "string" ? normalized.tracking_code : undefined
  if (!normalized.carrier || normalized.carrier === "Other") {
    normalized.carrier = normalizeCarrier(normalized.carrier, tracking, defaultCarrier ?? "Other")
  }

  return normalized
}
