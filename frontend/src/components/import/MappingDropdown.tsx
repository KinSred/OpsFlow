import { useState, useRef, useEffect } from "react"
import { Search, ChevronDown, Check } from "lucide-react"
import { getStandardFields } from "../../domain/import/columnInference"
import type { SourceType } from "../../domain/import/columnInference"
import { cn } from "@/lib/utils"

interface MappingDropdownProps {
  value: string | null
  onChange: (value: string | null) => void
  suggestedField: string | null
  usedFields: string[]
  sourceType: SourceType
}

export function MappingDropdown({ value, onChange, suggestedField, usedFields, sourceType }: MappingDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const dropdownRef = useRef<HTMLDivElement>(null)

  const fields = getStandardFields(sourceType)
  
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const filteredFields = fields.filter(f => 
    f.label.toLowerCase().includes(search.toLowerCase()) || 
    f.aliases.some(a => a.toLowerCase().includes(search.toLowerCase()))
  )

  const suggested = fields.find(f => f.id === suggestedField)
  const selected = fields.find(f => f.id === value)

  return (
    <div className="relative w-full min-w-[250px]" ref={dropdownRef}>
      <div 
        className={cn(
          "flex items-center justify-between p-2 border rounded-md cursor-pointer bg-background hover:bg-muted/50 transition-colors",
          !value && "text-muted-foreground border-dashed border-2"
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate pr-4">
          {selected ? selected.label : "Bỏ qua cột này"}
        </span>
        <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg overflow-hidden flex flex-col">
          <div className="p-2 border-b flex items-center bg-muted/20">
            <Search className="w-4 h-4 text-muted-foreground mr-2 shrink-0" />
            <input 
              type="text" 
              className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground min-w-0"
              placeholder="Tìm kiếm trường..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          
          <div className="max-h-60 overflow-y-auto p-1">
            <div 
              className="p-2 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer rounded-sm"
              onClick={() => { onChange(null); setIsOpen(false); }}
            >
              Bỏ qua cột này (Không map)
            </div>

            {search === "" && suggested && (
              <>
                <div className="px-2 py-1 mt-2 text-xs font-semibold text-primary uppercase tracking-wider">
                  Gợi ý
                </div>
                <div 
                  className={cn(
                    "p-2 text-sm flex items-center justify-between hover:bg-accent hover:text-accent-foreground cursor-pointer rounded-sm",
                    value === suggested.id && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => { onChange(suggested.id); setIsOpen(false); }}
                >
                  <div>
                    <div className="font-medium">{suggested.label}</div>
                    <div className="text-xs text-muted-foreground truncate max-w-[200px]">Alias: {suggested.aliases.join(", ")}</div>
                  </div>
                  {value === suggested.id && <Check className="w-4 h-4 text-primary" />}
                </div>
                <div className="border-t my-1"></div>
              </>
            )}

            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Tất cả trường
            </div>
            {filteredFields.map(field => {
              const isUsed = usedFields.includes(field.id) && value !== field.id
              return (
                <div 
                  key={field.id}
                  className={cn(
                    "p-2 text-sm flex items-center justify-between hover:bg-accent hover:text-accent-foreground cursor-pointer rounded-sm",
                    value === field.id && "bg-accent text-accent-foreground",
                    isUsed && "opacity-50"
                  )}
                  onClick={() => { onChange(field.id); setIsOpen(false); }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium flex items-center gap-2">
                      {field.label}
                      {field.required && <span className="text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded uppercase">Bắt buộc</span>}
                    </div>
                    {isUsed && <div className="text-xs text-warning">Đã được map ở cột khác</div>}
                  </div>
                  {value === field.id && <Check className="w-4 h-4 text-primary shrink-0" />}
                </div>
              )
            })}
            
            {filteredFields.length === 0 && (
              <div className="p-4 text-center text-sm text-muted-foreground">
                Không tìm thấy trường nào.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
