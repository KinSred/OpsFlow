import { useCallback, useEffect, useRef, useState } from "react"
import { Search, ChevronDown, Check } from "lucide-react"
import { getStandardFields, type SourceType } from "../../domain/import/columnInference"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n/useI18n"

interface MappingDropdownProps {
  value: string | null
  onChange: (value: string | null) => void
  suggestedField: string | null
  usedFields: string[]
  sourceType: SourceType
}

interface MenuPosition {
  top: number
  left: number
  width: number
}

export function MappingDropdown({
  value,
  onChange,
  suggestedField,
  usedFields,
  sourceType,
}: MappingDropdownProps) {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const fields = getStandardFields(sourceType)

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const estimatedHeight = 290
    const spaceBelow = window.innerHeight - rect.bottom
    const openAbove = spaceBelow < estimatedHeight && rect.top > estimatedHeight
    const width = Math.max(rect.width, 240)
    const left = Math.min(rect.left, window.innerWidth - width - 12)
    setMenuPos({
      top: openAbove ? Math.max(12, rect.top - estimatedHeight - 4) : rect.bottom + 4,
      left: Math.max(12, left),
      width,
    })
  }, [])

  useEffect(() => {
    if (!isOpen) return
    computePosition()

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }
    const handleScrollOrResize = () => computePosition()

    document.addEventListener("mousedown", handleClickOutside)
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("resize", handleScrollOrResize)
    window.addEventListener("scroll", handleScrollOrResize, true)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("resize", handleScrollOrResize)
      window.removeEventListener("scroll", handleScrollOrResize, true)
    }
  }, [isOpen, computePosition])

  const getFieldLabel = (fieldId: string, fallback: string) => t.fieldLabels[fieldId] ?? fallback

  const query = search.trim().toLowerCase()
  const filteredFields = fields.filter((f) => {
    if (!query) return true
    const localized = getFieldLabel(f.id, f.labelEn).toLowerCase()
    return (
      localized.includes(query) ||
      f.label.toLowerCase().includes(query) ||
      f.labelEn.toLowerCase().includes(query) ||
      f.id.toLowerCase().includes(query) ||
      f.aliases.some((a) => a.toLowerCase().includes(query))
    )
  })

  const suggested = fields.find((f) => f.id === suggestedField)
  const selected = fields.find((f) => f.id === value)

  return (
    <div className="relative w-full min-w-[220px]">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev)
          setSearch("")
        }}
        className={cn(
          "w-full flex items-center justify-between gap-2 h-9 px-3 rounded-lg border text-sm text-left bg-card hover:bg-muted/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !value ? "text-muted-foreground border-dashed border-input" : "border-input text-foreground"
        )}
      >
        <span className="truncate">
          {selected ? getFieldLabel(selected.id, selected.labelEn) : t.wizard.ignoreColumn}
        </span>
        <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
      </button>

      {isOpen && menuPos && (
        <div
          ref={menuRef}
          style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}
          className="fixed z-50 bg-popover border border-border rounded-lg shadow-xl overflow-hidden flex flex-col"
        >
          <div className="p-2 border-b border-border flex items-center gap-2 bg-muted/30">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              className="flex-1 bg-transparent border-none outline-none text-xs placeholder:text-muted-foreground min-w-0"
              placeholder={t.wizard.searchFieldPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>

          <div className="max-h-60 overflow-y-auto p-1 space-y-0.5">
            <button
              type="button"
              className="w-full text-left px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground rounded-md"
              onClick={() => {
                onChange(null)
                setIsOpen(false)
              }}
            >
              {t.wizard.ignoreColumnOption}
            </button>

            {search === "" && suggested && (
              <>
                <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-primary">
                  {t.wizard.suggestedGroup}
                </div>
                <button
                  type="button"
                  className={cn(
                    "w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between hover:bg-accent rounded-md",
                    value === suggested.id && "bg-primary/10 text-primary"
                  )}
                  onClick={() => {
                    onChange(suggested.id)
                    setIsOpen(false)
                  }}
                >
                  <span className="font-medium truncate">
                    {getFieldLabel(suggested.id, suggested.labelEn)}
                  </span>
                  {value === suggested.id && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                </button>
                <div className="border-t border-border my-1" />
              </>
            )}

            <div className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-muted-foreground">
              {t.wizard.allFieldsGroup}
            </div>

            {filteredFields.map((field) => {
              const isUsed = usedFields.includes(field.id) && value !== field.id
              return (
                <button
                  type="button"
                  key={field.id}
                  className={cn(
                    "w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between hover:bg-accent rounded-md",
                    value === field.id && "bg-primary/10 text-primary",
                    isUsed && "opacity-60"
                  )}
                  onClick={() => {
                    onChange(field.id)
                    setIsOpen(false)
                  }}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-medium flex items-center gap-1.5">
                      <span className="truncate">{getFieldLabel(field.id, field.labelEn)}</span>
                      {field.required && (
                        <span className="text-[10px] bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 rounded">
                          {t.wizard.requiredTag}
                        </span>
                      )}
                    </div>
                    {isUsed && (
                      <div className="text-[11px] text-warning">{t.wizard.alreadyMappedHint}</div>
                    )}
                  </div>
                  {value === field.id && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                </button>
              )
            })}

            {filteredFields.length === 0 && (
              <div className="p-3 text-center text-xs text-muted-foreground">
                {t.wizard.noFieldFound}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
