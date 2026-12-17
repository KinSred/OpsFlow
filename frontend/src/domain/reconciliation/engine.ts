import {
  diffDaysIso,
  normalizeCarrier,
  normalizeDate,
  type CarrierCode,
} from "../import/normalization"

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

export type IssueCategory =
  | "cod"
  | "fee"
  | "missing_carrier"
  | "missing_internal"
  | "status"
  | "weight"
  | "duplicate"

export type Severity = "high" | "medium" | "low"

export type ResolutionStatus = "open" | "investigating" | "resolved"

export interface IssueResolution {
  status: ResolutionStatus
  note: string
  updatedAt: string
}

export interface ReconciliationIssue {
  id: string
  issueType: IssueType
  category: IssueCategory
  severity: Severity
  isWithinTolerance?: boolean
  fieldName: string
  internalValue: string | number | null
  carrierValue: string | number | null
  /** Magnitude (absolute value) for numeric variances, or descriptive string for non-numeric diffs */
  difference: number | string | null
  /**
   * Signed financial/numeric variance using convention `carrier - internal`:
   * negative = shortfall / carrier owes merchant (or earlier),
   * positive = excess / carrier overbilled (or later).
   */
  signedDifference: number | null
  tolerance: string
  explanation: string
  recommendedAction: string
}

export type ReconRecordStatus = "matched" | "matched_with_tolerance" | "exception"

export interface ReconRecord {
  id: string
  carrier: CarrierCode
  carrierSourceFile?: string
  internalRow?: Record<string, unknown>
  carrierRow?: Record<string, unknown>
  trackingCode?: string
  orderCode?: string
  recipientName?: string
  issues: ReconciliationIssue[]
  isMatch: boolean
  status: ReconRecordStatus
}

export interface RuleConfig {
  tolerance: {
    cod: number
    shippingFee: number
    surcharge: number
    weightGrams: number
    weightPercent: number
    deliveryDateDays: number
  }
  defaultCarrier?: CarrierCode
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  tolerance: {
    cod: 0,
    shippingFee: 5000,
    surcharge: 0,
    weightGrams: 100,
    weightPercent: 0.05,
    deliveryDateDays: 1,
  },
}

export function isToleranceIssue(issue: ReconciliationIssue): boolean {
  return Boolean(issue.isWithinTolerance) || issue.severity === "low"
}

export function getIssueCategory(issueType: IssueType): IssueCategory {
  switch (issueType) {
    case "COD_MISMATCH":
    case "COD_REMITTANCE_MISMATCH":
      return "cod"
    case "SHIPPING_FEE_MISMATCH":
    case "SURCHARGE_MISMATCH":
      return "fee"
    case "MISSING_IN_CARRIER_STATEMENT":
      return "missing_carrier"
    case "MISSING_IN_INTERNAL_DATA":
      return "missing_internal"
    case "STATUS_MISMATCH":
    case "DELIVERY_DATE_MISMATCH":
    case "OUTSIDE_RECONCILIATION_PERIOD":
      return "status"
    case "WEIGHT_MISMATCH":
      return "weight"
    case "DUPLICATE_INTERNAL_ORDER":
    case "DUPLICATE_CARRIER_ROW":
    case "CONFLICTING_MATCH_KEYS":
    case "MISSING_MATCHING_KEY":
      return "duplicate"
  }
}

function asString(val: unknown): string {
  if (val === null || val === undefined) return ""
  return String(val).trim()
}

function asNumber(val: unknown): number {
  const n = Number(val)
  return Number.isFinite(n) ? n : 0
}

export function runReconciliation(
  internalData: Record<string, unknown>[],
  carrierData: Record<string, unknown>[],
  config: RuleConfig = DEFAULT_RULE_CONFIG
): ReconRecord[] {
  const results: ReconRecord[] = []
  let recordSeq = 0

  const internalByTracking = new Map<string, Record<string, unknown>[]>()
  const internalByOrder = new Map<string, Record<string, unknown>[]>()

  for (const row of internalData) {
    const tracking = asString(row.tracking_code)
    const order = asString(row.order_code)

    if (tracking) {
      const list = internalByTracking.get(tracking) ?? []
      list.push(row)
      internalByTracking.set(tracking, list)
    }
    if (order) {
      const list = internalByOrder.get(order) ?? []
      list.push(row)
      internalByOrder.set(order, list)
    }
  }

  const carrierByTracking = new Map<string, Record<string, unknown>[]>()
  const carrierByOrder = new Map<string, Record<string, unknown>[]>()

  for (const row of carrierData) {
    const tracking = asString(row.tracking_code)
    const order = asString(row.order_code)

    if (tracking) {
      const list = carrierByTracking.get(tracking) ?? []
      list.push(row)
      carrierByTracking.set(tracking, list)
    }
    if (order) {
      const list = carrierByOrder.get(order) ?? []
      list.push(row)
      carrierByOrder.set(order, list)
    }
  }

  const matchedCarrier = new Set<Record<string, unknown>>()

  const makeIssue = (
    recId: string,
    issueType: IssueType,
    data: Omit<ReconciliationIssue, "id" | "issueType" | "category">
  ): ReconciliationIssue => ({
    id: `${recId}::${issueType}`,
    issueType,
    category: getIssueCategory(issueType),
    ...data,
  })

  for (const internalRow of internalData) {
    const recId = `rec-${++recordSeq}`
    const tracking = asString(internalRow.tracking_code)
    const order = asString(internalRow.order_code)
    const recipientName = asString(internalRow.recipient_name) || undefined
    const issues: ReconciliationIssue[] = []

    const carrierHint = normalizeCarrier(
      internalRow.carrier,
      tracking,
      config.defaultCarrier ?? "Other"
    )

    if (!tracking && !order) {
      issues.push(
        makeIssue(recId, "MISSING_MATCHING_KEY", {
          severity: "high",
          fieldName: "tracking_code / order_code",
          internalValue: "N/A",
          carrierValue: "N/A",
          difference: null,
          signedDifference: null,
          tolerance: "N/A",
          explanation: "Missing both tracking code and order code for matching.",
          recommendedAction: "Populate tracking code or order code in internal data.",
        })
      )
      results.push({
        id: recId,
        carrier: carrierHint,
        internalRow,
        recipientName,
        issues,
        isMatch: false,
        status: "exception",
      })
      continue
    }

    // Duplicate internal check (tracking or order)
    if (tracking && (internalByTracking.get(tracking)?.length ?? 0) > 1) {
      issues.push(
        makeIssue(recId, "DUPLICATE_INTERNAL_ORDER", {
          severity: "high",
          fieldName: "tracking_code",
          internalValue: tracking,
          carrierValue: null,
          difference: null,
          signedDifference: null,
          tolerance: "N/A",
          explanation: "Tracking code appears multiple times in internal order file.",
          recommendedAction: "Inspect and deduplicate internal order rows.",
        })
      )
    } else if (!tracking && order && (internalByOrder.get(order)?.length ?? 0) > 1) {
      issues.push(
        makeIssue(recId, "DUPLICATE_INTERNAL_ORDER", {
          severity: "high",
          fieldName: "order_code",
          internalValue: order,
          carrierValue: null,
          difference: null,
          signedDifference: null,
          tolerance: "N/A",
          explanation: "Order code appears multiple times in internal order file.",
          recommendedAction: "Inspect and deduplicate internal order rows.",
        })
      )
    }

    // Match by tracking_code first, then order_code
    let carrierRowsForMatch: Record<string, unknown>[] = []
    let matchedBy: "tracking" | "order" | "none" = "none"

    if (tracking && carrierByTracking.has(tracking)) {
      carrierRowsForMatch = carrierByTracking.get(tracking)!
      matchedBy = "tracking"
    } else if (order && carrierByOrder.has(order)) {
      carrierRowsForMatch = carrierByOrder.get(order)!
      matchedBy = "order"
    }

    // Conflicting match keys
    if (tracking && order && carrierByTracking.has(tracking) && carrierByOrder.has(order)) {
      const match1 = carrierByTracking.get(tracking)![0]
      const match2 = carrierByOrder.get(order)![0]
      if (match1 !== match2) {
        issues.push(
          makeIssue(recId, "CONFLICTING_MATCH_KEYS", {
            severity: "high",
            fieldName: "tracking_code / order_code",
            internalValue: `${tracking} / ${order}`,
            carrierValue: `${asString(match1?.tracking_code)} vs ${asString(match2?.tracking_code)}`,
            difference: null,
            signedDifference: null,
            tolerance: "N/A",
            explanation: "Tracking code and order code point to different carrier rows.",
            recommendedAction: "Verify tracking-to-order mapping with carrier support.",
          })
        )
      }
    }

    // Missing in carrier statement
    if (carrierRowsForMatch.length === 0) {
      const internalCod = asNumber(internalRow.cod_amount)
      issues.push(
        makeIssue(recId, "MISSING_IN_CARRIER_STATEMENT", {
          severity: "high",
          fieldName: "statement_row",
          internalValue: tracking || order,
          carrierValue: "N/A",
          difference: internalCod > 0 ? internalCod : null,
          signedDifference: internalCod > 0 ? -internalCod : null,
          tolerance: "N/A",
          explanation: "Order exists internally but was not found in the carrier statement.",
          recommendedAction: "Confirm remittance cycle or raise a missing-settlement inquiry.",
        })
      )
      results.push({
        id: recId,
        carrier: carrierHint,
        internalRow,
        trackingCode: tracking || undefined,
        orderCode: order || undefined,
        recipientName,
        issues,
        isMatch: false,
        status: "exception",
      })
      continue
    }

    const carrierRow = carrierRowsForMatch[0]
    matchedCarrier.add(carrierRow)

    const resolvedTracking = tracking || asString(carrierRow.tracking_code) || undefined
    const resolvedOrder = order || asString(carrierRow.order_code) || undefined
    const resolvedCarrier = normalizeCarrier(
      carrierRow.carrier || internalRow.carrier,
      resolvedTracking,
      carrierHint
    )
    const carrierSourceFile = asString(carrierRow.__sourceFile) || undefined

    if (carrierRowsForMatch.length > 1) {
      issues.push(
        makeIssue(recId, "DUPLICATE_CARRIER_ROW", {
          severity: "high",
          fieldName: matchedBy === "tracking" ? "tracking_code" : "order_code",
          internalValue: matchedBy === "tracking" ? tracking : order,
          carrierValue: `${carrierRowsForMatch.length}x`,
          difference: null,
          signedDifference: null,
          tolerance: "N/A",
          explanation: "Order appears multiple times in the carrier statement.",
          recommendedAction: "Verify whether the carrier billed this shipment twice.",
        })
      )
    }

    // 1. COD Amount (signed: carrier - internal; negative = carrier owes merchant)
    const internalCod = asNumber(internalRow.cod_amount)
    const carrierCod = asNumber(carrierRow.cod_amount)
    const codDelta = carrierCod - internalCod
    if (Math.abs(codDelta) > config.tolerance.cod) {
      issues.push(
        makeIssue(recId, "COD_MISMATCH", {
          severity: "high",
          fieldName: "cod_amount",
          internalValue: internalCod,
          carrierValue: carrierCod,
          difference: Math.abs(codDelta),
          signedDifference: codDelta,
          tolerance: `${config.tolerance.cod.toLocaleString("en-US")} VND`,
          explanation: "Carrier COD amount differs from internal order COD.",
          recommendedAction: "Verify delivered COD receipt and dispute shortfall with carrier.",
        })
      )
    }

    // 2. Shipping Fee (signed: carrier - internal; positive = carrier overbilled)
    const internalFee = asNumber(internalRow.shipping_fee)
    const carrierFee = asNumber(carrierRow.shipping_fee)
    const feeDelta = carrierFee - internalFee
    const feeDiff = Math.abs(feeDelta)
    if (feeDiff > config.tolerance.shippingFee) {
      issues.push(
        makeIssue(recId, "SHIPPING_FEE_MISMATCH", {
          severity: "high",
          isWithinTolerance: false,
          fieldName: "shipping_fee",
          internalValue: internalFee,
          carrierValue: carrierFee,
          difference: feeDiff,
          signedDifference: feeDelta,
          tolerance: `${config.tolerance.shippingFee.toLocaleString("en-US")} VND`,
          explanation: "Billed shipping fee exceeds expected fee and tolerance threshold.",
          recommendedAction: "Audit billed weight, route zone, and rate card.",
        })
      )
    } else if (feeDiff > 0) {
      issues.push(
        makeIssue(recId, "SHIPPING_FEE_MISMATCH", {
          severity: "low",
          isWithinTolerance: true,
          fieldName: "shipping_fee",
          internalValue: internalFee,
          carrierValue: carrierFee,
          difference: feeDiff,
          signedDifference: feeDelta,
          tolerance: `${config.tolerance.shippingFee.toLocaleString("en-US")} VND`,
          explanation: "Shipping fee variance is within configured tolerance.",
          recommendedAction: "Accept within tolerance or review fee rounding.",
        })
      )
    }

    // 3. Surcharge (reads internalRow.surcharge instead of hardcoding 0)
    const internalSurcharge = asNumber(internalRow.surcharge)
    const carrierSurcharge = asNumber(carrierRow.surcharge)
    const surchargeDelta = carrierSurcharge - internalSurcharge
    if (Math.abs(surchargeDelta) > config.tolerance.surcharge) {
      issues.push(
        makeIssue(recId, "SURCHARGE_MISMATCH", {
          severity: "medium",
          fieldName: "surcharge",
          internalValue: internalSurcharge,
          carrierValue: carrierSurcharge,
          difference: Math.abs(surchargeDelta),
          signedDifference: surchargeDelta,
          tolerance: `${config.tolerance.surcharge.toLocaleString("en-US")} VND`,
          explanation: "Carrier surcharge differs from internal surcharge estimate.",
          recommendedAction: "Check return fee, insurance fee, or oversized parcel rules.",
        })
      )
    }

    // 4. Net COD Remittance (when mapped & COD > 0; signed: actual - expected)
    if (carrierRow.cod_remittance !== undefined && carrierRow.cod_remittance !== null && carrierCod > 0) {
      const actualRemittance = asNumber(carrierRow.cod_remittance)
      const expectedRemittance = carrierCod - carrierFee - carrierSurcharge
      const remittanceDelta = actualRemittance - expectedRemittance
      if (Math.abs(remittanceDelta) > config.tolerance.cod) {
        issues.push(
          makeIssue(recId, "COD_REMITTANCE_MISMATCH", {
            severity: "high",
            fieldName: "cod_remittance",
            internalValue: expectedRemittance,
            carrierValue: actualRemittance,
            difference: Math.abs(remittanceDelta),
            signedDifference: remittanceDelta,
            tolerance: `${config.tolerance.cod.toLocaleString("en-US")} VND`,
            explanation: "Net COD remittance does not equal COD minus shipping fee and surcharge.",
            recommendedAction: "Reconcile hidden deductions on the carrier payout statement.",
          })
        )
      }
    }

    // 5. Weight Mismatch
    const internalWeight = asNumber(internalRow.weight)
    const carrierWeight = asNumber(carrierRow.weight)
    if (internalWeight > 0 && carrierWeight > 0) {
      const weightDelta = carrierWeight - internalWeight
      const diffGrams = Math.abs(weightDelta)
      const diffRatio = diffGrams / internalWeight
      if (diffGrams > config.tolerance.weightGrams && diffRatio > config.tolerance.weightPercent) {
        issues.push(
          makeIssue(recId, "WEIGHT_MISMATCH", {
            severity: "medium",
            fieldName: "weight",
            internalValue: internalWeight,
            carrierValue: carrierWeight,
            difference: diffGrams,
            signedDifference: weightDelta,
            tolerance: `${config.tolerance.weightGrams}g / ${Math.round(config.tolerance.weightPercent * 100)}%`,
            explanation: "Carrier billed weight exceeds internal recorded weight tolerance.",
            recommendedAction: "Check volumetric weight calculation and request weigh-in photo.",
          })
        )
      }
    }

    // 6. Status Mismatch
    const internalStatus = asString(internalRow.status)
    const carrierStatus = asString(carrierRow.status)
    if (
      internalStatus &&
      carrierStatus &&
      internalStatus !== carrierStatus &&
      internalStatus !== "unknown" &&
      carrierStatus !== "unknown"
    ) {
      issues.push(
        makeIssue(recId, "STATUS_MISMATCH", {
          severity: "high",
          fieldName: "status",
          internalValue: internalStatus,
          carrierValue: carrierStatus,
          difference: `${internalStatus} -> ${carrierStatus}`,
          signedDifference: null,
          tolerance: "Exact",
          explanation: "Internal delivery status conflicts with carrier statement status.",
          recommendedAction: "Verify POD proof of delivery and sync order status.",
        })
      )
    }

    // 7. Delivery Date Variance
    const internalDeliveryDate = normalizeDate(internalRow.delivery_date)
    const carrierDeliveryDate = normalizeDate(carrierRow.delivery_date)
    if (internalDeliveryDate && carrierDeliveryDate) {
      const dayDelta = diffDaysIso(carrierDeliveryDate, internalDeliveryDate)
      if (dayDelta !== null && Math.abs(dayDelta) > config.tolerance.deliveryDateDays) {
        issues.push(
          makeIssue(recId, "DELIVERY_DATE_MISMATCH", {
            severity: "medium",
            fieldName: "delivery_date",
            internalValue: internalDeliveryDate,
            carrierValue: carrierDeliveryDate,
            difference: Math.abs(dayDelta),
            signedDifference: dayDelta,
            tolerance: `${config.tolerance.deliveryDateDays}d`,
            explanation: "Carrier delivery date differs from internal expected delivery date beyond tolerance.",
            recommendedAction: "Confirm handover timestamp with the carrier branch.",
          })
        )
      }
    }

    const hasBlockingIssue = issues.some((i) => !isToleranceIssue(i))
    const hasLowIssue = issues.some((i) => isToleranceIssue(i))
    const status: ReconRecordStatus = hasBlockingIssue
      ? "exception"
      : hasLowIssue
        ? "matched_with_tolerance"
        : "matched"

    results.push({
      id: recId,
      carrier: resolvedCarrier,
      carrierSourceFile,
      internalRow,
      carrierRow,
      trackingCode: resolvedTracking,
      orderCode: resolvedOrder,
      recipientName,
      issues,
      isMatch: !hasBlockingIssue,
      status,
    })
  }

  // Carrier rows not matched to any internal order
  for (const carrierRow of carrierData) {
    if (!matchedCarrier.has(carrierRow)) {
      const recId = `rec-${++recordSeq}`
      const tracking = asString(carrierRow.tracking_code) || undefined
      const order = asString(carrierRow.order_code) || undefined
      const carrier = normalizeCarrier(carrierRow.carrier, tracking, config.defaultCarrier ?? "Other")
      const carrierSourceFile = asString(carrierRow.__sourceFile) || undefined
      const billedAmount = asNumber(carrierRow.shipping_fee) + asNumber(carrierRow.surcharge)

      results.push({
        id: recId,
        carrier,
        carrierSourceFile,
        carrierRow,
        trackingCode: tracking,
        orderCode: order,
        issues: [
          makeIssue(recId, "MISSING_IN_INTERNAL_DATA", {
            severity: "high",
            fieldName: "internal_order",
            internalValue: "N/A",
            carrierValue: tracking || order || "N/A",
            difference: billedAmount > 0 ? billedAmount : null,
            signedDifference: billedAmount > 0 ? billedAmount : null,
            tolerance: "N/A",
            explanation: "Carrier billed this shipment but no matching order exists internally.",
            recommendedAction: "Check for unsynced sales channels or erroneous carrier billing.",
          }),
        ],
        isMatch: false,
        status: "exception",
      })
    }
  }

  return results
}

export interface CarrierSummaryMetric {
  carrier: CarrierCode
  total: number
  matched: number
  matchedWithTolerance: number
  exceptions: number
  matchRate: number
  codVariance: number
  netCodVariance: number
  remittanceVariance: number
  netRemittanceVariance: number
  feeVariance: number
  netFeeVariance: number
  totalVariance: number
  toleranceVariance: number
}

export interface ReconciliationSummary {
  totalOrders: number
  matchedOrders: number
  matchedWithToleranceOrders: number
  exceptionOrders: number
  matchRate: number
  totalCodInternal: number
  totalCodCarrier: number
  /** Magnitude of COD mismatches & missing carrier statements (excludes COD_REMITTANCE_MISMATCH) */
  totalCodVariance: number
  /** Signed net COD variance (`carrier - internal`; negative = carrier owes merchant) */
  netCodVariance: number
  /** Magnitude of net COD remittance mismatches tracked distinctly from COD_MISMATCH */
  totalRemittanceVariance: number
  /** Signed net remittance variance (`actual - expected`) */
  netRemittanceVariance: number
  /** Magnitude of blocking shipping fee, surcharge & carrier-only billing variances */
  totalFeeVariance: number
  /** Signed net fee/surcharge variance (`carrier - internal`; positive = overbilled) */
  netFeeVariance: number
  /** Total blocking financial exposure (COD + Remittance + Fee; excludes within-tolerance notes) */
  totalFinancialVariance: number
  /** Count of non-blocking within-tolerance notes isolated from totalIssues */
  toleranceIssueCount: number
  /** Sum of within-tolerance financial adjustments isolated from totalFinancialVariance */
  toleranceVariance: number
  /** Total blocking exceptions requiring triage (excludes within-tolerance notes) */
  totalIssues: number
  categoryCounts: Record<IssueCategory, number>
  carrierBreakdown: CarrierSummaryMetric[]
  resolutionCounts: {
    open: number
    investigating: number
    resolved: number
    total: number
    resolvedRate: number
  }
}

export function summarizeReconciliation(
  records: ReconRecord[],
  resolutions: Record<string, IssueResolution> = {}
): ReconciliationSummary {
  const categoryCounts: Record<IssueCategory, number> = {
    cod: 0,
    fee: 0,
    missing_carrier: 0,
    missing_internal: 0,
    status: 0,
    weight: 0,
    duplicate: 0,
  }

  const carrierMap = new Map<CarrierCode, CarrierSummaryMetric>()

  let matchedOrders = 0
  let matchedWithToleranceOrders = 0
  let exceptionOrders = 0
  let totalCodInternal = 0
  let totalCodCarrier = 0
  let totalCodVariance = 0
  let netCodVariance = 0
  let totalRemittanceVariance = 0
  let netRemittanceVariance = 0
  let totalFeeVariance = 0
  let netFeeVariance = 0
  let toleranceIssueCount = 0
  let toleranceVariance = 0
  let open = 0
  let investigating = 0
  let resolved = 0
  let totalIssues = 0

  for (const record of records) {
    if (record.status === "matched") matchedOrders++
    else if (record.status === "matched_with_tolerance") matchedWithToleranceOrders++
    else exceptionOrders++

    totalCodInternal += asNumber(record.internalRow?.cod_amount)
    totalCodCarrier += asNumber(record.carrierRow?.cod_amount)

    let carrierMetric = carrierMap.get(record.carrier)
    if (!carrierMetric) {
      carrierMetric = {
        carrier: record.carrier,
        total: 0,
        matched: 0,
        matchedWithTolerance: 0,
        exceptions: 0,
        matchRate: 0,
        codVariance: 0,
        netCodVariance: 0,
        remittanceVariance: 0,
        netRemittanceVariance: 0,
        feeVariance: 0,
        netFeeVariance: 0,
        totalVariance: 0,
        toleranceVariance: 0,
      }
      carrierMap.set(record.carrier, carrierMetric)
    }

    carrierMetric.total++
    if (record.status === "matched") carrierMetric.matched++
    else if (record.status === "matched_with_tolerance") carrierMetric.matchedWithTolerance++
    else carrierMetric.exceptions++

    for (const issue of record.issues) {
      // Isolate within-tolerance notes from blocking exceptions, triage counts, and financial exposure
      if (isToleranceIssue(issue)) {
        toleranceIssueCount++
        if (typeof issue.difference === "number") {
          toleranceVariance += issue.difference
          carrierMetric.toleranceVariance += issue.difference
        }
        continue
      }

      totalIssues++
      categoryCounts[issue.category]++

      const resStatus = resolutions[issue.id]?.status ?? "open"
      if (resStatus === "resolved") resolved++
      else if (resStatus === "investigating") investigating++
      else open++

      if (typeof issue.difference === "number") {
        const signed = typeof issue.signedDifference === "number" ? issue.signedDifference : issue.difference

        if (issue.issueType === "COD_MISMATCH" || issue.issueType === "MISSING_IN_CARRIER_STATEMENT") {
          totalCodVariance += issue.difference
          netCodVariance += signed
          carrierMetric.codVariance += issue.difference
          carrierMetric.netCodVariance += signed
          carrierMetric.totalVariance += issue.difference
        } else if (issue.issueType === "COD_REMITTANCE_MISMATCH") {
          totalRemittanceVariance += issue.difference
          netRemittanceVariance += signed
          carrierMetric.remittanceVariance += issue.difference
          carrierMetric.netRemittanceVariance += signed
          carrierMetric.totalVariance += issue.difference
        } else if (
          issue.issueType === "SHIPPING_FEE_MISMATCH" ||
          issue.issueType === "SURCHARGE_MISMATCH" ||
          issue.issueType === "MISSING_IN_INTERNAL_DATA"
        ) {
          totalFeeVariance += issue.difference
          netFeeVariance += signed
          carrierMetric.feeVariance += issue.difference
          carrierMetric.netFeeVariance += signed
          carrierMetric.totalVariance += issue.difference
        }
      }
    }
  }

  const carrierBreakdown = Array.from(carrierMap.values())
    .map((m) => ({
      ...m,
      matchRate: m.total > 0 ? Math.round(((m.matched + m.matchedWithTolerance) / m.total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total)

  const totalOrders = records.length
  const matchRate =
    totalOrders > 0
      ? Math.round(((matchedOrders + matchedWithToleranceOrders) / totalOrders) * 1000) / 10
      : 0

  return {
    totalOrders,
    matchedOrders,
    matchedWithToleranceOrders,
    exceptionOrders,
    matchRate,
    totalCodInternal,
    totalCodCarrier,
    totalCodVariance,
    netCodVariance,
    totalRemittanceVariance,
    netRemittanceVariance,
    totalFeeVariance,
    netFeeVariance,
    totalFinancialVariance: totalCodVariance + totalRemittanceVariance + totalFeeVariance,
    toleranceIssueCount,
    toleranceVariance,
    totalIssues,
    categoryCounts,
    carrierBreakdown,
    resolutionCounts: {
      open,
      investigating,
      resolved,
      total: totalIssues,
      resolvedRate: totalIssues > 0 ? Math.round((resolved / totalIssues) * 100) : 100,
    },
  }
}
