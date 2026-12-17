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

export type CarrierCode = "GHN" | "GHTK" | "ViettelPost" | "JT" | "SPX" | "Other"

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

function formatIsoDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (year < 1970 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  const mm = String(month).padStart(2, "0")
  const dd = String(day).padStart(2, "0")
  return `${year}-${mm}-${dd}`
}

function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 20000 || serial > 100000) return null
  // Excel 1900 date system epoch (1899-12-30 accounts for Excel's 1900 leap-year bug)
  const utcMs = Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000
  const date = new Date(utcMs)
  return formatIsoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

/**
 * Normalizes delivery/settlement dates into canonical ISO "YYYY-MM-DD".
 * Supports Date instances (including ExcelJS UTC dates), Excel serial numbers,
 * ISO timestamps ("2026-10-15", "2026-10-15T09:30:00Z"), and Vietnamese
 * DD/MM/YYYY or DD-MM-YYYY formats (with optional time prefix or suffix).
 */
export function normalizeDate(val: unknown): string | null {
  if (val === null || val === undefined || val === "") return null

  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null
    // ExcelJS yields midnight UTC Date instances; prefer UTC when exact UTC midnight
    if (
      val.getUTCHours() === 0 &&
      val.getUTCMinutes() === 0 &&
      val.getUTCSeconds() === 0 &&
      val.getUTCMilliseconds() === 0
    ) {
      return formatIsoDate(val.getUTCFullYear(), val.getUTCMonth() + 1, val.getUTCDate())
    }
    return formatIsoDate(val.getFullYear(), val.getMonth() + 1, val.getDate())
  }

  if (typeof val === "number") {
    return excelSerialToIso(val)
  }

  const raw = normalizeString(val)
  if (!raw) return null

  // Pure Excel serial string (e.g. "46310" or "46310.5")
  if (/^\d{5}(?:\.\d+)?$/.test(raw)) {
    return excelSerialToIso(Number.parseFloat(raw))
  }

  // ISO / YYYY-MM-DD or YYYY/MM/DD (with optional time component)
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(raw)
  if (isoMatch) {
    return formatIsoDate(
      Number.parseInt(isoMatch[1], 10),
      Number.parseInt(isoMatch[2], 10),
      Number.parseInt(isoMatch[3], 10)
    )
  }

  // Vietnamese / European DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (optional time before or after)
  const dmyMatch =
    /^(?:\d{1,2}:\d{2}(?::\d{2})?\s+)?(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.exec(
      raw
    )
  if (dmyMatch) {
    return formatIsoDate(
      Number.parseInt(dmyMatch[3], 10),
      Number.parseInt(dmyMatch[2], 10),
      Number.parseInt(dmyMatch[1], 10)
    )
  }

  // Fallback for textual dates containing a 4-digit year (e.g. "Oct 15, 2026")
  if (/\b\d{4}\b/.test(raw)) {
    const parsed = new Date(raw)
    if (!Number.isNaN(parsed.getTime())) {
      return formatIsoDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate())
    }
  }

  return null
}

/**
 * Signed whole-day difference: laterIso - earlierIso (positive = later, negative = earlier).
 */
export function diffDaysIso(laterIso: string, earlierIso: string): number | null {
  const m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(laterIso)
  const m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(earlierIso)
  if (!m1 || !m2) return null

  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]))
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]))
  return Math.round((t1 - t2) / 86_400_000)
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
    str.includes("ky nhan") ||
    str.includes("hoan thanh") ||
    str.includes("delivered") ||
    str.includes("completed") ||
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
    str.includes("luan chuyen") ||
    str.includes("van chuyen")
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

function matchCarrierText(text: string): CarrierCode | null {
  if (!text) return null
  if (text.includes("ghtk") || text.includes("giao hang tiet kiem")) {
    return "GHTK"
  }
  if (text.includes("ghn") || text.includes("giao hang nhanh")) {
    return "GHN"
  }
  if (
    text.includes("viettel") ||
    text.includes("vtp") ||
    /\bvt[-_\d]/.test(text)
  ) {
    return "ViettelPost"
  }
  if (
    text.includes("spx") ||
    text.includes("shopee express") ||
    text.includes("shopee xpress") ||
    text.includes("shopeexpress")
  ) {
    return "SPX"
  }
  if (
    text.includes("j&t") ||
    text.includes("jnt") ||
    text.includes("j and t") ||
    text.includes("jt express") ||
    /\bjt[-_\d]/.test(text) ||
    /\bjt\b/.test(text)
  ) {
    return "JT"
  }
  return null
}

export function normalizeCarrier(
  rawCarrier?: unknown,
  trackingCode?: string,
  fallback: CarrierCode = "Other"
): CarrierCode {
  const fromRaw = matchCarrierText(stripDiacritics(normalizeString(rawCarrier)).toLowerCase())
  if (fromRaw) return fromRaw

  const fromTracking = matchCarrierText(stripDiacritics(normalizeString(trackingCode)).toLowerCase())
  if (fromTracking) return fromTracking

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
      case "delivery_date": {
        const parsedDate = normalizeDate(rawValue)
        if (parsedDate) {
          normalized[mapping.targetField] = parsedDate
        }
        break
      }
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
