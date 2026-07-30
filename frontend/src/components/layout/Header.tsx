import { Search, Bell, User } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Header() {
  return (
    <header className="h-14 border-b bg-card flex items-center justify-between px-4 sticky top-0 z-10 flex-shrink-0">
      <div className="flex items-center space-x-4">
        {/* Workspace Selector Mock */}
        <div className="text-sm font-medium">OpsFlow / <span className="text-muted-foreground">Kho Tổng</span></div>
      </div>
      <div className="flex items-center space-x-2">
        <Button variant="outline" size="sm" className="hidden md:flex text-muted-foreground w-48 justify-start">
          <Search className="mr-2 h-4 w-4" />
          <span>Tìm kiếm...</span>
          <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
            <span className="text-xs">⌘</span>K
          </kbd>
        </Button>
        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="icon">
          <User className="h-5 w-5 text-muted-foreground" />
        </Button>
      </div>
    </header>
  )
}
