"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
  TrendingUp, TrendingDown, Plus, X, ChevronRight,
  CheckCircle2, Circle, Loader2, Kanban, AlertCircle,
  Clock, ArrowUpRight, ArrowDownRight, Sparkles, Filter
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────
interface FinanceItem {
  _id: string
  type: "income" | "expense"
  amount: number
  description: string
  category: string
  date: string
}
interface Task {
  _id: string
  title: string
  description: string
  status: "todo" | "doing" | "done"
  priority: "low" | "normal" | "high"
  dueDate: string | null
}

// ─── Constants ───────────────────────────────────────────
const fmt = (n: number) => "₮" + n.toLocaleString()

const CAT_EMOJI: Record<string, string> = {
  "Цалин": "💼", "Борлуулалт": "🛒", "Хөрөнгө оруулалт": "📈",
  "Зардал": "🧾", "Хоол": "🍱", "Тээвэр": "🚗",
  "Утас/интернэт": "📱", "Бусад": "📦"
}
const FIN_CATEGORIES = Object.keys(CAT_EMOJI)

const PRIORITY_MAP = {
  high:   { label: "Яаралтай", bg: "bg-rose-500/10 text-rose-500",    ring: "ring-rose-200" },
  normal: { label: "Дунд",     bg: "bg-amber-500/10 text-amber-500",  ring: "ring-amber-200" },
  low:    { label: "Бага",     bg: "bg-slate-200/80 text-slate-400",  ring: "ring-slate-100" },
}
const COLUMNS: { key: Task["status"]; label: string; color: string; bg: string }[] = [
  { key: "todo",  label: "Хийх",       color: "text-slate-500",   bg: "bg-slate-100" },
  { key: "doing", label: "Хийж байна", color: "text-indigo-500",  bg: "bg-indigo-50" },
  { key: "done",  label: "Дууссан",    color: "text-emerald-600", bg: "bg-emerald-50" },
]

// ─── Mini bar chart (pure CSS/SVG) ───────────────────────
function SparkBar({ data }: { data: { inc: number; exp: number; label: string }[] }) {
  const max = Math.max(...data.flatMap(d => [d.inc, d.exp]), 1)
  return (
    <div className="flex items-end gap-1 h-16">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
          <div className="w-full flex items-end gap-0.5 h-12">
            <div className="flex-1 rounded-t-sm bg-emerald-400/80 transition-all"
              style={{ height: `${(d.inc / max) * 100}%`, minHeight: d.inc > 0 ? 3 : 0 }} />
            <div className="flex-1 rounded-t-sm bg-rose-400/80 transition-all"
              style={{ height: `${(d.exp / max) * 100}%`, minHeight: d.exp > 0 ? 3 : 0 }} />
          </div>
          <span className="text-[9px] text-slate-400">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────
export default function PersonalPage() {
  const router = useRouter()
  const [tab, setTab] = useState<"finance" | "flow">("finance")

  // Finance state
  const [finances, setFinances] = useState<FinanceItem[]>([])
  const [fLoading, setFLoading] = useState(true)
  const [showFForm, setShowFForm] = useState(false)
  const [fType, setFType]     = useState<"income" | "expense">("income")
  const [fAmount, setFAmount] = useState("")
  const [fDesc, setFDesc]     = useState("")
  const [fCat, setFCat]       = useState("Бусад")
  const [fDate, setFDate]     = useState(new Date().toISOString().slice(0, 10))
  const [fSaving, setFSaving] = useState(false)
  const [fFilter, setFFilter] = useState<"all" | "income" | "expense">("all")

  // Task state
  const [tasks, setTasks]         = useState<Task[]>([])
  const [tLoading, setTLoading]   = useState(true)
  const [showTForm, setShowTForm] = useState(false)
  const [tTitle, setTTitle]       = useState("")
  const [tDesc, setTDesc]         = useState("")
  const [tPriority, setTPriority] = useState<Task["priority"]>("normal")
  const [tDue, setTDue]           = useState("")
  const [tSaving, setTSaving]     = useState(false)

  useEffect(() => {
    fetch("/api/admin/check", { credentials: "include" })
      .then(r => { if (!r.ok) router.push("/admin/login") })
    fetchFinances(); fetchTasks()
  }, [])

  // ── Finance API ──
  const fetchFinances = async () => {
    setFLoading(true)
    const r = await fetch("/api/admin/personal/finances", { credentials: "include" })
    if (r.ok) { const d = await r.json(); setFinances(d.items) }
    setFLoading(false)
  }
  const saveFinance = async () => {
    if (!fAmount || !fDesc) return
    setFSaving(true)
    await fetch("/api/admin/personal/finances", {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: fType, amount: Number(fAmount), description: fDesc, category: fCat, date: fDate })
    })
    setFAmount(""); setFDesc(""); setFCat("Бусад"); setShowFForm(false)
    await fetchFinances(); setFSaving(false)
  }
  const deleteFinance = async (id: string) => {
    await fetch("/api/admin/personal/finances", {
      method: "DELETE", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    })
    setFinances(p => p.filter(f => f._id !== id))
  }

  // ── Task API ──
  const fetchTasks = async () => {
    setTLoading(true)
    const r = await fetch("/api/admin/personal/tasks", { credentials: "include" })
    if (r.ok) { const d = await r.json(); setTasks(d.tasks) }
    setTLoading(false)
  }
  const saveTask = async () => {
    if (!tTitle) return
    setTSaving(true)
    await fetch("/api/admin/personal/tasks", {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: tTitle, description: tDesc, priority: tPriority, dueDate: tDue || null })
    })
    setTTitle(""); setTDesc(""); setTPriority("normal"); setTDue("")
    setShowTForm(false); await fetchTasks(); setTSaving(false)
  }
  const moveTask = async (id: string, status: Task["status"]) => {
    setTasks(p => p.map(t => t._id === id ? { ...t, status } : t))
    await fetch("/api/admin/personal/tasks", {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status })
    })
  }
  const deleteTask = async (id: string) => {
    await fetch("/api/admin/personal/tasks", {
      method: "DELETE", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    })
    setTasks(p => p.filter(t => t._id !== id))
  }

  // ── Finance computed ──
  const totalIncome  = finances.filter(f => f.type === "income").reduce((s, f) => s + f.amount, 0)
  const totalExpense = finances.filter(f => f.type === "expense").reduce((s, f) => s + f.amount, 0)
  const balance      = totalIncome - totalExpense
  const savingRate   = totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0

  // Monthly spark data (last 6 months)
  const sparkData = useMemo(() => {
    const months: { inc: number; exp: number; label: string }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i)
      const m = d.getMonth(); const y = d.getFullYear()
      const label = d.toLocaleDateString("mn-MN", { month: "short" }).replace(" сар", "")
      const inc = finances.filter(f => {
        const fd = new Date(f.date)
        return f.type === "income" && fd.getMonth() === m && fd.getFullYear() === y
      }).reduce((s, f) => s + f.amount, 0)
      const exp = finances.filter(f => {
        const fd = new Date(f.date)
        return f.type === "expense" && fd.getMonth() === m && fd.getFullYear() === y
      }).reduce((s, f) => s + f.amount, 0)
      months.push({ inc, exp, label })
    }
    return months
  }, [finances])

  const filteredFinances = fFilter === "all" ? finances : finances.filter(f => f.type === fFilter)

  // ── Category breakdown ──
  const catBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    finances.filter(f => f.type === "expense").forEach(f => {
      map[f.category] = (map[f.category] || 0) + f.amount
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [finances])

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      {/* ── Hero header ── */}
      <div className="bg-gradient-to-br from-[#1a1f36] via-[#23294a] to-[#1e2d4a] px-6 md:px-10 pt-8 pb-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="text-indigo-300 text-xs font-semibold tracking-widest uppercase">Хувийн орон зай</span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Миний Dashboard</h1>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-xs">{new Date().toLocaleDateString("mn-MN", { month: "long", day: "numeric" })}</p>
            <p className="text-slate-500 text-xs">{new Date().toLocaleDateString("mn-MN", { weekday: "long" })}</p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 bg-white/10 backdrop-blur rounded-2xl p-1 w-fit">
          <button onClick={() => setTab("finance")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "finance" ? "bg-white text-slate-800 shadow" : "text-slate-300 hover:text-white"}`}>
            <TrendingUp className="w-4 h-4" /> Санхүү
          </button>
          <button onClick={() => setTab("flow")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "flow" ? "bg-white text-slate-800 shadow" : "text-slate-300 hover:text-white"}`}>
            <Kanban className="w-4 h-4" /> Төлөвлөгөө
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="px-4 md:px-8 -mt-12 pb-12 space-y-5">

        {/* ════ FINANCE TAB ════ */}
        {tab === "finance" && (
          <>
            {/* Summary cards row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Balance hero card */}
              <div className="sm:col-span-1 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 p-5 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
                <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/10 rounded-full" />
                <div className="absolute -bottom-4 -right-2 w-16 h-16 bg-white/5 rounded-full" />
                <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wide mb-1">Үлдэгдэл</p>
                <p className="text-3xl font-black mb-3">{fmt(Math.abs(balance))}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${balance >= 0 ? "bg-emerald-400/30 text-emerald-200" : "bg-rose-400/30 text-rose-200"}`}>
                    {balance >= 0 ? `+${savingRate}% хадгалалт` : "Алдагдалтай"}
                  </span>
                </div>
              </div>

              {/* Income card */}
              <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-100 relative overflow-hidden">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center">
                    <ArrowUpRight className="w-5 h-5 text-emerald-500" />
                  </div>
                  <span className="text-xs text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">Орлого</span>
                </div>
                <p className="text-2xl font-black text-slate-800">{fmt(totalIncome)}</p>
                <p className="text-xs text-slate-400 mt-1">{finances.filter(f => f.type === "income").length} гүйлгээ</p>
              </div>

              {/* Expense card */}
              <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-100 relative overflow-hidden">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-rose-50 rounded-2xl flex items-center justify-center">
                    <ArrowDownRight className="w-5 h-5 text-rose-500" />
                  </div>
                  <span className="text-xs text-rose-500 font-bold bg-rose-50 px-2 py-0.5 rounded-full">Зарлага</span>
                </div>
                <p className="text-2xl font-black text-slate-800">{fmt(totalExpense)}</p>
                <p className="text-xs text-slate-400 mt-1">{finances.filter(f => f.type === "expense").length} гүйлгээ</p>
              </div>
            </div>

            {/* Chart + Category row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Spark chart */}
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-4">
                  <p className="font-bold text-slate-700 text-sm">Сарын дүн</p>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-400 inline-block" />Орлого</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-rose-400 inline-block" />Зарлага</span>
                  </div>
                </div>
                <SparkBar data={sparkData} />
              </div>

              {/* Category breakdown */}
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                <p className="font-bold text-slate-700 text-sm mb-4">Зарлагын ангилал</p>
                {catBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-300 text-center py-4">Өгөгдөл байхгүй</p>
                ) : (
                  <div className="space-y-2.5">
                    {catBreakdown.map(([cat, amt]) => (
                      <div key={cat}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-slate-600 flex items-center gap-1.5">
                            <span>{CAT_EMOJI[cat] || "📦"}</span>{cat}
                          </span>
                          <span className="text-xs font-bold text-slate-700">{fmt(amt)}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-rose-400 to-rose-300 rounded-full transition-all"
                            style={{ width: `${totalExpense > 0 ? (amt / totalExpense) * 100 : 0}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Add + filter row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm">
                {(["all", "income", "expense"] as const).map(f => (
                  <button key={f} onClick={() => setFFilter(f)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${fFilter === f ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-600"}`}>
                    {f === "all" ? "Бүгд" : f === "income" ? "↑ Орлого" : "↓ Зарлага"}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowFForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm">
                <Plus className="w-3.5 h-3.5" /> Нэмэх
              </button>
            </div>

            {/* Add form */}
            {showFForm && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-700">Шинэ гүйлгээ</p>
                  <button onClick={() => setShowFForm(false)} className="text-slate-300 hover:text-slate-500"><X className="w-5 h-5" /></button>
                </div>
                <div className="flex gap-2 bg-slate-50 p-1 rounded-2xl">
                  <button onClick={() => setFType("income")}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${fType === "income" ? "bg-emerald-500 text-white shadow" : "text-slate-400 hover:text-slate-600"}`}>
                    ↑ Орлого
                  </button>
                  <button onClick={() => setFType("expense")}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${fType === "expense" ? "bg-rose-500 text-white shadow" : "text-slate-400 hover:text-slate-600"}`}>
                    ↓ Зарлага
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Дүн (₮)</label>
                    <input type="number" value={fAmount} onChange={e => setFAmount(e.target.value)}
                      placeholder="0" className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Огноо</label>
                    <input type="date" value={fDate} onChange={e => setFDate(e.target.value)}
                      className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Тайлбар</label>
                  <input type="text" value={fDesc} onChange={e => setFDesc(e.target.value)}
                    placeholder="Юуны төлбөр вэ?" className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Ангилал</label>
                  <div className="flex flex-wrap gap-2">
                    {FIN_CATEGORIES.map(c => (
                      <button key={c} onClick={() => setFCat(c)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${fCat === c ? "bg-indigo-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                        {CAT_EMOJI[c]} {c}
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={saveFinance} disabled={fSaving || !fAmount || !fDesc}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-2xl text-sm font-bold transition-all">
                  {fSaving ? "Хадгалж байна..." : "Хадгалах"}
                </button>
              </div>
            )}

            {/* Transaction list */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
                <p className="font-bold text-slate-700 text-sm">Гүйлгээний түүх</p>
                <span className="text-xs text-slate-400">{filteredFinances.length} бичлэг</span>
              </div>
              {fLoading ? (
                <div className="flex items-center justify-center py-14">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-200" />
                </div>
              ) : filteredFinances.length === 0 ? (
                <div className="text-center py-14">
                  <p className="text-slate-300 text-sm">Гүйлгээ байхгүй байна</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50/80">
                  {filteredFinances.map(f => (
                    <div key={f._id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/50 transition-colors group">
                      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg flex-shrink-0 ${f.type === "income" ? "bg-emerald-50" : "bg-rose-50"}`}>
                        {CAT_EMOJI[f.category] || "📦"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-700 truncate">{f.description}</p>
                        <p className="text-xs text-slate-400">{f.category} · {new Date(f.date).toLocaleDateString("mn-MN")}</p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`text-sm font-black ${f.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                          {f.type === "income" ? "+" : "−"}{fmt(f.amount)}
                        </span>
                        <button onClick={() => deleteFinance(f._id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-200 hover:text-rose-400 transition-all">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ════ FLOW / KANBAN TAB ════ */}
        {tab === "flow" && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 mt-1">{tasks.filter(t => t.status !== "done").length} идэвхтэй · {tasks.filter(t => t.status === "done").length} дууссан</p>
              </div>
              <button onClick={() => setShowTForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm">
                <Plus className="w-3.5 h-3.5" /> Нэмэх
              </button>
            </div>

            {showTForm && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-700">Шинэ даалгавар</p>
                  <button onClick={() => setShowTForm(false)} className="text-slate-300 hover:text-slate-500"><X className="w-5 h-5" /></button>
                </div>
                <input type="text" value={tTitle} onChange={e => setTTitle(e.target.value)}
                  placeholder="Даалгаварын нэр..." className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                <textarea value={tDesc} onChange={e => setTDesc(e.target.value)} rows={2}
                  placeholder="Тайлбар..." className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Ач холбогдол</label>
                    <div className="flex gap-2">
                      {(["high", "normal", "low"] as const).map(p => (
                        <button key={p} onClick={() => setTPriority(p)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${tPriority === p ? PRIORITY_MAP[p].bg + " ring-1 " + PRIORITY_MAP[p].ring : "bg-slate-100 text-slate-400"}`}>
                          {p === "high" ? "🔴" : p === "normal" ? "🟡" : "⚪"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Дуусах огноо</label>
                    <input type="date" value={tDue} onChange={e => setTDue(e.target.value)}
                      className="w-full bg-slate-50 border-0 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                  </div>
                </div>
                <button onClick={saveTask} disabled={tSaving || !tTitle}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-2xl text-sm font-bold transition-all">
                  {tSaving ? "Хадгалж байна..." : "Нэмэх"}
                </button>
              </div>
            )}

            {tLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-slate-200" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {COLUMNS.map(col => {
                  const colTasks = tasks.filter(t => t.status === col.key)
                  return (
                    <div key={col.key} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                      {/* Column header */}
                      <div className={`px-5 py-4 flex items-center justify-between ${col.bg}`}>
                        <span className={`text-sm font-black ${col.color}`}>{col.label}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 bg-white/70 rounded-full ${col.color}`}>{colTasks.length}</span>
                      </div>
                      {/* Cards */}
                      <div className="p-3 space-y-2.5 min-h-[100px]">
                        {colTasks.length === 0 && (
                          <p className="text-center text-xs text-slate-200 py-8">Хоосон</p>
                        )}
                        {colTasks.map(task => {
                          const p = PRIORITY_MAP[task.priority]
                          const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done"
                          return (
                            <div key={task._id} className="bg-slate-50/70 hover:bg-slate-50 rounded-2xl p-4 group transition-all border border-slate-100/50">
                              <div className="flex items-start justify-between gap-2 mb-2.5">
                                <p className="text-sm font-bold text-slate-700 leading-snug">{task.title}</p>
                                <button onClick={() => deleteTask(task._id)}
                                  className="opacity-0 group-hover:opacity-100 text-slate-200 hover:text-rose-400 transition-all flex-shrink-0">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {task.description && (
                                <p className="text-xs text-slate-400 mb-2.5 leading-relaxed">{task.description}</p>
                              )}
                              <div className="flex items-center gap-1.5 mb-3">
                                <span className={`text-xs px-2 py-0.5 rounded-lg font-semibold ${p.bg}`}>
                                  {p.label}
                                </span>
                                {task.dueDate && (
                                  <span className={`flex items-center gap-1 text-xs font-medium ${isOverdue ? "text-rose-500" : "text-slate-400"}`}>
                                    {isOverdue ? <AlertCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                    {new Date(task.dueDate).toLocaleDateString("mn-MN", { month: "short", day: "numeric" })}
                                  </span>
                                )}
                              </div>
                              {/* Move buttons */}
                              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                                {COLUMNS.filter(c => c.key !== col.key).map(c => (
                                  <button key={c.key} onClick={() => moveTask(task._id, c.key)}
                                    className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl transition-all ${c.bg} ${c.color}`}>
                                    <ChevronRight className="w-3 h-3" />{c.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
