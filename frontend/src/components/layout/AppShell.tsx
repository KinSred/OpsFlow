import { useEffect, useState } from "react"
import { Outlet } from "react-router-dom"
import { Sidebar } from "./Sidebar"
import { Header } from "./Header"
import { ToastContainer } from "@/components/ui/ToastContainer"
import { useImportStore } from "@/store/importStore"

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const hydrateStore = useImportStore((state) => state.hydrateStore)

  useEffect(() => {
    void hydrateStore()
  }, [hydrateStore])

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 min-w-0">
          <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-7">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}
