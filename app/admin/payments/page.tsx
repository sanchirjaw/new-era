"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  RefreshCw, Search, CheckCircle, Clock, AlertTriangle,
  DollarSign, ChevronLeft, ChevronRight, Calendar, List,
  ArrowLeft, TrendingUp, CreditCard, Banknote, Trash2,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface Payment {
  _id: string
  userId: string
  courseId: string
  amount: number
  status: "pending" | "completed" | "failed" | "refunded"
  paymentMethod: "qpay" | "byl" | "bank_transfer"
  bankTransferReference?: string
  createdAt: string
  user?: { name: string; email: string }
  course?: { title: string }
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */
const MONTHS_MN = ["1-р сар","2-р сар","3-р сар","4-р сар","5-р сар","6-р сар",
                   "7-р сар","8-р сар","9-р сар","10-р сар","11-р сар","12-р сар"]
const WEEKDAYS  = ["Да","Мя","Лх","Пү","Ба","Бя","Ня"]

function fmt(n: number) { return n.toLocaleString("mn-MN") }

function dayKey(d: string) {
  const dt = new Date(d)
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`
}

function displayDay(key: string) {
  const [y,m,d] = key.split("-")
  const dt = new Date(+y, +m-1, +d)
  return { y, m, d, weekday: WEEKDAYS[dt.getDay()] }
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-emerald-500/15 text-emerald-400",
    pending:   "bg-amber-400/15 text-amber-300",
    failed:    "bg-red-500/15 text-red-400",
    refunded:  "bg-muted text-muted-foreground",
  }
  const label: Record<string, string> = {
    completed: "Амжилттай", pending: "Хүлээгдэж буй",
    failed: "Амжилтгүй", refunded: "Буцаагдсан",
  }
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${map[status] ?? "bg-muted text-muted-foreground"}`}>{label[status] ?? status}</span>
}

function MethodBadge({ method }: { method: string }) {
  const map: Record<string, string> = {
    qpay: "bg-mint/15 text-mint",
    byl:  "bg-violet/15 text-violet",
    bank_transfer: "bg-emerald-500/15 text-emerald-300",
  }
  const label: Record<string, string> = { qpay: "QPay", byl: "Byl", bank_transfer: "Банк" }
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${map[method] ?? "bg-muted text-muted-foreground"}`}>{label[method] ?? method}</span>
}

function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle className="w-4 h-4 text-emerald-500" />
  if (status === "pending")   return <Clock       className="w-4 h-4 text-amber-400" />
  if (status === "failed")    return <AlertTriangle className="w-4 h-4 text-red-400" />
  return <DollarSign className="w-4 h-4 text-muted-foreground" />
}

/* ─── Main ───────────────────────────────────────────────────────────────── */
export default function AdminPayments() {
  const router = useRouter()
  const { toast } = useToast()

  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // View state
  const now = new Date()
  const [viewYear,  setViewYear]  = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth()) // 0-indexed
  const [mode, setMode]           = useState<"monthly" | "daily">("monthly")
  const [selectedDay, setSelectedDay] = useState<string | null>(null) // "YYYY-MM-DD"

  // Filters (only active in daily detail mode)
  const [search, setSearch]     = useState("")
  const [statusF, setStatusF]   = useState("all")
  const [methodF, setMethodF]   = useState("all")

  useEffect(() => { checkAuth() }, [])

  const checkAuth = async () => {
    try {
      const r = await fetch("/api/admin/check", { credentials: "include" })
      if (!r.ok) { router.push("/admin/login"); return }
      const d = await r.json()
      if (d.user.role !== "admin") { router.push("/admin/login"); return }
      loadPayments()
    } catch { router.push("/admin/login") }
  }

  const loadPayments = async () => {
    try {
      const r = await fetch("/api/admin/payments", { credentials: "include" })
      if (r.ok) {
        const d = await r.json()
        setPayments(d.payments || [])
      } else toast({ title: "Алдаа", description: "Төлбөр ачаалахад алдаа гарлаа", variant: "destructive" })
    } catch { toast({ title: "Алдаа", description: "Сүлжээний алдаа", variant: "destructive" }) }
    finally { setLoading(false); setRefreshing(false) }
  }

  const handleRefresh = () => { setRefreshing(true); loadPayments() }

  const deletePayment = async (paymentId: string) => {
    if (!confirm("Энэ төлбөрийг устгах уу?")) return
    const r = await fetch("/api/admin/payments/delete", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId }),
    })
    if (r.ok) { toast({ title: "Устгагдлаа", description: "Төлбөр устгагдлаа" }); loadPayments() }
    else { const e = await r.json(); toast({ title: "Алдаа", description: e.error, variant: "destructive" }) }
  }

  const confirmBank = async (paymentId: string, ref?: string) => {
    const r = await fetch("/api/payments/bank-transfer/confirm", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, transactionReference: ref }),
    })
    if (r.ok) { toast({ title: "Амжилттай", description: "Төлбөр баталгаажлаа" }); loadPayments() }
    else { const e = await r.json(); toast({ title: "Алдаа", description: e.error, variant: "destructive" }) }
  }

  /* ── Month navigation ─────────────────────────────────────────────────── */
  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
    setSelectedDay(null); setMode("monthly")
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
    setSelectedDay(null); setMode("monthly")
  }
  const goToday = () => { setViewYear(now.getFullYear()); setViewMonth(now.getMonth()); setSelectedDay(null); setMode("monthly") }

  /* ── Filtered to current month ────────────────────────────────────────── */
  const monthPayments = useMemo(() => payments.filter(p => {
    const d = new Date(p.createdAt)
    return d.getFullYear() === viewYear && d.getMonth() === viewMonth
  }), [payments, viewYear, viewMonth])

  /* ── Month stats ──────────────────────────────────────────────────────── */
  const monthStats = useMemo(() => {
    const completed = monthPayments.filter(p => p.status === "completed")
    return {
      total: monthPayments.length,
      revenue: completed.reduce((s, p) => s + p.amount, 0),
      successful: completed.length,
      pending: monthPayments.filter(p => p.status === "pending").length,
      failed: monthPayments.filter(p => p.status === "failed").length,
    }
  }, [monthPayments])

  /* ── Group by day ─────────────────────────────────────────────────────── */
  const byDay = useMemo(() => {
    const map: Record<string, Payment[]> = {}
    for (const p of monthPayments) {
      const k = dayKey(p.createdAt)
      if (!map[k]) map[k] = []
      map[k].push(p)
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]))
  }, [monthPayments])

  /* ── Daily detail payments ────────────────────────────────────────────── */
  const detailPayments = useMemo(() => {
    const base = selectedDay ? (byDay.find(([k]) => k === selectedDay)?.[1] ?? []) : monthPayments
    return base.filter(p =>
      (statusF === "all" || p.status === statusF) &&
      (methodF === "all" || p.paymentMethod === methodF) &&
      (!search || p.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
        p.course?.title?.toLowerCase().includes(search.toLowerCase()))
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [selectedDay, byDay, monthPayments, statusF, methodF, search])

  /* ── Today indicator ─────────────────────────────────────────────────── */
  const todayKey = dayKey(now.toISOString())
  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth()

  /* ── Loading ──────────────────────────────────────────────────────────── */
  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 rounded-full border-2 border-mint border-t-transparent animate-spin" />
    </div>
  )

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Төлбөрүүд</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Орлогын дэлгэрэнгүй мэдээлэл</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-grey bg-card border border-border rounded-xl px-3 py-2 shadow-sm transition-colors">
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Шинэчлэх
        </button>
      </div>

      {/* ── Month KPI bar ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Нийт гүйлгээ",   value: monthStats.total,           color: "text-foreground",    icon: CreditCard,     bg: "bg-muted/50" },
          { label: "Орлого",          value: `₮${fmt(monthStats.revenue)}`, color: "text-mint", icon: DollarSign,     bg: "bg-mint/10" },
          { label: "Амжилттай",       value: monthStats.successful,      color: "text-emerald-400", icon: CheckCircle,    bg: "bg-emerald-500/10" },
          { label: "Хүлээгдэж буй",   value: monthStats.pending,         color: "text-amber-300",   icon: Clock,          bg: "bg-amber-400/10" },
          { label: "Амжилтгүй",       value: monthStats.failed,          color: "text-red-400",     icon: AlertTriangle,  bg: "bg-red-500/10" },
        ].map(({ label, value, color, icon: Icon, bg }) => (
          <div key={label} className={`${bg} rounded-2xl border border-white/60 p-4 shadow-sm`}>
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-3.5 h-3.5 ${color}`} />
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
            <p className={`text-xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* ── Month nav + view toggle ──────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Month navigation */}
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="w-8 h-8 rounded-lg border border-border bg-card shadow-sm flex items-center justify-center hover:bg-muted/50 transition-colors">
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <div className="min-w-[160px] text-center">
            <span className="text-base font-bold text-foreground">{viewYear} оны {MONTHS_MN[viewMonth]}</span>
          </div>
          <button onClick={nextMonth} className="w-8 h-8 rounded-lg border border-border bg-card shadow-sm flex items-center justify-center hover:bg-muted/50 transition-colors">
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
          {!isCurrentMonth && (
            <button onClick={goToday} className="text-xs font-semibold text-mint bg-mint/10 hover:bg-mint/15 px-3 py-1.5 rounded-lg transition-colors">
              Өнөөдөр
            </button>
          )}
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-muted p-1 rounded-xl">
          <button
            onClick={() => { setMode("monthly"); setSelectedDay(null) }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${mode === "monthly" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-grey"}`}
          >
            <Calendar className="w-3.5 h-3.5" /> Сарын харагдац
          </button>
          <button
            onClick={() => setMode("daily")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${mode === "daily" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-grey"}`}
          >
            <List className="w-3.5 h-3.5" /> Жагсаалт
          </button>
        </div>
      </div>

      {/* ── MONTHLY VIEW ─────────────────────────────────────────────────── */}
      {mode === "monthly" && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-x-auto">
          {byDay.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-grey">
              <Calendar className="w-12 h-12 mb-3" />
              <p className="text-sm font-medium">Энэ сард гүйлгээ байхгүй</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-void-3">
                  <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3">Огноо</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Гүйлгээ</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Орлого</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Амжилттай</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Хүлээгдэж буй</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Амжилтгүй</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {byDay.map(([key, ps]) => {
                  const { y, m, d, weekday } = displayDay(key)
                  const rev = ps.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0)
                  const ok  = ps.filter(p => p.status === "completed").length
                  const pend= ps.filter(p => p.status === "pending").length
                  const fail= ps.filter(p => p.status === "failed").length
                  const isToday = key === todayKey
                  return (
                    <tr key={key}
                      onClick={() => { setSelectedDay(key); setMode("daily") }}
                      className="border-b border-border last:border-0 hover:bg-mint/5 cursor-pointer transition-colors group"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 font-bold ${isToday ? "bg-mint text-void" : "bg-muted text-grey"}`}>
                            <span className="text-sm leading-none">{d}</span>
                            <span className={`text-[9px] leading-none mt-0.5 ${isToday ? "text-grey" : "text-muted-foreground"}`}>{weekday}</span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{y}/{m}/{d}</p>
                            {isToday && <span className="text-[10px] text-mint font-semibold">Өнөөдөр</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm font-bold text-foreground">{ps.length}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm font-bold text-mint">₮{fmt(rev)}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {ok > 0 ? <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{ok}</span> : <span className="text-grey">—</span>}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {pend > 0 ? <span className="text-xs font-semibold text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-full">{pend}</span> : <span className="text-grey">—</span>}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {fail > 0 ? <span className="text-xs font-semibold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">{fail}</span> : <span className="text-grey">—</span>}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <ChevronRight className="w-4 h-4 text-grey group-hover:text-mint ml-auto transition-colors" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-void-3 border-t-2 border-border">
                  <td className="px-5 py-3 text-xs font-bold text-muted-foreground">Нийт дүн</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-grey">{monthStats.total}</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-mint">₮{fmt(monthStats.revenue)}</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-emerald-400">{monthStats.successful}</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-amber-300">{monthStats.pending}</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-red-400">{monthStats.failed}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}

      {/* ── DAILY / LIST VIEW ────────────────────────────────────────────── */}
      {mode === "daily" && (
        <div className="space-y-4">
          {/* Back + day info */}
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => { setMode("monthly"); setSelectedDay(null) }}
              className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Сарын харагдац руу буцах
            </button>
            {selectedDay && (() => {
              const { y, m, d, weekday } = displayDay(selectedDay)
              const dayPs = byDay.find(([k]) => k === selectedDay)?.[1] ?? []
              const dayRev = dayPs.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0)
              return (
                <div className="flex items-center gap-3 bg-mint/10 border border-mint/20 rounded-xl px-4 py-2 ml-2">
                  <div className="w-8 h-8 bg-mint rounded-lg flex flex-col items-center justify-center text-void shrink-0">
                    <span className="text-xs font-bold leading-none">{d}</span>
                    <span className="text-[9px] leading-none mt-0.5 text-grey">{weekday}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-mint">{y} оны {MONTHS_MN[+m-1]} {d}</p>
                    <p className="text-xs text-mint">{dayPs.length} гүйлгээ · ₮{fmt(dayRev)} орлого</p>
                  </div>
                  <button onClick={() => setSelectedDay(null)} className="ml-2 text-xs text-mint hover:text-mint font-medium">
                    Бүгдийг харах
                  </button>
                </div>
              )
            })()}
            {!selectedDay && (
              <span className="text-xs text-muted-foreground ml-2">
                {viewYear} оны {MONTHS_MN[viewMonth]} — нийт {monthPayments.length} гүйлгээ
              </span>
            )}
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap bg-card border border-border rounded-2xl shadow-sm p-4">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-grey w-4 h-4" />
              <Input placeholder="Хэрэглэгч, курс хайх..." value={search}
                onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm border-border" />
            </div>
            <Select value={statusF} onValueChange={setStatusF}>
              <SelectTrigger className="w-36 h-9 text-sm border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Бүх статус</SelectItem>
                <SelectItem value="completed">Амжилттай</SelectItem>
                <SelectItem value="pending">Хүлээгдэж буй</SelectItem>
                <SelectItem value="failed">Амжилтгүй</SelectItem>
                <SelectItem value="refunded">Буцаагдсан</SelectItem>
              </SelectContent>
            </Select>
            <Select value={methodF} onValueChange={setMethodF}>
              <SelectTrigger className="w-36 h-9 text-sm border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Бүх арга</SelectItem>
                <SelectItem value="qpay">QPay</SelectItem>
                <SelectItem value="byl">Byl</SelectItem>
                <SelectItem value="bank_transfer">Банк</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground ml-auto">{detailPayments.length} үр дүн</span>
          </div>

          {/* Payment list */}
          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            {detailPayments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-grey">
                <List className="w-10 h-10 mb-2" />
                <p className="text-sm">Гүйлгээ байхгүй байна</p>
              </div>
            ) : (
              <div>
                {/* Group by day if showing all month */}
                {!selectedDay ? (
                  (() => {
                    const grouped: Record<string, Payment[]> = {}
                    for (const p of detailPayments) {
                      const k = dayKey(p.createdAt)
                      if (!grouped[k]) grouped[k] = []
                      grouped[k].push(p)
                    }
                    return Object.entries(grouped)
                      .sort(([a], [b]) => b.localeCompare(a))
                      .map(([key, ps]) => {
                        const { y, m, d, weekday } = displayDay(key)
                        const rev = ps.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0)
                        return (
                          <div key={key}>
                            <div className="flex items-center gap-3 px-5 py-2.5 bg-void-3 border-b border-border sticky top-0">
                              <div className={`w-7 h-7 rounded-lg flex flex-col items-center justify-center text-void text-[10px] font-bold shrink-0 ${key === todayKey ? "bg-mint" : "bg-gray-400"}`}>
                                {d}
                              </div>
                              <p className="text-xs font-bold text-muted-foreground">{y}/{m}/{d} {weekday} гараг</p>
                              <span className="text-xs text-muted-foreground">{ps.length} гүйлгээ</span>
                              <span className="text-xs font-semibold text-mint ml-auto">₮{fmt(rev)}</span>
                            </div>
                            {ps.map(p => <PaymentRow key={p._id} payment={p} onConfirmBank={confirmBank} onDelete={deletePayment} />)}
                          </div>
                        )
                      })
                  })()
                ) : (
                  detailPayments.map(p => <PaymentRow key={p._id} payment={p} onConfirmBank={confirmBank} onDelete={deletePayment} />)
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Payment row ────────────────────────────────────────────────────────── */
function PaymentRow({ payment, onConfirmBank, onDelete }: {
  payment: Payment
  onConfirmBank: (id: string, ref?: string) => void
  onDelete: (id: string) => void
}) {
  const time = new Date(payment.createdAt).toLocaleTimeString("mn-MN", { hour: "2-digit", minute: "2-digit" })
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 border-b border-border last:border-0 hover:bg-void-3 transition-colors">
      <div className="shrink-0"><StatusIcon status={payment.status} /></div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-foreground">{payment.user?.name || "—"}</p>
          <span className="text-grey text-xs">·</span>
          <p className="text-xs text-muted-foreground truncate max-w-[200px]">{payment.course?.title || "—"}</p>
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <p className="text-[11px] text-muted-foreground">{payment.user?.email}</p>
          {payment.bankTransferReference && (
            <span className="text-[11px] text-muted-foreground">· Ref: {payment.bankTransferReference}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="text-right">
          <p className="text-sm font-bold text-foreground">₮{payment.amount.toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{time}</p>
        </div>
        <div className="flex flex-col gap-1 items-end">
          <StatusBadge status={payment.status} />
          <MethodBadge method={payment.paymentMethod} />
        </div>
        {payment.status === "pending" && (
          <div className="flex items-center gap-1.5">
            {payment.paymentMethod === "bank_transfer" && (
              <button
                onClick={() => onConfirmBank(payment._id, payment.bankTransferReference)}
                className="text-xs font-semibold text-white bg-emerald-500 hover:bg-emerald-600 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Баталгаажуулах
              </button>
            )}
            <button
              onClick={() => onDelete(payment._id)}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Устгах"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
