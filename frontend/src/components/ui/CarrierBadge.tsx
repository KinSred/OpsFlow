import type { CarrierCode } from "@/domain/import/normalization"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n/useI18n"

interface CarrierBadgeProps {
  carrier: CarrierCode
  className?: string
}

const CARRIER_STYLES: Record<CarrierCode, { bg: string; dot: string }> = {
  GHN: {
    bg: "border-orange-200 bg-orange-50 text-orange-900",
    dot: "bg-orange-600",
  },
  GHTK: {
    bg: "border-emerald-200 bg-emerald-50 text-emerald-900",
    dot: "bg-emerald-600",
  },
  ViettelPost: {
    bg: "border-rose-200 bg-rose-50 text-rose-900",
    dot: "bg-rose-600",
  },
  JT: {
    bg: "border-red-200 bg-red-50 text-red-900",
    dot: "bg-red-700",
  },
  SPX: {
    bg: "border-amber-200 bg-amber-50 text-amber-900",
    dot: "bg-amber-600",
  },
  Other: {
    bg: "border-slate-200 bg-slate-100 text-slate-800",
    dot: "bg-slate-500",
  },
}

export function CarrierBadge({ carrier, className }: CarrierBadgeProps) {
  const { t } = useI18n()
  const style = CARRIER_STYLES[carrier] ?? CARRIER_STYLES.Other

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-4 whitespace-nowrap",
        style.bg,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", style.dot)} aria-hidden="true" />
      {t.carriers[carrier]}
    </span>
  )
}
