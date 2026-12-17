import { create } from "zustand"
import { en } from "./en"
import { vi } from "./vi"
import type { Locale, Translations } from "./types"
import type { ExportLocaleLabels } from "../domain/export/reportExporter"

const LOCALE_STORAGE_KEY = "opsflow:locale:v1"

function loadInitialLocale(): Locale {
  if (typeof window === "undefined") return "en"
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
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

export function buildExportLocaleLabels(t: Translations): ExportLocaleLabels {
  return {
    ...t.exportLabels,
    statusLabels: t.resolutionStatus,
    recordStatusLabels: t.recordStatus,
    issueTypeLabel: (issueType) => t.issueTypes[issueType].label,
  }
}
