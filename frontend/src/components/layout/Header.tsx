import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Menu, Search, Sparkles, Plus, X, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CarrierBadge } from "@/components/ui/CarrierBadge"
import { Badge } from "@/components/ui/badge"
import { useI18n, formatTemplate } from "@/i18n/useI18n"
import { useImportStore } from "@/store/importStore"
import { cn } from "@/lib/utils"

interface HeaderProps {
  onOpenMobileMenu: () => void
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const { locale, setLocale, t } = useI18n()
  const navigate = useNavigate()
  const runs = useImportStore((state) => state.runs)
  const activeRunId = useImportStore((state) => state.activeRunId)
  const reconResults = useImportStore((state) => state.reconResults)
  const loadDemoPreset = useImportStore((state) => state.loadDemoPreset)
  const addToast = useImportStore((state) => state.addToast)

  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")

  const activeRun = runs.find((r) => r.id === activeRunId) ?? null

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
      if (e.key === "Escape") {
        setSearchOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return reconResults.slice(0, 6)
    return reconResults
      .filter((r) => {
        const hay = `${r.trackingCode ?? ""} ${r.orderCode ?? ""} ${r.recipientName ?? ""} ${r.carrier}`.toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 8)
  }, [query, reconResults])

  const handleQuickDemo = () => {
    const run = loadDemoPreset("multi")
    addToast(formatTemplate(t.toasts.demoLoaded, { name: run.name }), "success")
    navigate("/")
  }

  return (
    <>
      <header className="h-14 border-b border-border bg-card flex items-center justify-between gap-2 px-3 sm:px-5 sticky top-0 z-20 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t.nav.openMenu}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline text-xs text-muted-foreground shrink-0">
              {t.header.activeRun}:
            </span>
            {activeRun ? (
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent transition-colors duration-150 truncate max-w-[165px] sm:max-w-[260px]"
                title={activeRun.name}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
                <span className="truncate">{activeRun.name}</span>
              </button>
            ) : (
              <span className="text-xs text-muted-foreground truncate">{t.header.noActiveRun}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden lg:inline-flex items-center gap-2 h-8 w-56 rounded-lg border border-input bg-background px-2.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate flex-1 text-left">{t.header.quickSearchPlaceholder}</span>
            <kbd className="font-mono-code text-[10px] px-1.5 py-0.5 rounded border border-border bg-card text-muted-foreground">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t.header.quickSearchPlaceholder}
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-card text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          {!activeRun && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleQuickDemo}
              className="hidden sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {t.header.quickDemo}
            </Button>
          )}

          <Button
            variant="default"
            size="sm"
            onClick={() => navigate("/wizard")}
            className="hidden sm:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.header.newRun}
          </Button>

          {/* Instant VI / EN Language Switcher */}
          <div
            role="group"
            aria-label={t.header.languageLabel}
            className="inline-flex items-center rounded-lg border border-border bg-muted p-0.5"
          >
            <button
              type="button"
              data-testid="locale-en"
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
              className={cn(
                "px-2 py-1 text-xs font-medium rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                locale === "en"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              EN
            </button>
            <button
              type="button"
              data-testid="locale-vi"
              aria-pressed={locale === "vi"}
              onClick={() => setLocale("vi")}
              className={cn(
                "px-2 py-1 text-xs font-medium rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                locale === "vi"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              VI
            </button>
          </div>
        </div>
      </header>

      {/* Quick Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-label={t.header.searchModalTitle}
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-border">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.header.quickSearchPlaceholder}
                autoFocus
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t.header.close}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {reconResults.length === 0 ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">{t.header.noActiveRun}</p>
                  <Button
                    size="sm"
                    onClick={() => {
                      handleQuickDemo()
                      setSearchOpen(false)
                    }}
                  >
                    {t.dashboard.loadDemoPrimary}
                  </Button>
                </div>
              ) : searchMatches.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">{t.header.searchNoMatch}</div>
              ) : (
                <div className="space-y-1">
                  <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
                    {t.header.searchResultsOrders}
                  </div>
                  {searchMatches.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        setQuery("")
                        navigate(
                          rec.issues.length > 0
                            ? `/exceptions?q=${encodeURIComponent(rec.trackingCode || rec.orderCode || "")}`
                            : "/"
                        )
                      }}
                      className="w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-accent transition-colors duration-150"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-xs font-medium text-foreground">
                            {rec.trackingCode || rec.orderCode || "—"}
                          </span>
                          <CarrierBadge carrier={rec.carrier} />
                        </div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5">
                          {rec.orderCode ? `${rec.orderCode}` : ""}
                          {rec.recipientName ? ` · ${rec.recipientName}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={
                            rec.status === "matched"
                              ? "success"
                              : rec.status === "matched_with_tolerance"
                                ? "warning"
                                : "destructive"
                          }
                        >
                          {t.recordStatus[rec.status]}
                        </Badge>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="px-3.5 py-2 border-t border-border bg-muted/40 text-xs text-muted-foreground">
              {t.header.searchHint}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
