import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "./button"
import { formatTemplate, useI18n } from "@/i18n/useI18n"

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const

interface TablePaginationProps {
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  testIdPrefix?: string
}

export function TablePagination({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  testIdPrefix = "table",
}: TablePaginationProps) {
  const { t } = useI18n()

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const from = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(totalItems, safePage * pageSize)

  return (
    <div className="px-4 py-2.5 border-t border-border bg-muted/30 text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
      <span data-testid={`${testIdPrefix}-pagination-range`} className="font-mono-code">
        {formatTemplate(t.pagination.showingRange, {
          from: from.toLocaleString(),
          to: to.toLocaleString(),
          total: totalItems.toLocaleString(),
        })}
      </span>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-1.5">
          <span>{t.pagination.rowsPerPage}:</span>
          <select
            aria-label={t.pagination.rowsPerPage}
            data-testid={`${testIdPrefix}-page-size`}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 rounded-md border border-input bg-card px-2 text-xs font-mono-code text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="inline-flex items-center gap-1.5">
          <span className="font-mono-code text-foreground px-1">
            {formatTemplate(t.pagination.pageOf, { page: safePage, totalPages })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid={`${testIdPrefix}-page-prev`}
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label={t.pagination.previous}
            className="h-7 px-2"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.pagination.previous}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid={`${testIdPrefix}-page-next`}
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label={t.pagination.next}
            className="h-7 px-2"
          >
            <span className="hidden sm:inline">{t.pagination.next}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
