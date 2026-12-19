"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { LayoutDashboard, BookOpen, Users, CreditCard, ImageIcon, Database, Settings, LogOut, Sparkles, ExternalLink } from "lucide-react"
import { Wordmark } from "@/components/logo"

const sidebarItems = [
  { title: "Хянах самбар", href: "/admin", icon: LayoutDashboard },
  { title: "Хичээлүүд", href: "/admin/courses", icon: BookOpen },
  { title: "Хэрэглэгчид", href: "/admin/users", icon: Users },
  { title: "Төлбөрүүд", href: "/admin/payments", icon: CreditCard },
  { title: "Медиа сан", href: "/admin/media-grid", icon: ImageIcon },
  { title: "Өгөгдлийн сан", href: "/admin/database", icon: Database },
  { title: "Тохиргоо", href: "/admin/settings", icon: Settings },
  { title: "Хувийн орон зай", href: "/admin/personal", icon: Sparkles },
]

export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  const handleLogout = async () => {
    try {
      // Use the admin logout API to properly clear the token
      await fetch("/api/admin/logout", { method: "POST" })
      window.location.href = "/admin/login"
    } catch (error) {
      // Fallback: clear cookie manually and redirect
      document.cookie = "admin-token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
      window.location.href = "/admin/login"
    }
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname?.startsWith(href))

  return (
    <div className="flex h-full w-64 flex-col border-r border-line bg-void-2">
      <div className="flex items-center justify-between px-5 pb-4 pt-6">
        <Link href="/admin" onClick={onNavigate} aria-label="Админ — нүүр">
          <Wordmark sub="АДМИН" />
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Админ цэс">
        {sidebarItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors",
                active ? "bg-void-3 text-offwhite" : "text-grey hover:bg-void-3/60 hover:text-offwhite",
              )}
            >
              <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-mint" : "text-muted-foreground group-hover:text-grey")} />
              {item.title}
            </Link>
          )
        })}
      </nav>

      <div className="space-y-1 border-t border-line p-3">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-grey transition-colors hover:bg-void-3/60 hover:text-offwhite"
        >
          <ExternalLink className="h-[18px] w-[18px] text-muted-foreground" />
          Сайт руу орох
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-grey transition-colors hover:bg-void-3/60 hover:text-offwhite"
        >
          <LogOut className="h-[18px] w-[18px] text-muted-foreground" />
          Гарах
        </button>
      </div>
    </div>
  )
}
