import { CheckCircle2, AlertCircle, Info, X } from "lucide-react"
import { useImportStore } from "@/store/importStore"
import { cn } from "@/lib/utils"

export function ToastContainer() {
  const toasts = useImportStore((state) => state.toasts)
  const dismissToast = useImportStore((state) => state.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm shadow-md bg-card text-foreground",
            toast.tone === "success" && "border-emerald-200 bg-emerald-50/95 text-emerald-950",
            toast.tone === "error" && "border-red-200 bg-red-50/95 text-red-950",
            toast.tone === "info" && "border-border bg-card"
          )}
        >
          {toast.tone === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />}
          {toast.tone === "error" && <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />}
          {toast.tone === "info" && <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-muted-foreground hover:text-foreground rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
