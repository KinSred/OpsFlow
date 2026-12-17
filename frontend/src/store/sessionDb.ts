import { DEFAULT_RULE_CONFIG, type RuleConfig } from "../domain/reconciliation/engine"
import type { FieldMapping, MappingProfile, ReconciliationRun } from "./importStore"

export const DB_NAME = "opsflow-db"
export const DB_VERSION = 1
export const STORE_KV = "kv"
export const LEGACY_LOCALSTORAGE_KEY = "opsflow:sessions:v1"

const KEY_RUNS = "runs"
const KEY_META = "meta"
const KEY_MAPPING_PROFILES = "mappingProfiles"

export interface PersistedMeta {
  activeRunId: string | null
  ruleConfig: RuleConfig
}

export interface PersistedWorkspaceData {
  runs: ReconciliationRun[]
  activeRunId: string | null
  ruleConfig: RuleConfig
  mappingProfiles: MappingProfile[]
  migratedFromLocalStorage?: boolean
}

export interface StorageOperationResult<T = void> {
  ok: boolean
  data?: T
  error?: string
}

interface LegacyLocalStorageSnapshot {
  version?: number
  runs?: ReconciliationRun[]
  activeRunId?: string | null
  ruleConfig?: Partial<RuleConfig>
}

export interface StorageRuntimeEnv {
  idb?: IDBFactory | null
  localStorage?: Storage | null
}

function getRuntimeEnv(env?: StorageRuntimeEnv): { idb: IDBFactory | null; localStorage: Storage | null } {
  if (env) {
    return {
      idb: env.idb ?? null,
      localStorage: env.localStorage ?? null,
    }
  }
  const idb = typeof globalThis !== "undefined" && "indexedDB" in globalThis ? globalThis.indexedDB : null
  const ls = typeof window !== "undefined" ? window.localStorage : null
  return { idb, localStorage: ls }
}

function normalizeRuleConfig(raw?: Partial<RuleConfig> | null): RuleConfig {
  return {
    tolerance: {
      ...DEFAULT_RULE_CONFIG.tolerance,
      ...(raw?.tolerance ?? {}),
    },
    defaultCarrier: raw?.defaultCarrier,
  }
}

function openSessionDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = idb.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"))
  })
}

function kvGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, "readonly")
    const store = tx.objectStore(STORE_KV)
    const req = store.get(key)
    req.onsuccess = () => resolve(req.result as T | undefined)
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB get failed for "${key}"`))
  })
}

function kvSetMany(db: IDBDatabase, entries: Array<[string, unknown]>): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, "readwrite")
    const store = tx.objectStore(STORE_KV)
    for (const [key, value] of entries) {
      store.put(value, key)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"))
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"))
  })
}

function readLegacyLocalStorage(ls: Storage | null): LegacyLocalStorageSnapshot | null {
  if (!ls) return null
  try {
    const raw = ls.getItem(LEGACY_LOCALSTORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LegacyLocalStorageSnapshot
    return parsed && typeof parsed === "object" ? parsed : null
  } catch {
    return null
  }
}

function sanitizeProfiles(raw: unknown): MappingProfile[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (p): p is MappingProfile =>
      Boolean(p) &&
      typeof p === "object" &&
      typeof (p as MappingProfile).id === "string" &&
      typeof (p as MappingProfile).name === "string" &&
      ((p as MappingProfile).sourceType === "internal" || (p as MappingProfile).sourceType === "carrier") &&
      Array.isArray((p as MappingProfile).mappings) &&
      (p as MappingProfile).mappings.every(
        (m: FieldMapping) => Boolean(m) && typeof m.sourceColumn === "string"
      )
  )
}

/**
 * Loads persisted runs, active session metadata, and saved mapping profiles
 * from IndexedDB. Automatically migrates any legacy `opsflow:sessions:v1`
 * localStorage snapshot into IndexedDB and clears the legacy key once stored.
 */
export async function loadWorkspaceFromDb(
  env?: StorageRuntimeEnv
): Promise<StorageOperationResult<PersistedWorkspaceData>> {
  const { idb, localStorage: ls } = getRuntimeEnv(env)

  if (!idb) {
    // Fallback read in non-browser / restricted environments
    const legacy = readLegacyLocalStorage(ls)
    const runs = Array.isArray(legacy?.runs) ? legacy.runs : []
    const activeRunId =
      typeof legacy?.activeRunId === "string" && runs.some((r) => r.id === legacy.activeRunId)
        ? legacy.activeRunId
        : runs[0]?.id ?? null
    return {
      ok: typeof window === "undefined",
      data: {
        runs,
        activeRunId,
        ruleConfig: normalizeRuleConfig(legacy?.ruleConfig),
        mappingProfiles: [],
      },
      error: typeof window !== "undefined" ? "IndexedDB is unavailable in this browser context" : undefined,
    }
  }

  let db: IDBDatabase | null = null
  try {
    db = await openSessionDb(idb)
    const [storedRuns, storedMeta, storedProfiles] = await Promise.all([
      kvGet<ReconciliationRun[]>(db, KEY_RUNS),
      kvGet<PersistedMeta>(db, KEY_META),
      kvGet<MappingProfile[]>(db, KEY_MAPPING_PROFILES),
    ])

    let runs = Array.isArray(storedRuns) ? storedRuns : []
    let activeRunId = storedMeta?.activeRunId ?? null
    let ruleConfig = normalizeRuleConfig(storedMeta?.ruleConfig)
    const mappingProfiles = sanitizeProfiles(storedProfiles)
    let migratedFromLocalStorage = false

    // Migrate legacy v1.0 localStorage sessions into IndexedDB cleanly
    const legacy = readLegacyLocalStorage(ls)
    if (legacy) {
      const legacyRuns = Array.isArray(legacy.runs) ? legacy.runs : []
      if (legacyRuns.length > 0) {
        const existingIds = new Set(runs.map((r) => r.id))
        const merged = [...runs, ...legacyRuns.filter((r) => !existingIds.has(r.id))]
        runs = merged
      }
      if (!activeRunId && typeof legacy.activeRunId === "string") {
        activeRunId = legacy.activeRunId
      }
      if (!storedMeta?.ruleConfig && legacy.ruleConfig) {
        ruleConfig = normalizeRuleConfig(legacy.ruleConfig)
      }

      if (activeRunId && !runs.some((r) => r.id === activeRunId)) {
        activeRunId = runs[0]?.id ?? null
      }

      await kvSetMany(db, [
        [KEY_RUNS, runs],
        [KEY_META, { activeRunId, ruleConfig } satisfies PersistedMeta],
        [KEY_MAPPING_PROFILES, mappingProfiles],
      ])
      migratedFromLocalStorage = true

      try {
        ls?.removeItem(LEGACY_LOCALSTORAGE_KEY)
      } catch {
        // Ignore inability to delete legacy localStorage entry
      }
    }

    if (activeRunId && !runs.some((r) => r.id === activeRunId)) {
      activeRunId = runs[0]?.id ?? null
    }

    return {
      ok: true,
      data: {
        runs,
        activeRunId,
        ruleConfig,
        mappingProfiles,
        migratedFromLocalStorage,
      },
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to read IndexedDB storage"
    return {
      ok: false,
      data: {
        runs: [],
        activeRunId: null,
        ruleConfig: DEFAULT_RULE_CONFIG,
        mappingProfiles: [],
      },
      error: message,
    }
  } finally {
    db?.close()
  }
}

export async function saveWorkspaceToDb(
  payload: {
    runs: ReconciliationRun[]
    activeRunId: string | null
    ruleConfig: RuleConfig
    mappingProfiles: MappingProfile[]
  },
  env?: StorageRuntimeEnv
): Promise<StorageOperationResult> {
  const { idb } = getRuntimeEnv(env)
  if (!idb) {
    if (typeof window === "undefined") {
      return { ok: true }
    }
    return { ok: false, error: "IndexedDB is unavailable in this browser context" }
  }

  let db: IDBDatabase | null = null
  try {
    db = await openSessionDb(idb)
    await kvSetMany(db, [
      [KEY_RUNS, payload.runs],
      [
        KEY_META,
        {
          activeRunId: payload.activeRunId,
          ruleConfig: payload.ruleConfig,
        } satisfies PersistedMeta,
      ],
      [KEY_MAPPING_PROFILES, payload.mappingProfiles],
    ])
    return { ok: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to persist workspace to IndexedDB"
    return { ok: false, error: message }
  } finally {
    db?.close()
  }
}
