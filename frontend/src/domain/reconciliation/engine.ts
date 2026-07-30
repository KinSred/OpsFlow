

export type IssueType =
  | "DUPLICATE_INTERNAL_ORDER"
  | "DUPLICATE_CARRIER_ROW"
  | "MISSING_MATCHING_KEY"
  | "MISSING_IN_CARRIER_STATEMENT"
  | "MISSING_IN_INTERNAL_DATA"
  | "CONFLICTING_MATCH_KEYS"
  | "COD_MISMATCH"
  | "SHIPPING_FEE_MISMATCH"
  | "SURCHARGE_MISMATCH"
  | "COD_REMITTANCE_MISMATCH"
  | "WEIGHT_MISMATCH"
  | "DELIVERY_DATE_MISMATCH"
  | "OUTSIDE_RECONCILIATION_PERIOD"
  | "STATUS_MISMATCH"

export type Severity = "high" | "medium" | "low"

export interface ReconciliationIssue {
  issueType: IssueType
  severity: Severity
  fieldName: string
  internalValue: any
  carrierValue: any
  difference: number | string | null
  tolerance: string
  explanation: string
  recommendedAction: string
}

export interface ReconRecord {
  internalRow?: Record<string, any>
  carrierRow?: Record<string, any>
  trackingCode?: string
  orderCode?: string
  issues: ReconciliationIssue[]
  isMatch: boolean
}

export interface RuleConfig {
  tolerance: {
    cod: number
    shippingFee: number
    surcharge: number
    weightValue: number
    weightPercent: number
    deliveryDateDays: number
  }
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  tolerance: {
    cod: 0,
    shippingFee: 5000,
    surcharge: 0,
    weightValue: 0.1,
    weightPercent: 0.05,
    deliveryDateDays: 1
  }
}

export function runReconciliation(
  internalData: Record<string, any>[],
  carrierData: Record<string, any>[],
  config: RuleConfig = DEFAULT_RULE_CONFIG
): ReconRecord[] {
  const results: ReconRecord[] = []
  
  // 1 & 2. Find Duplicates
  const internalByTracking = new Map<string, any[]>()
  const internalByOrder = new Map<string, any[]>()
  
  for (const row of internalData) {
    const tracking = row.tracking_code
    const order = row.order_code
    
    if (tracking) {
      if (!internalByTracking.has(tracking)) internalByTracking.set(tracking, [])
      internalByTracking.get(tracking)!.push(row)
    }
    if (order) {
      if (!internalByOrder.has(order)) internalByOrder.set(order, [])
      internalByOrder.get(order)!.push(row)
    }
  }

  const carrierByTracking = new Map<string, any[]>()
  const carrierByOrder = new Map<string, any[]>()

  for (const row of carrierData) {
    const tracking = row.tracking_code
    const order = row.order_code

    if (tracking) {
      if (!carrierByTracking.has(tracking)) carrierByTracking.set(tracking, [])
      carrierByTracking.get(tracking)!.push(row)
    }
    if (order) {
      if (!carrierByOrder.has(order)) carrierByOrder.set(order, [])
      carrierByOrder.get(order)!.push(row)
    }
  }

  // Handle Duplicates and Missing Keys (Simplified for demo, just pushing isolated records with duplicate issues)
  // To avoid complexity, we'll mark the first occurrence and flag if array length > 1
  
  const matchedCarrier = new Set<any>()

  for (const internalRow of internalData) {
    const tracking = internalRow.tracking_code
    const order = internalRow.order_code
    const issues: ReconciliationIssue[] = []
    
    if (!tracking && !order) {
      issues.push({
        issueType: "MISSING_MATCHING_KEY",
        severity: "high",
        fieldName: "tracking_code, order_code",
        internalValue: "N/A",
        carrierValue: "N/A",
        difference: null,
        tolerance: "N/A",
        explanation: "Không có mã vận đơn hoặc mã đơn hàng để đối soát.",
        recommendedAction: "Bổ sung mã vận đơn hoặc mã đơn hàng."
      })
      results.push({ internalRow, issues, isMatch: false })
      continue
    }

    if (tracking && internalByTracking.get(tracking)!.length > 1) {
      issues.push({
        issueType: "DUPLICATE_INTERNAL_ORDER",
        severity: "high",
        fieldName: "tracking_code",
        internalValue: tracking,
        carrierValue: null,
        difference: null,
        tolerance: "N/A",
        explanation: "Mã vận đơn bị trùng lặp nhiều lần trong file nội bộ.",
        recommendedAction: "Kiểm tra và gộp/xóa các dòng trùng lặp."
      })
    }

    // 3 & 4. Exact-match unique tracking_code, fallback order_code
    let carrierRowsForMatch: any[] = []
    let matchedBy = "none"

    if (tracking && carrierByTracking.has(tracking)) {
      carrierRowsForMatch = carrierByTracking.get(tracking)!
      matchedBy = "tracking"
    } else if (order && carrierByOrder.has(order)) {
      carrierRowsForMatch = carrierByOrder.get(order)!
      matchedBy = "order"
    }

    // 5. Conflicting match keys
    if (tracking && order && carrierByTracking.has(tracking) && carrierByOrder.has(order)) {
      const match1 = carrierByTracking.get(tracking)![0]
      const match2 = carrierByOrder.get(order)![0]
      if (match1 !== match2) {
        issues.push({
          issueType: "CONFLICTING_MATCH_KEYS",
          severity: "high",
          fieldName: "tracking_code / order_code",
          internalValue: `${tracking} / ${order}`,
          carrierValue: `Tracking trỏ đến Row A, Order trỏ đến Row B`,
          difference: null,
          tolerance: "N/A",
          explanation: "Mã vận đơn và mã đơn hàng khớp với hai dòng khác nhau trong bảng kê.",
          recommendedAction: "Kiểm tra lại tính nhất quán của mã vận đơn/đơn hàng."
        })
      }
    }

    // 6. Missing in Carrier
    if (carrierRowsForMatch.length === 0) {
      issues.push({
        issueType: "MISSING_IN_CARRIER_STATEMENT",
        severity: "high",
        fieldName: "Row",
        internalValue: tracking || order,
        carrierValue: "N/A",
        difference: null,
        tolerance: "N/A",
        explanation: "Không tìm thấy đơn hàng này trong bảng kê của nhà vận chuyển.",
        recommendedAction: "Liên hệ đối tác để đòi bồi thường hoặc xác nhận lại."
      })
      results.push({ internalRow, trackingCode: tracking, orderCode: order, issues, isMatch: false })
      continue
    }

    // Take the first match
    const carrierRow = carrierRowsForMatch[0]
    matchedCarrier.add(carrierRow)

    if (carrierRowsForMatch.length > 1) {
      issues.push({
        issueType: "DUPLICATE_CARRIER_ROW",
        severity: "high",
        fieldName: matchedBy === "tracking" ? "tracking_code" : "order_code",
        internalValue: matchedBy === "tracking" ? tracking : order,
        carrierValue: matchedBy === "tracking" ? tracking : order,
        difference: null,
        tolerance: "N/A",
        explanation: "Đơn hàng này xuất hiện nhiều lần trong bảng kê.",
        recommendedAction: "Kiểm tra xem đối tác có tính phí nhiều lần không."
      })
    }

    // Compare fields
    
    // COD
    const internalCod = Number(internalRow.cod_amount) || 0
    const carrierCod = Number(carrierRow.cod_amount) || 0
    const diffCod = Math.abs(internalCod - carrierCod)
    if (diffCod > config.tolerance.cod) {
      issues.push({
        issueType: "COD_MISMATCH",
        severity: "high",
        fieldName: "cod_amount",
        internalValue: internalCod,
        carrierValue: carrierCod,
        difference: diffCod,
        tolerance: `${config.tolerance.cod} VND`,
        explanation: "Tiền thu hộ bị lệch so với dữ liệu nội bộ.",
        recommendedAction: "Xác minh lại giá trị đơn hàng thực tế."
      })
    }

    // Shipping Fee
    const internalFee = Number(internalRow.shipping_fee) || 0
    const carrierFee = Number(carrierRow.shipping_fee) || 0
    const diffFee = Math.abs(internalFee - carrierFee)
    if (diffFee > config.tolerance.shippingFee) {
       issues.push({
        issueType: "SHIPPING_FEE_MISMATCH",
        severity: "high",
        fieldName: "shipping_fee",
        internalValue: internalFee,
        carrierValue: carrierFee,
        difference: diffFee,
        tolerance: `${config.tolerance.shippingFee} VND`,
        explanation: "Phí vận chuyển thực tế vượt quá mức phí dự kiến và dung sai.",
        recommendedAction: "Kiểm tra lại khối lượng hoặc phụ phí."
      })
    } else if (diffFee > 0 && diffFee <= config.tolerance.shippingFee) {
      issues.push({
        issueType: "SHIPPING_FEE_MISMATCH",
        severity: "low",
        fieldName: "shipping_fee",
        internalValue: internalFee,
        carrierValue: carrierFee,
        difference: diffFee,
        tolerance: `${config.tolerance.shippingFee} VND`,
        explanation: "Phí vận chuyển lệch nhưng nằm trong ngưỡng chấp nhận.",
        recommendedAction: "Chấp nhận (Matched with tolerance)."
      })
    }

    // Status Mismatch
    const internalStatus = internalRow.status
    const carrierStatus = carrierRow.status
    if (internalStatus !== carrierStatus && internalStatus !== "unknown" && carrierStatus !== "unknown") {
       issues.push({
        issueType: "STATUS_MISMATCH",
        severity: "high",
        fieldName: "status",
        internalValue: internalStatus,
        carrierValue: carrierStatus,
        difference: "Mismatch",
        tolerance: "N/A",
        explanation: `Trạng thái nội bộ là '${internalStatus}' nhưng đối tác báo '${carrierStatus}'.`,
        recommendedAction: "Cần cập nhật lại trạng thái thực tế."
      })
    }

    results.push({ 
      internalRow, 
      carrierRow, 
      trackingCode: tracking,
      orderCode: order,
      issues, 
      isMatch: issues.filter(i => i.severity === "high").length === 0 
    })
  }

  // Missing in Internal Data
  for (const carrierRow of carrierData) {
    if (!matchedCarrier.has(carrierRow)) {
      const tracking = carrierRow.tracking_code
      const order = carrierRow.order_code
      results.push({
        carrierRow,
        trackingCode: tracking,
        orderCode: order,
        issues: [{
          issueType: "MISSING_IN_INTERNAL_DATA",
          severity: "high",
          fieldName: "Row",
          internalValue: "N/A",
          carrierValue: tracking || order,
          difference: null,
          tolerance: "N/A",
          explanation: "Nhà vận chuyển tính phí đơn hàng này nhưng không có trong hệ thống nội bộ.",
          recommendedAction: "Kiểm tra lại mã đơn hàng, có thể bị thất thoát hoặc lỗi đồng bộ."
        }],
        isMatch: false
      })
    }
  }

  return results
}
