"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/hooks/useAuth"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { User, LogOut, BookOpen, GraduationCap, Menu, X, ShoppingBag, ChevronRight } from "lucide-react"
import { Wordmark } from "@/components/logo"
import { AI_COURSE_URL } from "@/lib/site"
import { cn } from "@/lib/utils"

const NAV = [
  { href: "/", label: "Нүүр" },
  { href: "/courses", label: "Хичээлүүд" },
]

function Initial({ name, className }: { name?: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-violet font-display font-bold text-offwhite",
        className,
      )}
    >
      {name?.charAt(0).toUpperCase() || "U"}
    </span>
  )
}

/* ─── Mobile profile drawer (signed in) ─────────────────── */
function ProfileDrawer({ user, logout }: { user: any; logout: () => void }) {
  const [open, setOpen] = useState(false)
  const joinYear = user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()

  const groups = [
    {
      label: "Академи",
      items: [
        { href: "/courses", icon: GraduationCap, label: "Сургалтууд" },
        { href: "/dashboard", icon: BookOpen, label: "Миний сургалтууд" },
        { href: "/dashboard?tab=history", icon: ShoppingBag, label: "Худалдан авалтын түүх" },
      ],
    },
    {
      label: "Бүртгэл",
      items: [{ href: "/profile", icon: User, label: "Профайл" }],
    },
  ]

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button aria-label="Цэс нээх" className="h-10 w-10 overflow-hidden rounded-full">
          <Initial name={user.name} className="h-full w-full text-base" />
        </button>
      </SheetTrigger>

      <SheetContent side="left" className="flex w-[300px] flex-col border-line bg-void p-0">
        <SheetTitle className="sr-only">Цэс</SheetTitle>
        <div className="border-b border-line px-5 pb-5 pt-8">
          <div className="flex items-center gap-3">
            <Initial name={user.name} className="h-14 w-14 text-xl" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-offwhite">{user.name}</p>
              <p className="text-xs text-muted-foreground">Гишүүн · {joinYear} оноос</p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-2 px-3 text-xs font-semibold text-muted-foreground">{g.label}</p>
              <nav className="space-y-0.5">
                {g.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-offwhite transition-colors hover:bg-void-3"
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-mint" />
                      {item.label}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>

        <div className="border-t border-line px-4 pb-6 pt-4">
          <button
            onClick={() => {
              logout()
              setOpen(false)
            }}
            className="ne-btn-ghost w-full text-sm"
          >
            <LogOut className="h-4 w-4" />
            Гарах
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/* ─── Header ──────────────────────────────────────────── */
export function Header({ overlay = false }: { overlay?: boolean }) {
  const { user, logout } = useAuth()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!overlay) return
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [overlay])

  const solid = !overlay || scrolled || mobileOpen
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname?.startsWith(href))

  return (
    <header
      className={cn(
        "z-50 w-full transition-[background-color,border-color,backdrop-filter] duration-300",
        overlay ? "fixed inset-x-0 top-0" : "sticky top-0",
        solid
          ? "border-b border-line bg-void/85 backdrop-blur-md"
          : "border-b border-transparent bg-gradient-to-b from-void/80 to-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 md:h-[72px] lg:px-10">
        <Link href="/" aria-label="NeraV2 AI Studio — нүүр" onClick={() => setMobileOpen(false)}>
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Үндсэн цэс">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-[15px] font-semibold transition-colors",
                isActive(n.href) ? "bg-offwhite/10 text-offwhite" : "text-grey hover:text-offwhite",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <div className="md:hidden">
                <ProfileDrawer user={user} logout={logout} />
              </div>
              <div className="hidden items-center gap-3 md:flex">
                <Link href="/dashboard" className="text-[15px] font-semibold text-grey transition-colors hover:text-offwhite">
                  Миний хичээл
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button aria-label="Профайл цэс" className="h-10 w-10 overflow-hidden rounded-full">
                      <Initial name={user.name} className="h-full w-full" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="z-[9999] w-56" align="end" forceMount sideOffset={8}>
                    <div className="flex flex-col gap-1 p-2 leading-none">
                      <p className="font-medium">{user.name}</p>
                      <p className="w-[200px] truncate text-sm text-muted-foreground">{user.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="cursor-pointer">
                        <BookOpen className="mr-2 h-4 w-4" />
                        Миний хичээлүүд
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="cursor-pointer">
                        <User className="mr-2 h-4 w-4" />
                        Профайл
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      Гарах
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full px-4 py-2 text-[15px] font-semibold text-grey transition-colors hover:text-offwhite sm:inline-flex"
              >
                Нэвтрэх
              </Link>
              <Link href={AI_COURSE_URL} className="ne-btn-primary hidden !px-4 !py-2.5 text-sm sm:inline-flex">
                Сургалтад элсэх
              </Link>
              <button
                className="-mr-2 rounded-lg p-2 text-offwhite transition-colors hover:bg-void-3 sm:hidden"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label={mobileOpen ? "Цэс хаах" : "Цэс нээх"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </>
          )}
        </div>
      </div>

      {mobileOpen && !user && (
        <div className="animate-authIn border-t border-line bg-void px-4 pb-5 pt-3 sm:hidden">
          <nav className="flex flex-col" aria-label="Гар утасны цэс">
            {[...NAV, { href: "/login", label: "Нэвтрэх" }].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between border-b border-line py-4 font-display text-lg font-bold text-offwhite"
              >
                {n.label}
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </nav>
          <Link href={AI_COURSE_URL} onClick={() => setMobileOpen(false)} className="ne-btn-primary mt-5 w-full">
            Сургалтад элсэх
          </Link>
        </div>
      )}
    </header>
  )
}
