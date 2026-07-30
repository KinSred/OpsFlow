import { BrowserRouter, Routes, Route } from "react-router-dom"
import { AppShell } from "@/components/layout/AppShell"
import { Dashboard } from "@/pages/Dashboard"
import { Wizard } from "@/pages/Wizard"

import { Exceptions } from "@/pages/Exceptions"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="wizard" element={<Wizard />} />
          <Route path="exceptions" element={<Exceptions />} />
          <Route path="*" element={<div className="p-4 text-center">Đang xây dựng...</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
