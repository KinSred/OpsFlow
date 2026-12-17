import { describe, expect, it } from "vitest"
import {
  DEFAULT_RULE_CONFIG,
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
        weight: 500,
        status: "delivered",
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
      },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    expect(results).toHaveLength(1)
    expect(results[0].isMatch).toBe(true)
    expect(results[0].status).toBe("matched")
    expect(results[0].issues).toHaveLength(0)
  })

  it("distinguishes shipping fee within tolerance vs exceeding tolerance", () => {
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

    expect(high.isMatch).toBe(false)
    expect(high.status).toBe("exception")
    expect(high.issues[0].severity).toBe("high")
    expect(high.issues[0].difference).toBe(17000)
  })

  it("flags COD mismatch, surcharge, net COD remittance shortfall, weight variance, and status conflict", () => {
    const internal = [
      {
        order_code: "SO-ERR",
        tracking_code: "GHTK-ERR",
        carrier: "GHTK",
        cod_amount: 1000000,
        shipping_fee: 30000,
        weight: 800,
        status: "delivered",
      },
    ]
    const carrier = [
      {
        order_code: "SO-ERR",
        tracking_code: "GHTK-ERR",
        carrier: "GHTK",
        cod_amount: 900000,
        shipping_fee: 30000,
        surcharge: 20000,
        cod_remittance: 800000, // expected 900k - 30k - 20k = 850k -> 50k short
        weight: 1400,
        status: "in_transit",
      },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const issueTypes = results[0].issues.map((i) => i.issueType)

    expect(issueTypes).toContain("COD_MISMATCH")
    expect(issueTypes).toContain("SURCHARGE_MISMATCH")
    expect(issueTypes).toContain("COD_REMITTANCE_MISMATCH")
    expect(issueTypes).toContain("WEIGHT_MISMATCH")
    expect(issueTypes).toContain("STATUS_MISMATCH")
    expect(results[0].isMatch).toBe(false)
  })

  it("detects missing in carrier, missing in internal, duplicates, and missing keys", () => {
    const internal = [
      { order_code: "", tracking_code: "", cod_amount: 0, shipping_fee: 0, status: "delivered" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-MISS-CAR", tracking_code: "GHN-MISS", cod_amount: 300000, shipping_fee: 25000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-DUP", tracking_code: "GHN-DUP", cod_amount: 200000, shipping_fee: 20000, status: "delivered" },
      { order_code: "SO-GHOST", tracking_code: "VTP-GHOST", cod_amount: 450000, shipping_fee: 31000, status: "delivered" },
    ]

    const results = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const allTypes = results.flatMap((r) => r.issues.map((i) => i.issueType))

    expect(allTypes).toContain("MISSING_MATCHING_KEY")
    expect(allTypes).toContain("DUPLICATE_INTERNAL_ORDER")
    expect(allTypes).toContain("DUPLICATE_CARRIER_ROW")
    expect(allTypes).toContain("MISSING_IN_CARRIER_STATEMENT")
    expect(allTypes).toContain("MISSING_IN_INTERNAL_DATA")
  })

  it("summarizes carrier metrics, variances, and resolution counts accurately", () => {
    const internal = [
      { order_code: "SO-1", tracking_code: "GHN-1", carrier: "GHN", cod_amount: 500000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-2", tracking_code: "GHTK-1", carrier: "GHTK", cod_amount: 400000, shipping_fee: 25000, status: "delivered" },
    ]
    const carrier = [
      { order_code: "SO-1", tracking_code: "GHN-1", carrier: "GHN", cod_amount: 500000, shipping_fee: 25000, status: "delivered" },
      { order_code: "SO-2", tracking_code: "GHTK-1", carrier: "GHTK", cod_amount: 350000, shipping_fee: 40000, status: "delivered" },
    ]

    const records = runReconciliation(internal, carrier, DEFAULT_RULE_CONFIG)
    const ghtkIssues = records.find((r) => r.carrier === "GHTK")!.issues
    const summary = summarizeReconciliation(records, {
      [ghtkIssues[0].id]: { status: "resolved", note: "Claimed", updatedAt: "2026-01-01T00:00:00Z" },
    })

    expect(summary.totalOrders).toBe(2)
    expect(summary.matchedOrders).toBe(1)
    expect(summary.exceptionOrders).toBe(1)
    expect(summary.matchRate).toBe(50)
    expect(summary.totalCodVariance).toBe(50000)
    expect(summary.totalFeeVariance).toBe(15000)
    expect(summary.totalFinancialVariance).toBe(65000)
    expect(summary.resolutionCounts.resolved).toBe(1)
    expect(summary.resolutionCounts.open).toBe(1)
    expect(summary.carrierBreakdown).toHaveLength(2)
  })
})
