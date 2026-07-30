/**
 * Normalization Module
 * Responsible for cleaning and standardizing raw data strings into canonical formats.
 */

export type CanonicalStatus = 
  | "pending"
  | "in_transit"
  | "delivered"
  | "delivery_failed"
  | "returned"
  | "cancelled"
  | "unknown"

export function normalizeString(str: any): string {
  if (str === null || str === undefined) return ""
  return String(str).trim()
}

export function normalizeNumber(val: any): number {
  if (typeof val === "number") return val
  const str = normalizeString(val)
  if (!str) return 0
  
  // Remove currency symbols, commas, spaces
  const cleaned = str.replace(/[^\d.-]/g, "")
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

export function normalizeStatus(rawStatus: any): CanonicalStatus {
  const str = normalizeString(rawStatus).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  
  if (str.includes("da giao") || str.includes("delivered") || str.includes("thanh cong")) {
    return "delivered"
  }
  if (str.includes("dang giao") || str.includes("delivering") || str.includes("in transit") || str.includes("luan chuyen")) {
    return "in_transit"
  }
  if (str.includes("hoan") || str.includes("return") || str.includes("tra hang")) {
    return "returned"
  }
  if (str.includes("huy") || str.includes("cancel")) {
    return "cancelled"
  }
  if (str.includes("that bai") || str.includes("fail")) {
    return "delivery_failed"
  }
  if (str.includes("cho") || str.includes("pending") || str.includes("lay hang")) {
    return "pending"
  }
  
  return "unknown"
}

export function normalizeRecord(record: Record<string, any>, mappings: { sourceColumn: string, targetField: string }[]): Record<string, any> {
  const normalized: Record<string, any> = {}
  
  for (const mapping of mappings) {
    if (!mapping.targetField) continue
    
    const rawValue = record[mapping.sourceColumn]
    
    switch (mapping.targetField) {
      case "cod_amount":
      case "shipping_fee":
      case "surcharge":
      case "cod_remittance":
      case "weight":
        normalized[mapping.targetField] = normalizeNumber(rawValue)
        break
      case "status":
        normalized[mapping.targetField] = normalizeStatus(rawValue)
        normalized[`raw_${mapping.targetField}`] = normalizeString(rawValue)
        break
      default:
        normalized[mapping.targetField] = normalizeString(rawValue)
        break
    }
  }
  
  return normalized
}
