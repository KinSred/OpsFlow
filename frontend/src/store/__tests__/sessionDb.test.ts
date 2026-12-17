import { describe, expect, it } from "vitest"
import {
  LEGACY_LOCALSTORAGE_KEY,
  loadWorkspaceFromDb,
  saveWorkspaceToDb,
} from "../sessionDb"
import { DEFAULT_RULE_CONFIG } from "../../domain/reconciliation/engine"
import type { MappingProfile, ReconciliationRun } from "../importStore"

/**
 * Minimal synchronous-microtask mock of IndexedDB sufficient to verify
 * opsflow-db store upgrade, reads, writes, legacy migration, and error handling.
 */
function createMockIndexedDb(options: { failOpen?: boolean } = {}): {
  idb: IDBFactory
  backingStore: Map<string, unknown>
} {
  const backingStore = new Map<string, unknown>()
  const storeNames = new Set<string>()

  const makeRequest = <T,>(executor: () => T) => {
    const req: Record<string, unknown> = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
    }
    queueMicrotask(() => {
      try {
        req.result = executor()
        if (typeof req.onsuccess === "function") {
          ;(req.onsuccess as () => void)()
        }
      } catch (err) {
        req.error = err
        if (typeof req.onerror === "function") {
          ;(req.onerror as () => void)()
        }
      }
    })
    return req as unknown as IDBRequest<T>
  }

  const db = {
    objectStoreNames: {
      contains: (name: string) => storeNames.has(name),
    },
    createObjectStore: (name: string) => {
      storeNames.add(name)
      return {} as IDBObjectStore
    },
    transaction: (_storeName: string, _mode: IDBTransactionMode) => {
      const tx: Record<string, unknown> = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: () => ({
          get: (key: string) => makeRequest(() => backingStore.get(key)),
          put: (value: unknown, key: string) => {
            backingStore.set(key, structuredClone(value))
            return makeRequest(() => key)
          },
        }),
      }
      queueMicrotask(() => {
        if (typeof tx.oncomplete === "function") {
          ;(tx.oncomplete as () => void)()
        }
      })
      return tx as unknown as IDBTransaction
    },
    close: () => {},
  } as unknown as IDBDatabase

  const idb = {
    open: () => {
      const req: Record<string, unknown> = {
        result: db,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      }
      queueMicrotask(() => {
        if (options.failOpen) {
          req.error = new Error("IndexedDB blocked by privacy policy")
          if (typeof req.onerror === "function") {
            ;(req.onerror as () => void)()
          }
          return
        }
        if (typeof req.onupgradeneeded === "function") {
          ;(req.onupgradeneeded as () => void)()
        }
        if (typeof req.onsuccess === "function") {
          ;(req.onsuccess as () => void)()
        }
      })
      return req as unknown as IDBOpenDBRequest
    },
  } as unknown as IDBFactory

  return { idb, backingStore }
}

function createMockStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key)
    },
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

const sampleRun: ReconciliationRun = {
  id: "run-001",
  name: "Dec Multi-Carrier",
  createdAt: "2026-12-12T10:00:00Z",
  sourceType: "upload",
  carrierLabel: "GHN + VTP",
  internalFileName: "internal.xlsx",
  carrierFileName: "ghn.csv +1",
  carrierFileNames: ["ghn.csv", "viettelpost_statement.xlsx"],
  ruleConfig: DEFAULT_RULE_CONFIG,
  records: [],
  resolutions: {},
}

const sampleProfile: MappingProfile = {
  id: "prof-ghn",
  name: "GHN Standard",
  sourceType: "carrier",
  mappings: [
    { sourceColumn: "Mã Vận Đơn GHN", targetField: "tracking_code" },
    { sourceColumn: "Tiền Thu Hộ (COD)", targetField: "cod_amount" },
  ],
  createdAt: "2026-12-12T10:00:00Z",
  updatedAt: "2026-12-12T10:00:00Z",
}

describe("sessionDb (IndexedDB persistence & legacy migration)", () => {
  it("persists and reloads runs, ruleConfig, and saved mapping profiles via IndexedDB", async () => {
    const { idb } = createMockIndexedDb()
    const localStorage = createMockStorage()

    const saveRes = await saveWorkspaceToDb(
      {
        runs: [sampleRun],
        activeRunId: sampleRun.id,
        ruleConfig: {
          tolerance: { ...DEFAULT_RULE_CONFIG.tolerance, deliveryDateDays: 3 },
        },
        mappingProfiles: [sampleProfile],
      },
      { idb, localStorage }
    )
    expect(saveRes.ok).toBe(true)

    const loadRes = await loadWorkspaceFromDb({ idb, localStorage })
    expect(loadRes.ok).toBe(true)
    expect(loadRes.data?.runs).toHaveLength(1)
    expect(loadRes.data?.runs[0].id).toBe("run-001")
    expect(loadRes.data?.activeRunId).toBe("run-001")
    expect(loadRes.data?.ruleConfig.tolerance.deliveryDateDays).toBe(3)
    expect(loadRes.data?.mappingProfiles).toHaveLength(1)
    expect(loadRes.data?.mappingProfiles[0].name).toBe("GHN Standard")
  })

  it("migrates legacy v1.0 localStorage sessions into IndexedDB and clears the old key", async () => {
    const { idb } = createMockIndexedDb()
    const localStorage = createMockStorage({
      [LEGACY_LOCALSTORAGE_KEY]: JSON.stringify({
        version: 1,
        runs: [sampleRun],
        activeRunId: sampleRun.id,
        ruleConfig: { tolerance: { cod: 1000, shippingFee: 3000 } },
      }),
    })

    const loadRes = await loadWorkspaceFromDb({ idb, localStorage })
    expect(loadRes.ok).toBe(true)
    expect(loadRes.data?.migratedFromLocalStorage).toBe(true)
    expect(loadRes.data?.runs).toHaveLength(1)
    expect(loadRes.data?.ruleConfig.tolerance.cod).toBe(1000)
    expect(localStorage.getItem(LEGACY_LOCALSTORAGE_KEY)).toBeNull()

    // Reloading again reads cleanly from IndexedDB without localStorage
    const secondLoad = await loadWorkspaceFromDb({ idb, localStorage })
    expect(secondLoad.ok).toBe(true)
    expect(secondLoad.data?.runs).toHaveLength(1)
    expect(secondLoad.data?.migratedFromLocalStorage).toBe(false)
  })

  it("returns explicit error status instead of swallowing failures when IndexedDB is blocked", async () => {
    const { idb } = createMockIndexedDb({ failOpen: true })
    const localStorage = createMockStorage()

    const saveRes = await saveWorkspaceToDb(
      {
        runs: [sampleRun],
        activeRunId: sampleRun.id,
        ruleConfig: DEFAULT_RULE_CONFIG,
        mappingProfiles: [],
      },
      { idb, localStorage }
    )
    expect(saveRes.ok).toBe(false)
    expect(saveRes.error).toContain("IndexedDB blocked")

    const loadRes = await loadWorkspaceFromDb({ idb, localStorage })
    expect(loadRes.ok).toBe(false)
    expect(loadRes.error).toContain("IndexedDB blocked")
  })
})
