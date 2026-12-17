import { useEffect } from "react"
import { NavLink } from "react-router-dom"
import {
  LayoutDashboard,
  FileSpreadsheet,
  AlertTriangle,
  History,
  ShieldCheck,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n/useI18n"
import { useImportStore } from "@/store/importStore"
import { isToleranceIssue } from "@/domain/reconciliation/engine"

interface SidebarProps {
  mobileOpen: boolean
  onCloseMobile: () => void
}

function OpsFlowLogoMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className="h-7 w-7 shrink-0"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#0F5E7A" />
      <path
        d="M8 10.5h9.5a2.5 2.5 0 0 1 0 5H11"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24 21.5h-9.5a2.5 2.5 0 0 1 0-5H21"
        stroke="#A7F3D0"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="10.5" r="1.75" fill="#FFFFFF" />
      <circle cx="24" cy="21.5" r="1.75" fill="#A7F3D0" />
    </svg>
  )
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { t } = useI18n()
  const reconResults = useImportStore((state) => state.reconResults)
  const resolutions = useImportStore((state) => state.resolutions)
  const runsCount = useImportStore((state) => state.runs.length)

  const openExceptionsCount = reconResults.reduce((acc, rec) => {
    const openInRec = rec.issues.filter(
      (i) => !isToleranceIssue(i) && (resolutions[i.id]?.status ?? "open") !== "resolved"
    ).length
    return acc + openInRec
  }, 0)

  useEffect(() => {
    if (!mobileOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [mobileOpen, onCloseMobile])

  const routes = [
    { name: t.nav.dashboard, path: "/", icon: LayoutDashboard, end: true },
    { name: t.nav.wizard, path: "/wizard", icon: FileSpreadsheet, end: false },
    {
      name: t.nav.exceptions,
      path: "/exceptions",
      icon: AlertTriangle,
      end: false,
      badge: openExceptionsCount > 0 ? openExceptionsCount : undefined,
      badgeTone: "danger" as const,
    },
    {
      name: t.nav.history,
      path: "/history",
      icon: History,
      end: false,
      badge: runsCount > 0 ? runsCount : undefined,
      badgeTone: "neutral" as const,
    },
  ]

  const renderNavContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-card">
      <div className="h-14 flex items-center justify-between px-4 border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <OpsFlowLogoMark />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground tracking-tight leading-tight">OpsFlow</div>
            <div className="text-[11px] text-muted-foreground truncate leading-tight">{t.nav.workspaceLabel}</div>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.nav.closeMenu}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav
        className="flex-1 p-3 space-y-1 overflow-y-auto"
        aria-label={isMobile ? "Mobile navigation" : "Primary navigation"}
      >
        {routes.map((route) => (
          <NavLink
            key={route.path}
            to={route.path}
            end={route.end}
            onClick={isMobile ? onCloseMobile : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center justify-between h-9 px-3 text-sm font-medium rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )
            }
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <route.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{route.name}</span>
            </span>
            {route.badge !== undefined && (
              <span
                className={cn(
                  "ml-2 font-mono-code text-[11px] font-medium px-1.5 py-0.5 rounded-md leading-none",
                  route.badgeTone === "danger"
                    ? "bg-red-50 text-red-700 border border-red-200"
                    : "bg-secondary text-muted-foreground"
                )}
              >
                {route.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border space-y-2.5 shrink-0">
        <div className="rounded-lg bg-muted/70 border border-border/80 p-3 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-xs text-muted-foreground leading-relaxed">{t.nav.localPrivacyNote}</p>
        </div>
        <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground font-mono-code">
          <span>OpsFlow</span>
          <span>{t.nav.versionLabel}</span>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden md:flex md:sticky md:top-0 md:h-screen md:w-60 lg:w-64 border-r border-border bg-card shrink-0 flex-col">
        {renderNavContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex" role="dialog" aria-modal="true" aria-label={t.nav.workspaceLabel}>
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full border-r border-border shadow-xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
