import { NavLink } from "react-router-dom"
import { cn } from "@/lib/utils"
import { 
  LayoutDashboard, 
  FileSpreadsheet, 
  Package, 
  AlertTriangle, 
  FileText,
  Settings,
  Database
} from "lucide-react"

export function Sidebar() {
  const routes = [
    { name: "Tổng quan", path: "/", icon: LayoutDashboard },
    { name: "Đối soát mới", path: "/wizard", icon: FileSpreadsheet },
    { name: "Bảng kê vận chuyển", path: "/statements", icon: FileText },
    { name: "Ngoại lệ", path: "/exceptions", icon: AlertTriangle },
    { name: "Kho & Biểu phí", path: "/config", icon: Database },
    { name: "Cài đặt", path: "/settings", icon: Settings },
  ]

  return (
    <aside className="w-64 border-r bg-card flex-shrink-0 hidden md:flex flex-col">
      <div className="h-14 flex items-center px-4 border-b font-semibold text-lg text-primary">
        <Package className="w-5 h-5 mr-2" />
        OpsFlow
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {routes.map((route) => (
          <NavLink
            key={route.path}
            to={route.path}
            className={({ isActive }) =>
              cn(
                "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                isActive 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )
            }
          >
            <route.icon className="w-4 h-4 mr-3" />
            {route.name}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t text-xs text-muted-foreground">
        &copy; 2026 OpsFlow Inc.
      </div>
    </aside>
  )
}
