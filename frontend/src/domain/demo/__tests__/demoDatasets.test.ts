import { describe, expect, it } from "vitest"
import { buildDemoReconciliation, type DemoPresetId } from "../demoDatasets"
import { summarizeReconciliation } from "../../reconciliation/engine"

describe("demoDatasets", () => {
  it("runs multi-carrier demo through real reconciliation engine with all 3 carriers", () => {
    const { meta, records } = buildDemoReconciliation("multi")
    const summary = summarizeReconciliation(records)

    expect(meta.carrierLabel).toContain("GHN")
    expect(records.length).toBe(32) // 30 internal + 2 extra carrier-only rows
    expect(summary.carrierBreakdown.map((c) => c.carrier).sort()).toEqual(["GHN", "GHTK", "ViettelPost"])
    expect(summary.matchedOrders).toBeGreaterThan(10)
    expect(summary.matchedWithToleranceOrders).toBe(2)
    expect(summary.exceptionOrders).toBeGreaterThan(8)
    expect(summary.categoryCounts.cod).toBeGreaterThanOrEqual(4)
    expect(summary.categoryCounts.fee).toBeGreaterThanOrEqual(4)
    expect(summary.categoryCounts.missing_carrier).toBe(3)
    expect(summary.categoryCounts.missing_internal).toBe(2)
  })

  it.each<DemoPresetId>(["ghn", "ghtk", "viettelpost"])(
    "produces clean isolated carrier dataset for preset %s",
    (preset) => {
      const { records } = buildDemoReconciliation(preset)
      expect(records.length).toBeGreaterThanOrEqual(10)
      const uniqueCarriers = new Set(records.map((r) => r.carrier))
      expect(uniqueCarriers.size).toBe(1)
    }
  )
})
