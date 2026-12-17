import { create } from "zustand"
import { en } from "./en"
import { vi } from "./vi"
import type { Locale, Translations } from "./types"
import type { ExportLocaleLabels } from "../domain/export/reportExporter"
import type { ReconciliationIssue } from "../domain/reconciliation/engine"
import { normalizeNumber } from "../domain/import/normalization"

const LOCALE_STORAGE_KEY = "ezrecon:locale:v1"
const LEGACY_LOCALE_STORAGE_KEY = "opsflow:locale:v1"

function loadInitialLocale(): Locale {
  if (typeof window === "undefined") return "en"
  try {
    const stored =
      window.localStorage.getItem(LOCALE_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_LOCALE_STORAGE_KEY)
    if (stored === "vi" || stored === "en") return stored
  } catch {
    // Ignore storage errors in private browsing
  }
  return "en"
}

function syncDocumentMeta(locale: Locale) {
  if (typeof document === "undefined") return
  document.documentElement.lang = locale
  document.title = locale === "vi" ? vi.meta.documentTitle : en.meta.documentTitle
}

interface I18nState {
  locale: Locale
  t: Translations
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
}

const initialLocale = loadInitialLocale()
syncDocumentMeta(initialLocale)

export const useI18n = create<I18nState>((set, get) => ({
  locale: initialLocale,
  t: initialLocale === "vi" ? vi : en,
  setLocale: (locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // Ignore storage errors
    }
    syncDocumentMeta(locale)
    set({ locale, t: locale === "vi" ? vi : en })
  },
  toggleLocale: () => {
    const next: Locale = get().locale === "en" ? "vi" : "en"
    get().setLocale(next)
  },
}))

export function getTranslations(locale: Locale): Translations {
  return locale === "vi" ? vi : en
}

export function formatTemplate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`
  )
}

export function formatVnd(amount: number, locale: Locale): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0
  const formatted = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(num)
  return `${formatted} ₫`
}

export function formatSignedVnd(amount: number, locale: Locale): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0
  const prefix = num > 0 ? "+" : ""
  const formatted = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(num)
  return `${prefix}${formatted} ₫`
}

export function formatDateTime(iso: string, locale: Locale): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function formatIssueValue(
  fieldName: string,
  val: string | number | null,
  locale: Locale,
  t: Translations
): string {
  if (val === null || val === undefined || val === "" || val === "N/A") return "—"
  if (fieldName === "status" && typeof val === "string") {
    const map = t.canonicalStatus as Record<string, string>
    return map[val] ?? val
  }
  if (
    typeof val === "number" &&
    (fieldName === "cod_amount" ||
      fieldName === "shipping_fee" ||
      fieldName === "surcharge" ||
      fieldName === "cod_remittance")
  ) {
    return formatVnd(val, locale)
  }
  if (typeof val === "number" && fieldName === "weight") {
    const numFmt = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(val)
    return `${numFmt} g`
  }
  return String(val)
}

export function formatIssueDifference(
  issue: ReconciliationIssue,
  locale: Locale,
  t: Translations
): string | null {
  if (issue.issueType === "STATUS_MISMATCH") {
    const map = t.canonicalStatus as Record<string, string>
    const intLabel =
      typeof issue.internalValue === "string"
        ? (map[issue.internalValue] ?? issue.internalValue)
        : "—"
    const carLabel =
      typeof issue.carrierValue === "string"
        ? (map[issue.carrierValue] ?? issue.carrierValue)
        : "—"
    return `${intLabel} → ${carLabel}`
  }

  const signed = typeof issue.signedDifference === "number" ? issue.signedDifference : null
  const numeric = signed !== null ? signed : typeof issue.difference === "number" ? issue.difference : null

  if (numeric !== null) {
    if (issue.fieldName === "weight") {
      const prefix = signed !== null && numeric > 0 ? "+" : ""
      const numFmt = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(numeric)
      return `${prefix}${numFmt} g`
    }
    if (issue.fieldName === "delivery_date") {
      const prefix = signed !== null && numeric > 0 ? "+" : ""
      const unit = locale === "vi" ? "ngày" : Math.abs(numeric) === 1 ? "day" : "days"
      return `${prefix}${numeric} ${unit}`
    }
    return signed !== null ? formatSignedVnd(numeric, locale) : formatVnd(numeric, locale)
  }

  if (issue.difference === null || issue.difference === undefined || issue.difference === "") {
    return null
  }
  return String(issue.difference)
}

export function formatIssueTolerance(
  tolerance: string,
  locale: Locale,
  t: Translations
): string | null {
  if (!tolerance || tolerance === "N/A") return null
  if (tolerance === "Exact") return t.exceptions.toleranceExact
  const vndMatch = /^([\d,.\s]+)\s*VND$/i.exec(tolerance.trim())
  if (vndMatch) {
    return formatVnd(normalizeNumber(vndMatch[1]), locale)
  }
  const weightMatch = /^([\d,.\s]+)\s*g\s*\/\s*(\d+%)$/i.exec(tolerance.trim())
  if (weightMatch) {
    const numFmt = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(
      normalizeNumber(weightMatch[1])
    )
    return `${numFmt} g / ${weightMatch[2]}`
  }
  const dayMatch = /^(\d+)\s*d$/i.exec(tolerance.trim())
  if (dayMatch) {
    const days = Number.parseInt(dayMatch[1], 10)
    const unit = locale === "vi" ? "ngày" : days === 1 ? "day" : "days"
    return `${days} ${unit}`
  }
  return tolerance
}

export function buildExportLocaleLabels(t: Translations, locale: Locale = "en"): ExportLocaleLabels {
  return {
    ...t.exportLabels,
    statusLabels: t.resolutionStatus,
    recordStatusLabels: t.recordStatus,
    severityLabels: t.severity,
    issueTypeLabel: (issueType) => t.issueTypes[issueType].label,
    fieldLabel: (fieldName) => t.fieldLabels[fieldName] ?? fieldName,
    formatValue: (fieldName, value) => {
      if (value === null || value === undefined || value === "" || value === "N/A") return "—"
      if (typeof value === "number") return value
      if (fieldName === "status") {
        const map = t.canonicalStatus as Record<string, string>
        return map[value] ?? value
      }
      return value
    },
    formatDifference: (issue) => {
      if (issue.issueType === "STATUS_MISMATCH") {
        return formatIssueDifference(issue, locale, t) ?? ""
      }
      if (typeof issue.signedDifference === "number") return issue.signedDifference
      if (typeof issue.difference === "number") return issue.difference
      if (issue.difference === null || issue.difference === undefined || issue.difference === "") return ""
      return formatIssueDifference(issue, locale, t) ?? ""
    },
    formatTolerance: (tolerance) => formatIssueTolerance(tolerance, locale, t) ?? "—",
  }
}
