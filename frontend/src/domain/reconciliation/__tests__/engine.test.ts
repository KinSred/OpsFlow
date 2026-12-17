import { describe, expect, it } from "vitest"
import {
  DEFAULT_RULE_CONFIG,
  isToleranceIssue,
  runReconciliation,
  summarizeReconciliation,
} from "../engine"

describe("reconciliation engine", () => {
  it("marks exact matching shipments as matched with zero issues", () => {
    const internal = [
      {
        order_code: "SO-1",
        tracking_code: "GHN-1",
        carrier: "GHN",
        cod_amount: 500000,
        shipping_fee: 30000,
        surcharge: 0,
        weight: 500,
        status: "delivered",
        delivery_date: "2026-12-10",
      },
    ]
    const carrier = [
      {
        order_code: "SO-1",
        tracking_code: "GHN-1",
        carrier: "GHN",
        cod_amount: 500000,
        shipping_fee: 30000,
        surcharge: 0,
        cod_remittance: 470000,
        weight: 500,
        status: "delivered",
        delivery_date: "2026-12-10",
      },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    expect(results).toHaveLength(1)
    expect(results[0].isMatch).toBe(true)
    expect(results[0].status).toBe("matched")
    expect(results[0].issues).toHaveLength(0)
  })

  it("isolates within-tolerance fee adjustments from blocking exceptions and KPI totals", () => {
    const internal = [
      { order_code: "SO-TOL", tracking_code: "GHN-TOL", cod_amount: 100000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-HIGH", tracking_code: "GHN-HIGH", cod_amount: 100000, shipping_fee: 25000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-TOL", tracking_code: "GHN-TOL", cod_amount: 100000, shipping_fee: 29000, status: "delivered" },
      { order_code: "SO-HIGH", tracking_code: "GHN-HIGH", cod_amount: 100000, shipping_fee: 42000, status: "delivered" },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const tol = results.find((r) => r.orderCode === "SO-TOL")!
    const high = results.find((r) => r.orderCode === "SO-HIGH")!

    expect(tol.isMatch).toBe(true)
    expect(tol.status).toBe("matched_with_tolerance")
    expect(tol.issues[0].issueType).toBe("SHIPPING_FEE_MISMATCH")
    expect(tol.issues[0].severity).toBe("low")
    expect(tol.issues[0].isWithinTolerance).toBe(true)
    expect(isToleranceIssue(tol.issues[0])).toBe(true)
    expect(tol.issues[0].signedDifference).toBe(4000)

    expect(high.isMatch).toBe(false)
    expect(high.status).toBe("exception")
    expect(high.issues[0].severity).toBe("high")
    expect(high.issues[0].isWithinTolerance).toBe(false)
    expect(high.issues[0].difference).toBe(17000)
    expect(high.issues[0].signedDifference).toBe(17000)

    const summary = summarizeReconciliation(results)
    expect(summary.totalIssues).toBe(1) // ONLY SO-HIGH blocking issue
    expect(summary.resolutionCounts.total).toBe(1)
    expect(summary.resolutionCounts.open).toBe(1)
    expect(summary.totalFeeVariance).toBe(17000)
    expect(summary.totalFinancialVariance).toBe(17000)
    expect(summary.toleranceIssueCount).toBe(1)
    expect(summary.toleranceVariance).toBe(4000)
  })

  it("preserves signed financial variances and prevents double-counting COD vs remittance mismatch", () => {
    const internal = [
      {
        order_code: "SO-SHORT",
        tracking_code: "GHTK-SHORT",
        carrier: "GHTK",
        cod_amount: 1000000,
        shipping_fee: 30000,
        surcharge: 0,
        weight: 800,
        status: "delivered",
      },
      {
        order_code: "SO-OVER",
        tracking_code: "JT-OVER",
        carrier: "JT",
        cod_amount: 500000,
        shipping_fee: 35000,
        surcharge: 10000,
        weight: 500,
        status: "delivered",
      },
    ]
    const carrier = [
      {
        order_code: "SO-SHORT",
        tracking_code: "GHTK-SHORT",
        carrier: "GHTK",
        cod_amount: 900000, // -100,000 shortfall
        shipping_fee: 30000,
        surcharge: 20000, // +20,000 unexpected surcharge
        cod_remittance: 800000, // expected 900k - 30k - 20k = 850k -> -50,000 remittance shortfall
        weight: 1400, // +600g
        status: "in_transit",
      },
      {
        order_code: "SO-OVER",
        tracking_code: "JT-OVER",
        carrier: "JT",
        cod_amount: 540000, // +40,000 excess
        shipping_fee: 25000, // -10,000 undercharged
        surcharge: 10000, // matches internal 10,000 -> NO surcharge issue
        cod_remittance: 505000, // 540k - 25k - 10k = 505k -> exact
        weight: 500,
        status: "delivered",
      },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const shortRec = results.find((r) => r.orderCode === "SO-SHORT")!
    const overRec = results.find((r) => r.orderCode === "SO-OVER")!

    const codShort = shortRec.issues.find((i) => i.issueType === "COD_MISMATCH")!
    const remitShort = shortRec.issues.find((i) => i.issueType === "COD_REMITTANCE_MISMATCH")!
    const surchargeIssue = shortRec.issues.find((i) => i.issueType === "SURCHARGE_MISMATCH")!
    const weightIssue = shortRec.issues.find((i) => i.issueType === "WEIGHT_MISMATCH")!

    expect(codShort.difference).toBe(100000)
    expect(codShort.signedDifference).toBe(-100000)
    expect(remitShort.difference).toBe(50000)
    expect(remitShort.signedDifference).toBe(-50000)
    expect(surchargeIssue.signedDifference).toBe(20000)
    expect(weightIssue.signedDifference).toBe(600)

    const codOver = overRec.issues.find((i) => i.issueType === "COD_MISMATCH")!
    const feeUnder = overRec.issues.find((i) => i.issueType === "SHIPPING_FEE_MISMATCH")!
    expect(codOver.signedDifference).toBe(40000)
    expect(feeUnder.signedDifference).toBe(-10000)
    expect(overRec.issues.some((i) => i.issueType === "SURCHARGE_MISMATCH")).toBe(false)

    const summary = summarizeReconciliation(results)
    // COD variance is 100k + 40k = 140k (does NOT double-count the 50k remittance mismatch!)
    expect(summary.totalCodVariance).toBe(140000)
    expect(summary.netCodVariance).toBe(-60000) // -100k + 40k
    expect(summary.totalRemittanceVariance).toBe(50000)
    expect(summary.netRemittanceVariance).toBe(-50000)
    expect(summary.totalFeeVariance).toBe(30000) // 20k surcharge + 10k fee
    expect(summary.netFeeVariance).toBe(10000) // +20k - 10k
    expect(summary.totalFinancialVariance).toBe(220000) // 140k + 50k + 30k
  })

  it("enforces deliveryDateDays tolerance rule and emits DELIVERY_DATE_MISMATCH with signed days", () => {
    const internal = [
      { order_code: "SO-OK", tracking_code: "SPXVN-1", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-10" },
      { order_code: "SO-LATE", tracking_code: "SPXVN-2", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-10" },
      { order_code: "SO-EARLY", tracking_code: "SPXVN-3", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-10" },
    ]
    const carrier = [
      { order_code: "SO-OK", tracking_code: "SPXVN-1", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-11" }, // +1 day within tolerance
      { order_code: "SO-LATE", tracking_code: "SPXVN-2", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-14" }, // +4 days > 1d
      { order_code: "SO-EARLY", tracking_code: "SPXVN-3", carrier: "SPX", cod_amount: 100000, shipping_fee: 20000, status: "delivered", delivery_date: "2026-12-07" }, // -3 days > 1d
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const okRec = results.find((r) => r.orderCode === "SO-OK")!
    const lateRec = results.find((r) => r.orderCode === "SO-LATE")!
    const earlyRec = results.find((r) => r.orderCode === "SO-EARLY")!

    expect(okRec.status).toBe("matched")
    expect(okRec.issues).toHaveLength(0)

    expect(lateRec.status).toBe("exception")
    const lateIssue = lateRec.issues.find((i) => i.issueType === "DELIVERY_DATE_MISMATCH")!
    expect(lateIssue.difference).toBe(4)
    expect(lateIssue.signedDifference).toBe(4)
    expect(lateIssue.tolerance).toBe("1d")

    const earlyIssue = earlyRec.issues.find((i) => i.issueType === "DELIVERY_DATE_MISMATCH")!
    expect(earlyIssue.difference).toBe(3)
    expect(earlyIssue.signedDifference).toBe(-3)
  })

  it("compares carrier surcharge against internalRow.surcharge instead of hardcoding 0", () => {
    const internal = [
      { order_code: "SO-SUR-OK", tracking_code: "JT-1", cod_amount: 300000, shipping_fee: 25000, surcharge: 15000, status: "delivered" },
      { order_code: "SO-SUR-DIFF", tracking_code: "JT-2", cod_amount: 300000, shipping_fee: 25000, surcharge: 10000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-SUR-OK", tracking_code: "JT-1", cod_amount: 300000, shipping_fee: 25000, surcharge: 15000, status: "delivered" },
      { order_code: "SO-SUR-DIFF", tracking_code: "JT-2", cod_amount: 300000, shipping_fee: 25000, surcharge: 28000, status: "delivered" },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    expect(results.find((r) => r.orderCode === "SO-SUR-OK")!.status).toBe("matched")

    const diffIssue = results.find((r) => r.orderCode === "SO-SUR-DIFF")!.issues[0]
    expect(diffIssue.issueType).toBe("SURCHARGE_MISMATCH")
    expect(diffIssue.internalValue).toBe(10000)
    expect(diffIssue.carrierValue).toBe(28000)
    expect(diffIssue.difference).toBe(18000)
    expect(diffIssue.signedDifference).toBe(18000)
  })

  it("detects missing in carrier, missing in internal, duplicates, missing keys, and tracks source file", () => {
    const internal = [
      { order_code: "", tracking_code: "", cod_amount: 0, shipping_fee: 0, status: "delivered" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-MISS-CAR", tracking_code: "GHN-MISS", cod_amount: 300000, shipping_fee: 25000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered", __sourceFile: "ghn.csv" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered", __sourceFile: "ghn.csv" },
      { order_code: "SO-GHOST", tracking_code: "VTP-GHOST", cod_amount: 450000, shipping_fee: 31000, status: "delivered", __sourceFile: "vtp.xlsx" },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const allTypes = results.flatMap((r) => r.issues.map((i) => i.issueType))

    expect(allTypes).toContain("MISSING_MATCHING_KEY")
    expect(allTypes).toContain("DUPLICATE_INTERNAL_ORDER")
    expect(allTypes).toContain("DUPLICATE_CARRIER_ROW")
    expect(allTypes).toContain("MISSING_IN_CARRIER_STATEMENT")
    expect(allTypes).toContain("MISSING_IN_INTERNAL_DATA")

    const missCarrier = results.find((r) => r.orderCode === "SO-MISS-CAR")!.issues[0]
    expect(missCarrier.signedDifference).toBe(-300000)

    const ghostRec = results.find((r) => r.orderCode === "SO-GHOST")!
    expect(ghostRec.carrierSourceFile).toBe("vtp.xlsx")
    expect(ghostRec.issues[0].signedDifference).toBe(31000)
  })

  it("summarizes multi-carrier merged records and resolution counts accurately", () => {
    const internal = [
      { order_code: "SO-1", tracking_code: "GHN-1", carrier: "GHN", cod_amount: 500000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-2", tracking_code: "GHTK-1", carrier: "GHTK", cod_amount: 400000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-3", tracking_code: "JT-1", carrier: "JT", cod_amount: 300000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-4", tracking_code: "SPXVN-1", carrier: "SPX", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-1", tracking_code: "GHN-1", carrier: "GHN", cod_amount: 500000, shipping_fee: 25000, status: "delivered", __sourceFile: "ghn.csv" },
      { order_code: "SO-2", tracking_code: "GHTK-1", carrier: "GHTK", cod_amount: 350000, shipping_fee: 40000, status: "delivered", __sourceFile: "ghtk.csv" },
      { order_code: "SO-3", tracking_code: "JT-1", carrier: "JT", cod_amount: 300000, shipping_fee: 27000, status: "delivered", __sourceFile: "jt.csv" }, // +2k tolerance
      { order_code: "SO-4", tracking_code: "SPXVN-1", carrier: "SPX", cod_amount: 200000, shipping_fee: 20000, status: "delivered", __sourceFile: "spx.csv" },
    ]

    const records = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const ghtkIssues = records.find((r) => r.carrier === "GHTK")!.issues
    const summary = summarizeReconciliation(records, {
      [ghtkIssues[0].id]: { status: "resolved", note: "Claimed", updatedAt: "2026-01-01T00:00:00Z" },
    })

    expect(summary.totalOrders).toBe(4)
    expect(summary.matchedOrders).toBe(2)
    expect(summary.matchedWithToleranceOrders).toBe(1)
    expect(summary.exceptionOrders).toBe(1)
    expect(summary.matchRate).toBe(75)
    expect(summary.totalCodVariance).toBe(50000)
    expect(summary.totalFeeVariance).toBe(15000)
    expect(summary.totalFinancialVariance).toBe(65000)
    expect(summary.toleranceIssueCount).toBe(1)
    expect(summary.toleranceVariance).toBe(2000)
    expect(summary.resolutionCounts.resolved).toBe(1)
    expect(summary.resolutionCounts.open).toBe(1)
    expect(summary.resolutionCounts.total).toBe(2)
    expect(summary.carrierBreakdown).toHaveLength(4)
  })
})
