"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Users, BookOpen, DollarSign, UserPlus, Database, BarChart3,
  Star, Settings, ArrowUpRight, Activity, CreditCard, Image,
  ChevronLeft, ChevronRight, Clock, CheckCircle, XCircle, AlertCircle,
  Zap, TrendingUp, TrendingDown, GraduationCap, FileVideo,
  Layers, ShoppingCart, Plus, Trash2, Receipt, X, Sparkles,
} from "lucide-react"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts"

/* ─── Types ──────────────────────────────────────────────── */
interface Stats {
  totalUsers: number; totalCourses: number; activeCourses: number
  totalRevenue: number; subCourses: number; lessons: number
  pendingPayments: number; totalEnrollments: number
  thisMonthRevenue: number; thisMonthEnrollments: number
  newUsersThisMonth: number; revenueTrend: number
  enrollmentTrend: number; userTrend: number
  revenueByMonth: { month: string; revenue: number; enrollments: number }[]
  byMethod: Record<string, number>
  topCourses: { _id: string; title: string; enrolledCount: number; price: number; thumbnailUrl?: string }[]
}
interface Expense { _id: string; description: string; amount: number; category: string; date: string }
interface DailyData { day: string; revenue: number; expenses: number; profit: number }
interface ActivityItem {
  id: string; type: string; title: string; description: string
  timestamp: Date; status: string; icon: string
}

/* ─── Constants ──────────────────────────────────────────── */
const MONTHS_MN = ["1-р сар","2-р сар","3-р сар","4-р сар","5-р сар","6-р сар","7-р сар","8-р сар","9-р сар","10-р сар","11-р сар","12-р сар"]
const EXP_CATS = ["Маркетинг","Тоног төхөөрөмж","Цалин","Сервер","Бусад"]

const navLinks = [
  { title: "Хэрэглэгчид",  icon: Users,      color: "from-blue-500 to-indigo-600",    href: "/admin/users",      emoji: "👤" },
  { title: "Курсууд",       icon: BookOpen,   color: "from-emerald-500 to-teal-600",   href: "/admin/courses",    emoji: "📚" },
  { title: "Төлбөрүүд",     icon: CreditCard, color: "from-amber-500 to-orange-600",   href: "/admin/payments",   emoji: "💳" },
  { title: "Media Grid",    icon: Image,      color: "from-violet-500 to-purple-600",  href: "/admin/media-grid", emoji: "🖼️" },
  { title: "Database",      icon: Database,   color: "from-rose-500 to-pink-600",      href: "/admin/database",   emoji: "🗄️" },
  { title: "Статистик",     icon: BarChart3,  color: "from-cyan-500 to-sky-600",       href: "/admin/stats",      emoji: "📊" },
  { title: "Онцлог",        icon: Star,       color: "from-pink-500 to-rose-600",      href: "/admin/features",   emoji: "⭐" },
  { title: "Тохиргоо",      icon: Settings,   color: "from-slate-500 to-slate-700",    href: "/admin/settings",   emoji: "⚙️" },
]

/* ─── Helpers ────────────────────────────────────────────── */
function timeAgo(date: Date) {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 60000)
  if (d < 1) return "Одоо"
  if (d < 60) return `${d}м өмнө`
  if (d < 1440) return `${Math.floor(d / 60)}ц өмнө`
  return `${Math.floor(d / 1440)}х өмнө`
}
function fmt(n: number) { return n.toLocaleString("mn-MN") }
function todayISO() { return new Date().toISOString().slice(0, 10) }

/* ─── Trend badge ────────────────────────────────────────── */
function Trend({ value }: { value: number }) {
  if (value === 0) return <span className="text-xs text-slate-300">—</span>
  const up = value > 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${up ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-500"}`}>
      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {Math.abs(value)}%
    </span>
  )
}

/* ─── KPI Card ───────────────────────────────────────────── */
function KpiCard({ label, value, sub, icon: Icon, gradient, trend, onClick }: {
  label: string; value: string; sub?: string; icon: any
  gradient: string; trend?: number; onClick?: () => void
}) {
  return (
    <div onClick={onClick}
      className={`bg-white rounded-3xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all ${onClick ? "cursor-pointer" : ""}`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend !== undefined && <Trend value={trend} />}
      </div>
      <p className="text-2xl font-black text-slate-800 tracking-tight">{value}</p>
      <p className="text-sm font-semibold text-slate-400 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-slate-300 mt-1">{sub}</p>}
    </div>
  )
}

/* ─── Activity row ───────────────────────────────────────── */
function ActivityRow({ item }: { item: ActivityItem }) {
  const icon =
    item.status === "success" || item.status === "completed"
      ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
      : item.status === "pending" ? <Clock className="w-3.5 h-3.5 text-amber-400" />
      : item.status === "failed"  ? <XCircle className="w-3.5 h-3.5 text-rose-400" />
      : <AlertCircle className="w-3.5 h-3.5 text-blue-400" />
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
      <div className="w-8 h-8 bg-slate-100 rounded-2xl flex items-center justify-center text-sm shrink-0">{item.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-700 truncate">{item.title}</p>
        <p className="text-xs text-slate-400 truncate">{item.description}</p>
      </div>
      <div className="shrink-0 text-right">
        <div className="flex justify-end mb-0.5">{icon}</div>
        <p className="text-[10px] text-slate-400">{timeAgo(item.timestamp)}</p>
      </div>
    </div>
  )
}

/* ─── Add Expense Modal ──────────────────────────────────── */
function AddExpenseModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ description: "", amount: "", category: "Бусад", date: todayISO() })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState("")

  const handleSave = async () => {
    if (!form.description || !form.amount || !form.date) { setErr("Бүх талбарыг бөглөнө үү"); return }
    setSaving(true); setErr("")
    try {
      const res = await fetch("/api/admin/expenses", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      })
      if (!res.ok) { const d = await res.json(); setErr(d.error || "Алдаа гарлаа"); return }
      setForm({ description: "", amount: "", category: "Бусад", date: todayISO() })
      onSaved(); onClose()
    } catch { setErr("Алдаа гарлаа") }
    finally { setSaving(false) }
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-50">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-orange-500" /> Зарлага нэмэх
          </h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Тайлбар</label>
            <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
              placeholder="Серверийн төлбөр..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Дүн (₮)</label>
              <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
                placeholder="50000" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Огноо</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Ангилал</label>
            <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 bg-white">
              {EXP_CATS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {err && <p className="text-xs text-rose-500 font-semibold">{err}</p>}
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 bg-slate-100 text-slate-600 rounded-2xl py-3 text-sm font-bold hover:bg-slate-200 transition-colors">
            Болих
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl py-3 text-sm font-bold transition-colors disabled:opacity-60">
            {saving ? "Хадгалж байна..." : "Хадгалах"}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Skeleton ───────────────────────────────────────────── */
function Sk({ className }: { className?: string }) {
  return <div className={`bg-slate-100 rounded-2xl animate-pulse ${className}`} />
}

/* ─── Main ───────────────────────────────────────────────── */
export default function AdminDashboard() {
  const router = useRouter()
  const now = new Date()

  const [stats, setStats]             = useState<Stats | null>(null)
  const [activities, setActivities]   = useState<ActivityItem[]>([])
  const [loading, setLoading]         = useState(true)
  const [authLoading, setAuthLoading] = useState(true)
  const [actTab, setActTab]           = useState<"user" | "payment">("user")

  const [chartMode, setChartMode]     = useState<"monthly" | "daily">("monthly")
  const [chartYear, setChartYear]     = useState(now.getFullYear())
  const [chartMonth, setChartMonth]   = useState(now.getMonth() + 1)
  const [dailyData, setDailyData]     = useState<DailyData[]>([])
  const [dailyLoading, setDailyLoading] = useState(false)

  const [expenses, setExpenses]       = useState<Expense[]>([])
  const [expLoading, setExpLoading]   = useState(false)
  const [showAddExp, setShowAddExp]   = useState(false)
  const [deletingId, setDeletingId]   = useState<string | null>(null)
  const [monthRevenue, setMonthRevenue] = useState(0)
  const [monthExpenses, setMonthExpenses] = useState(0)

  useEffect(() => { checkAuth() }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/admin/check", { credentials: "include" })
      if (!res.ok) { router.push("/admin/login"); return }
      const data = await res.json()
      if (data.user.role !== "admin") { router.push("/admin/login"); return }
      setAuthLoading(false)
      await Promise.all([
        fetch("/api/admin/stats", { credentials: "include" }).then(r => r.json()).then(d => setStats(d)).catch(() => {}),
        fetch("/api/admin/recent-activities", { credentials: "include" }).then(r => r.json()).then(d => setActivities(d.activities || [])).catch(() => {}),
      ])
      setLoading(false)
    } catch { router.push("/admin/login") }
  }

  const fetchDailyAndExpenses = useCallback(async (year: number, month: number) => {
    setDailyLoading(true); setExpLoading(true)
    try {
      const [dailyRes, expRes] = await Promise.all([
        fetch(`/api/admin/revenue-daily?year=${year}&month=${month}`, { credentials: "include" }),
        fetch(`/api/admin/expenses?year=${year}&month=${month}`, { credentials: "include" }),
      ])
      if (dailyRes.ok) {
        const d = await dailyRes.json()
        setDailyData(d.days || [])
        setMonthRevenue((d.days || []).reduce((s: number, r: DailyData) => s + r.revenue, 0))
        setMonthExpenses((d.days || []).reduce((s: number, r: DailyData) => s + r.expenses, 0))
      }
      if (expRes.ok) { const e = await expRes.json(); setExpenses(e.expenses || []) }
    } finally { setDailyLoading(false); setExpLoading(false) }
  }, [])

  useEffect(() => { if (!authLoading) fetchDailyAndExpenses(chartYear, chartMonth) }, [authLoading])
  useEffect(() => { if (!authLoading && chartMode === "daily") fetchDailyAndExpenses(chartYear, chartMonth) }, [chartMode, chartYear, chartMonth])

  const prevMonth = () => {
    if (chartMonth === 1) { setChartMonth(12); setChartYear(y => y - 1) }
    else setChartMonth(m => m - 1)
  }
  const nextMonth = () => {
    const ok = chartYear < now.getFullYear() || (chartYear === now.getFullYear() && chartMonth < now.getMonth() + 1)
    if (!ok) return
    if (chartMonth === 12) { setChartMonth(1); setChartYear(y => y + 1) }
    else setChartMonth(m => m + 1)
  }
  const handleDeleteExpense = async (id: string) => {
    setDeletingId(id)
    await fetch(`/api/admin/expenses/${id}`, { method: "DELETE", credentials: "include" })
    setExpenses(p => p.filter(e => e._id !== id))
    fetchDailyAndExpenses(chartYear, chartMonth)
    setDeletingId(null)
  }

  const greeting = now.getHours() < 12 ? "Өглөөний мэнд 🌤" : now.getHours() < 18 ? "Өдрийн мэнд ☀️" : "Оройн мэнд 🌙"
  const canGoNext = chartYear < now.getFullYear() || (chartYear === now.getFullYear() && chartMonth < now.getMonth() + 1)
  const displayRevenue  = chartMode === "daily" ? monthRevenue : (stats?.thisMonthRevenue ?? 0)
  const displayExpenses = monthExpenses
  const displayProfit   = displayRevenue - displayExpenses
  const nav = (href: string) => router.push(href)

  const MonthlyTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xl px-4 py-3 text-sm">
        <p className="font-bold text-slate-700 mb-2">{label}</p>
        <p className="text-blue-600 font-semibold">₮{fmt(payload[0]?.value ?? 0)}</p>
        <p className="text-violet-500">{payload[1]?.value ?? 0} элсэгч</p>
      </div>
    )
  }
  const DailyTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    const get = (k: string) => payload.find((p: any) => p.dataKey === k)?.value ?? 0
    return (
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xl px-4 py-3 text-sm">
        <p className="font-bold text-slate-700 mb-2">{label}-р өдөр</p>
        <p className="text-blue-600 font-semibold">↑ ₮{fmt(get("revenue"))}</p>
        <p className="text-orange-500">↓ ₮{fmt(get("expenses"))}</p>
        <p className="text-emerald-600 font-bold">≈ ₮{fmt(get("profit"))}</p>
      </div>
    )
  }

  if (authLoading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
    </div>
  )

  return (
    <>
      <AddExpenseModal open={showAddExp} onClose={() => setShowAddExp(false)} onSaved={() => fetchDailyAndExpenses(chartYear, chartMonth)} />

      <div className="-m-4 md:-m-8">

        {/* ── Hero Header ──────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-[#1a1f36] via-[#23294a] to-[#1e2d4a] px-6 md:px-10 pt-8 pb-24">
          <div className="flex items-start justify-between mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span className="text-indigo-300 text-xs font-semibold tracking-widest uppercase">Admin Panel</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">{greeting}</h1>
              <p className="text-slate-400 text-sm mt-1">
                {now.toLocaleDateString("mn-MN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              {stats?.pendingPayments ? (
                <button onClick={() => nav("/admin/payments")}
                  className="flex items-center gap-2 bg-amber-500/20 border border-amber-400/30 hover:bg-amber-500/30 text-amber-300 rounded-2xl px-3 py-2 text-xs font-bold transition-all">
                  <ShoppingCart className="w-3.5 h-3.5" />
                  {stats.pendingPayments} хүлээгдэж буй
                </button>
              ) : null}
              <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 rounded-2xl px-3 py-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold">Live</span>
              </div>
            </div>
          </div>

          {/* Hero KPI mini row inside header */}
          {!loading && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8">
              {[
                { label: "Нийт орлого",  value: `₮${fmt(stats.totalRevenue)}`,    color: "text-emerald-400", bg: "bg-emerald-500/10" },
                { label: "Хэрэглэгч",    value: fmt(stats.totalUsers),             color: "text-blue-400",    bg: "bg-blue-500/10" },
                { label: "Элсэлт",        value: fmt(stats.totalEnrollments),       color: "text-violet-400",  bg: "bg-violet-500/10" },
                { label: "Хүлээгдэж буй", value: String(stats.pendingPayments),    color: "text-amber-400",   bg: "bg-amber-500/10" },
              ].map(item => (
                <div key={item.label} className={`${item.bg} border border-white/5 rounded-2xl px-4 py-3 backdrop-blur`}>
                  <p className={`text-lg font-black ${item.color}`}>{item.value}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Main content ─────────────────────────────────────── */}
        <div className="px-4 md:px-8 -mt-14 pb-14 space-y-5">

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {loading ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-3xl p-5 h-[140px] border border-slate-100">
                <Sk className="w-11 h-11 mb-4" /><Sk className="h-6 w-20 mb-2" /><Sk className="h-3 w-28" />
              </div>
            )) : stats ? (
              <>
                <KpiCard label="Нийт орлого"  value={`₮${fmt(stats.totalRevenue)}`}
                  sub={`Энэ сар: ₮${fmt(stats.thisMonthRevenue)}`}
                  icon={DollarSign} gradient="from-blue-500 to-indigo-600" trend={stats.revenueTrend}
                  onClick={() => nav("/admin/payments")} />
                <KpiCard label="Нийт хэрэглэгч" value={fmt(stats.totalUsers)}
                  sub={`Энэ сар +${stats.newUsersThisMonth}`}
                  icon={Users} gradient="from-violet-500 to-purple-600" trend={stats.userTrend}
                  onClick={() => nav("/admin/users")} />
                <KpiCard label="Нийт элсэлт"  value={fmt(stats.totalEnrollments)}
                  sub={`Энэ сар: ${stats.thisMonthEnrollments}`}
                  icon={UserPlus} gradient="from-emerald-500 to-teal-600" trend={stats.enrollmentTrend} />
                <KpiCard label="Нийт курс"    value={fmt(stats.totalCourses)}
                  sub={`${stats.activeCourses} идэвхтэй`}
                  icon={BookOpen} gradient="from-amber-500 to-orange-600"
                  onClick={() => nav("/admin/courses")} />
              </>
            ) : null}
          </div>

          {/* Finance summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-indigo-500 to-violet-600 rounded-3xl p-5 text-white shadow-lg shadow-indigo-200 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
              <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wide mb-1">{MONTHS_MN[chartMonth - 1]} орлого</p>
              <p className="text-3xl font-black">₮{fmt(displayRevenue)}</p>
              {stats && <p className="text-indigo-200 text-xs mt-1">Нийт: ₮{fmt(stats.totalRevenue)}</p>}
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-rose-500 rounded-3xl p-5 text-white shadow-lg shadow-orange-200 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
              <div className="flex items-center justify-between mb-1">
                <p className="text-orange-100 text-xs font-semibold uppercase tracking-wide">{MONTHS_MN[chartMonth - 1]} зарлага</p>
                <button onClick={() => setShowAddExp(true)}
                  className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center transition-colors">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-3xl font-black">₮{fmt(displayExpenses)}</p>
              <p className="text-orange-100 text-xs mt-1">{expenses.length} бичилт</p>
            </div>
            <div className={`rounded-3xl p-5 text-white shadow-lg relative overflow-hidden ${displayProfit >= 0 ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-200" : "bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-200"}`}>
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
              <p className="text-white/70 text-xs font-semibold uppercase tracking-wide mb-1">{MONTHS_MN[chartMonth - 1]} ашиг</p>
              <p className="text-3xl font-black">₮{fmt(Math.abs(displayProfit))}</p>
              <p className="text-white/70 text-xs mt-1">{displayProfit >= 0 ? "Ашигтай 📈" : "Алдагдалтай 📉"}</p>
            </div>
          </div>

          {/* Chart + Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Chart */}
            <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="font-bold text-slate-700">
                    {chartMode === "monthly" ? "Орлого & элсэлт — Сүүлийн 6 сар" : `${chartYear}/${String(chartMonth).padStart(2, "0")} — Өдрийн задаргаа`}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{chartMode === "monthly" ? "Сарын нийт дүн" : "Орлого · Зарлага · Ашиг"}</p>
                </div>
                <div className="flex items-center gap-2">
                  {chartMode === "daily" && (
                    <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-0.5">
                      <button onClick={prevMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white transition-colors">
                        <ChevronLeft className="w-4 h-4 text-slate-600" />
                      </button>
                      <span className="text-xs font-bold text-slate-700 px-2 min-w-[64px] text-center">
                        {chartYear}/{String(chartMonth).padStart(2, "0")}
                      </span>
                      <button onClick={nextMonth} disabled={!canGoNext}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white transition-colors disabled:opacity-30">
                        <ChevronRight className="w-4 h-4 text-slate-600" />
                      </button>
                    </div>
                  )}
                  <div className="flex bg-slate-100 rounded-xl p-1 text-xs font-bold">
                    <button onClick={() => setChartMode("monthly")}
                      className={`px-3 py-1.5 rounded-lg transition-all ${chartMode === "monthly" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400"}`}>
                      Сарын
                    </button>
                    <button onClick={() => { setChartMode("daily"); fetchDailyAndExpenses(chartYear, chartMonth) }}
                      className={`px-3 py-1.5 rounded-lg transition-all ${chartMode === "daily" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400"}`}>
                      Өдрийн
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />Орлого</span>
                {chartMode === "daily" ? (
                  <>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" />Зарлага</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />Ашиг</span>
                  </>
                ) : (
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block" />Элсэлт</span>
                )}
              </div>

              {loading || (chartMode === "daily" && dailyLoading) ? (
                <Sk className="h-48 w-full" />
              ) : chartMode === "monthly" ? (
                stats?.revenueByMonth?.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={stats.revenueByMonth} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gEnr" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.15} /><stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="rev" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false}
                        tickFormatter={v => v >= 1000 ? `₮${(v/1000).toFixed(0)}к` : `₮${v}`} />
                      <YAxis yAxisId="enr" orientation="right" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<MonthlyTooltip />} />
                      <Area yAxisId="rev" type="monotone" dataKey="revenue"     stroke="#3b82f6" strokeWidth={2.5} fill="url(#gRev)" dot={{ r: 4, fill: "#3b82f6", strokeWidth: 0 }} />
                      <Area yAxisId="enr" type="monotone" dataKey="enrollments" stroke="#a78bfa" strokeWidth={2.5} fill="url(#gEnr)" dot={{ r: 4, fill: "#a78bfa", strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="h-48 flex items-center justify-center text-slate-300 text-sm">Өгөгдөл байхгүй</div>
              ) : (
                dailyData.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={dailyData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="dR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient>
                        <linearGradient id="dE" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.15} /><stop offset="95%" stopColor="#f97316" stopOpacity={0} /></linearGradient>
                        <linearGradient id="dP" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.15} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={Math.floor(dailyData.length / 8)} />
                      <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}к` : String(v)} />
                      <Tooltip content={<DailyTooltip />} />
                      <Area type="monotone" dataKey="revenue"  stroke="#3b82f6" strokeWidth={2.5} fill="url(#dR)" dot={false} />
                      <Area type="monotone" dataKey="expenses" stroke="#f97316" strokeWidth={2.5} fill="url(#dE)" dot={false} />
                      <Area type="monotone" dataKey="profit"   stroke="#10b981" strokeWidth={2.5} fill="url(#dP)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="h-48 flex items-center justify-center text-slate-300 text-sm">Өгөгдөл байхгүй</div>
              )}
            </div>

            {/* Activity panel */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-700 flex items-center gap-1.5 text-sm">
                  <Activity className="w-4 h-4 text-indigo-500" /> Үйл ажиллагаа
                </h3>
                <button onClick={() => nav("/admin/payments")} className="text-xs text-indigo-500 hover:underline flex items-center gap-0.5 font-semibold">
                  Бүгд <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-4">
                {(["user", "payment"] as const).map(t => (
                  <button key={t} onClick={() => setActTab(t)}
                    className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all ${actTab === t ? "bg-white text-slate-800 shadow-sm" : "text-slate-400"}`}>
                    {t === "user" ? "👤 Хэрэглэгч" : "💳 Төлбөр"}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto" style={{ maxHeight: 240 }}>
                {activities.filter(a => a.type === actTab).length === 0
                  ? <div className="flex flex-col items-center justify-center h-24 text-slate-200"><Activity className="w-6 h-6 mb-1" /><p className="text-xs">Байхгүй байна</p></div>
                  : activities.filter(a => a.type === actTab).map((item, i) => <ActivityRow key={item.id || i} item={item} />)
                }
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-2 gap-2">
                <button onClick={() => nav("/admin/users")}
                  className="text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl py-2.5 flex items-center justify-center gap-1.5 transition-colors">
                  <Users className="w-3.5 h-3.5" /> Хэрэглэгчид
                </button>
                <button onClick={() => nav("/admin/payments")}
                  className="text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-xl py-2.5 flex items-center justify-center gap-1.5 transition-colors">
                  <CreditCard className="w-3.5 h-3.5" /> Төлбөрүүд
                </button>
              </div>
            </div>
          </div>

          {/* Expenses */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-slate-700 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-orange-500" />
                {MONTHS_MN[chartMonth - 1]} зарлагууд
                {expenses.length > 0 && (
                  <span className="bg-orange-100 text-orange-600 text-xs font-bold px-2 py-0.5 rounded-full">{expenses.length}</span>
                )}
              </h3>
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-400">Нийт: <span className="font-black text-orange-500">₮{fmt(displayExpenses)}</span></span>
                <button onClick={() => setShowAddExp(true)}
                  className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors">
                  <Plus className="w-3.5 h-3.5" /> Нэмэх
                </button>
              </div>
            </div>
            {expLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Sk key={i} className="h-12 w-full" />)}</div>
            ) : expenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                <Receipt className="w-8 h-8 mb-2" />
                <p className="text-sm">Энэ сард зарлага байхгүй байна</p>
                <button onClick={() => setShowAddExp(true)} className="mt-3 text-xs text-orange-500 hover:underline font-bold">+ Нэмэх</button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-400 border-b border-slate-50">
                      <th className="text-left pb-3 font-semibold">Огноо</th>
                      <th className="text-left pb-3 font-semibold">Тайлбар</th>
                      <th className="text-left pb-3 font-semibold">Ангилал</th>
                      <th className="text-right pb-3 font-semibold">Дүн</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {expenses.map(exp => (
                      <tr key={exp._id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 text-slate-400 text-xs whitespace-nowrap">
                          {new Date(exp.date).toLocaleDateString("mn-MN", { month: "2-digit", day: "2-digit" })}
                        </td>
                        <td className="py-3 text-slate-700 font-semibold max-w-[200px] truncate pr-2">{exp.description}</td>
                        <td className="py-3">
                          <span className="bg-orange-50 text-orange-500 text-xs font-bold px-2.5 py-1 rounded-xl">{exp.category}</span>
                        </td>
                        <td className="py-3 text-right font-black text-slate-800 whitespace-nowrap">₮{fmt(exp.amount)}</td>
                        <td className="py-3 text-right">
                          <button onClick={() => handleDeleteExpense(exp._id)} disabled={deletingId === exp._id}
                            className="opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-xl hover:bg-rose-50 text-rose-400 transition-all disabled:opacity-40 ml-auto">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Bottom: Top courses + Quick nav */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Top courses */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                  <Star className="w-4 h-4 text-amber-400" /> Шилдэг курсууд
                </h3>
                <button onClick={() => nav("/admin/courses")} className="text-xs text-indigo-500 hover:underline flex items-center gap-0.5 font-semibold">
                  Бүгд <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              {loading ? (
                <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Sk key={i} className="h-12 w-full" />)}</div>
              ) : stats?.topCourses?.length ? (
                <div className="space-y-1.5">
                  {stats.topCourses.map((course, i) => (
                    <div key={course._id} onClick={() => nav("/admin/courses")}
                      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-colors cursor-pointer">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 ${
                        i === 0 ? "bg-amber-400" : i === 1 ? "bg-slate-300" : i === 2 ? "bg-orange-300" : "bg-slate-100 text-slate-400"
                      }`}>{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-700 truncate">{course.title}</p>
                        <p className="text-xs text-slate-400">{course.enrolledCount} сурагч · ₮{fmt(course.price)}</p>
                      </div>
                      <span className="text-xs font-black text-slate-400">{course.enrolledCount}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-32 flex items-center justify-center text-slate-200 text-sm">Курс байхгүй</div>
              )}
            </div>

            {/* Quick nav */}
            <div className="lg:col-span-2">
              <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm mb-4">
                <Zap className="w-4 h-4 text-amber-400" /> Хурдан хандалт
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {navLinks.map(link => {
                  const Icon = link.icon
                  return (
                    <button key={link.href} onClick={() => nav(link.href)}
                      className="group flex flex-col items-center gap-2.5 bg-white border border-slate-100 rounded-3xl p-4 shadow-sm hover:shadow-md hover:border-slate-200 transition-all text-center">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${link.color} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">{link.title}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Mini stats */}
          {!loading && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Дэд хичээл",    value: fmt(stats.subCourses),      icon: Layers,        g: "from-cyan-400 to-cyan-500" },
                { label: "Хичээл",         value: fmt(stats.lessons),          icon: FileVideo,     g: "from-indigo-400 to-indigo-500" },
                { label: "Хүлээгдэж буй",  value: String(stats.pendingPayments), icon: ShoppingCart, g: "from-amber-400 to-amber-500" },
                { label: "Нийт элсэгч",    value: fmt(stats.totalEnrollments), icon: GraduationCap, g: "from-pink-400 to-pink-500" },
              ].map(item => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 px-4 py-3.5 shadow-sm">
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.g} flex items-center justify-center shrink-0`}>
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-base font-black text-slate-800">{item.value}</p>
                      <p className="text-xs text-slate-400">{item.label}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
