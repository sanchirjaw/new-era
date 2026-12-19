"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { AdminSidebar } from "./admin-sidebar"
import { Menu } from "lucide-react"

interface AdminShellProps {
  children: React.ReactNode
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (pathname === "/admin/login") {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen overflow-hidden bg-void text-offwhite">

      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <AdminSidebar onNavigate={() => {}} />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-void/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 flex">
            <AdminSidebar onNavigate={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-void/90 px-4 py-3 backdrop-blur md:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Цэс нээх"
            className="rounded-lg p-1.5 text-grey transition-colors hover:bg-void-3"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-sm font-bold text-offwhite">Админ</span>
        </div>
        <div className="nera-admin mx-auto max-w-[1400px] p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}
