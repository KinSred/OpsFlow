import { describe, expect, it } from "vitest"
import { buildDemoReconciliation, type DemoPresetId } from "../demoDatasets"
import { summarizeReconciliation } from "../../reconciliation/engine"

describe("demoDatasets", () => {
  it("runs multi-carrier demo through real reconciliation engine with all 5 carriers", () => {
    const { meta, records } = buildDemoReconciliation("multi")
    const summary = summarizeReconciliation(records)

    expect(meta.carrierLabel).toContain("GHN")
    expect(meta.carrierLabel).toContain("J&T")
    expect(meta.carrierLabel).toContain("SPX")
    expect(records.length).toBe(42) // 40 internal + 2 extra carrier-only rows
    expect(summary.carrierBreakdown.map((c) => c.carrier).sort()).toEqual([
      "GHN",
      "GHTK",
      "JT",
      "SPX",
      "ViettelPost",
    ])
    expect(summary.matchedOrders).toBeGreaterThan(15)
    expect(summary.matchedWithToleranceOrders).toBe(3) // SO-2407, SO-2412, SO-2438
    expect(summary.toleranceIssueCount).toBe(3)
    expect(summary.toleranceVariance).toBe(9500) // 3000 + 4000 + 2500
    expect(summary.exceptionOrders).toBeGreaterThan(12)
    expect(summary.categoryCounts.cod).toBeGreaterThanOrEqual(6)
    expect(summary.categoryCounts.fee).toBeGreaterThanOrEqual(5)
    expect(summary.categoryCounts.missing_carrier).toBe(4)
    expect(summary.categoryCounts.missing_internal).toBe(2)

    // Verify DELIVERY_DATE_MISMATCH is active in JT demo record SO-2433
    const jtDateRec = records.find((r) => r.orderCode === "SO-2433")!
    expect(jtDateRec.issues.some((i) => i.issueType === "DELIVERY_DATE_MISMATCH")).toBe(true)
  })

  it.each<DemoPresetId>(["ghn", "ghtk", "viettelpost", "jt", "spx"])(
    "produces clean isolated carrier dataset for preset %s",
    (preset) => {
      const { records } = buildDemoReconciliation(preset)
      expect(records.length).toBeGreaterThanOrEqual(5)
      const uniqueCarriers = new Set(records.map((r) => r.carrier))
      expect(uniqueCarriers.size).toBe(1)
    }
  )
})
