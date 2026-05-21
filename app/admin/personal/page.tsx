"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  TrendingUp, TrendingDown, Wallet, Plus, Trash2, X,
  ChevronRight, Flag, Calendar, CheckCircle2, Circle, Loader2,
  LayoutKanban, BarChart3, AlertCircle, Clock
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

// ─── Helpers ─────────────────────────────────────────────
const fmt = (n: number) => "₮" + n.toLocaleString()

const PRIORITY_MAP = {
  high:   { label: "Яаралтай", color: "bg-red-100 text-red-600",    dot: "bg-red-500" },
  normal: { label: "Дунд",     color: "bg-amber-100 text-amber-600", dot: "bg-amber-400" },
  low:    { label: "Бага",     color: "bg-slate-100 text-slate-500", dot: "bg-slate-400" },
}

const COLUMNS: { key: Task["status"]; label: string; icon: React.ReactNode; accent: string }[] = [
  { key: "todo",  label: "Хийх",       icon: <Circle className="w-4 h-4" />,        accent: "border-t-slate-300" },
  { key: "doing", label: "Хийж байна", icon: <Loader2 className="w-4 h-4 animate-spin" />, accent: "border-t-blue-400" },
  { key: "done",  label: "Дууссан",    icon: <CheckCircle2 className="w-4 h-4" />,  accent: "border-t-emerald-400" },
]

const FIN_CATEGORIES = ["Цалин", "Борлуулалт", "Хөрөнгө оруулалт", "Зардал", "Хоол", "Тээвэр", "Утас/интернэт", "Бусад"]

export default function PersonalPage() {
  const router = useRouter()
  const [tab, setTab] = useState<"finance" | "flow">("finance")

  // ── Finance state ──
  const [finances, setFinances] = useState<FinanceItem[]>([])
  const [fLoading, setFLoading] = useState(true)
  const [showFForm, setShowFForm] = useState(false)
  const [fType, setFType]         = useState<"income" | "expense">("income")
  const [fAmount, setFAmount]     = useState("")
  const [fDesc, setFDesc]         = useState("")
  const [fCat, setFCat]           = useState("Бусад")
  const [fDate, setFDate]         = useState(new Date().toISOString().slice(0, 10))
  const [fSaving, setFSaving]     = useState(false)

  // ── Task state ──
  const [tasks, setTasks]       = useState<Task[]>([])
  const [tLoading, setTLoading] = useState(true)
  const [showTForm, setShowTForm] = useState(false)
  const [tTitle, setTTitle]     = useState("")
  const [tDesc, setTDesc]       = useState("")
  const [tPriority, setTPriority] = useState<Task["priority"]>("normal")
  const [tDue, setTDue]         = useState("")
  const [tSaving, setTSaving]   = useState(false)

  // ── Auth check ──
  useEffect(() => {
    fetch("/api/admin/check", { credentials: "include" })
      .then(r => { if (!r.ok) router.push("/admin/login") })
    fetchFinances()
    fetchTasks()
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
    await fetchFinances()
    setFSaving(false)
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
    setTTitle(""); setTDesc(""); setTPriority("normal"); setTDue(""); setShowTForm(false)
    await fetchTasks()
    setTSaving(false)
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

  // ── Finance summary ──
  const totalIncome  = finances.filter(f => f.type === "income").reduce((s, f) => s + f.amount, 0)
  const totalExpense = finances.filter(f => f.type === "expense").reduce((s, f) => s + f.amount, 0)
  const balance      = totalIncome - totalExpense

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 p-4 md:p-8">
      {/* ── Page header ── */}
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase mb-1">Admin · Хувийн</p>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Хувийн орон зай</h1>
        <p className="text-slate-400 text-sm mt-1">{new Date().toLocaleDateString("mn-MN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}</p>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 mb-8 bg-white border border-slate-100 rounded-2xl p-1.5 w-fit shadow-sm">
        <button
          onClick={() => setTab("finance")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "finance" ? "bg-slate-800 text-white shadow" : "text-slate-500 hover:text-slate-700"}`}
        >
          <BarChart3 className="w-4 h-4" /> Орлого / Зарлага
        </button>
        <button
          onClick={() => setTab("flow")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "flow" ? "bg-slate-800 text-white shadow" : "text-slate-500 hover:text-slate-700"}`}
        >
          <LayoutKanban className="w-4 h-4" /> Төлөвлөгөө
        </button>
      </div>

      {/* ════════════════════════════════════════
          FINANCE TAB
      ════════════════════════════════════════ */}
      {tab === "finance" && (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Нийт орлого</span>
                <div className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-600">{fmt(totalIncome)}</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Нийт зарлага</span>
                <div className="w-8 h-8 bg-red-50 rounded-xl flex items-center justify-center">
                  <TrendingDown className="w-4 h-4 text-red-500" />
                </div>
              </div>
              <p className="text-2xl font-black text-red-500">{fmt(totalExpense)}</p>
            </div>
            <div className={`rounded-2xl p-5 border shadow-sm ${balance >= 0 ? "bg-blue-600 border-blue-500" : "bg-red-600 border-red-500"}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-white/70 uppercase tracking-wide">Үлдэгдэл</span>
                <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                  <Wallet className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-black text-white">{fmt(Math.abs(balance))}</p>
              <p className="text-xs text-white/60 mt-1">{balance >= 0 ? "Ашигтай" : "Алдагдалтай"}</p>
            </div>
          </div>

          {/* Add button */}
          {!showFForm && (
            <button
              onClick={() => setShowFForm(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" /> Гүйлгээ нэмэх
            </button>
          )}

          {/* Add form */}
          {showFForm && (
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-700">Шинэ гүйлгээ</h3>
                <button onClick={() => setShowFForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              {/* Type toggle */}
              <div className="flex gap-2">
                <button onClick={() => setFType("income")}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${fType === "income" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                  ↑ Орлого
                </button>
                <button onClick={() => setFType("expense")}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${fType === "expense" ? "bg-red-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                  ↓ Зарлага
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1 block">Дүн (₮)</label>
                  <input type="number" value={fAmount} onChange={e => setFAmount(e.target.value)}
                    placeholder="0" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1 block">Огноо</label>
                  <input type="date" value={fDate} onChange={e => setFDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">Тайлбар</label>
                <input type="text" value={fDesc} onChange={e => setFDesc(e.target.value)}
                  placeholder="Юуны төлбөр вэ?" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">Ангилал</label>
                <select value={fCat} onChange={e => setFCat(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white">
                  {FIN_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <button onClick={saveFinance} disabled={fSaving || !fAmount || !fDesc}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-all">
                {fSaving ? "Хадгалж байна..." : "Хадгалах"}
              </button>
            </div>
          )}

          {/* Transaction list */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50">
              <h3 className="font-bold text-slate-700">Гүйлгээний түүх</h3>
            </div>
            {fLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
              </div>
            ) : finances.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">Гүйлгээ байхгүй байна</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {finances.map(f => (
                  <div key={f._id} className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50/50 transition-colors group">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${f.type === "income" ? "bg-emerald-50" : "bg-red-50"}`}>
                        {f.type === "income" ? "↑" : "↓"}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-700">{f.description}</p>
                        <p className="text-xs text-slate-400">{f.category} · {new Date(f.date).toLocaleDateString("mn-MN")}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-bold ${f.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                        {f.type === "income" ? "+" : "-"}{fmt(f.amount)}
                      </span>
                      <button onClick={() => deleteFinance(f._id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          FLOW / KANBAN TAB
      ════════════════════════════════════════ */}
      {tab === "flow" && (
        <div className="space-y-6">
          {/* Add task */}
          {!showTForm && (
            <button onClick={() => setShowTForm(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm">
              <Plus className="w-4 h-4" /> Даалгавар нэмэх
            </button>
          )}

          {showTForm && (
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-700">Шинэ даалгавар</h3>
                <button onClick={() => setShowTForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">Гарчиг</label>
                <input type="text" value={tTitle} onChange={e => setTTitle(e.target.value)}
                  placeholder="Даалгаварын нэр..." className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">Тайлбар (заавал биш)</label>
                <textarea value={tDesc} onChange={e => setTDesc(e.target.value)} rows={2}
                  placeholder="Дэлгэрэнгүй..." className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1 block">Ач холбогдол</label>
                  <select value={tPriority} onChange={e => setTPriority(e.target.value as Task["priority"])}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white">
                    <option value="high">🔴 Яаралтай</option>
                    <option value="normal">🟡 Дунд</option>
                    <option value="low">⚪ Бага</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1 block">Дуусах огноо</label>
                  <input type="date" value={tDue} onChange={e => setTDue(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                </div>
              </div>
              <button onClick={saveTask} disabled={tSaving || !tTitle}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-all">
                {tSaving ? "Хадгалж байна..." : "Нэмэх"}
              </button>
            </div>
          )}

          {/* Kanban board */}
          {tLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {COLUMNS.map(col => {
                const colTasks = tasks.filter(t => t.status === col.key)
                return (
                  <div key={col.key} className={`bg-white border-t-4 ${col.accent} rounded-2xl shadow-sm overflow-hidden`}>
                    {/* Column header */}
                    <div className="px-4 py-3.5 border-b border-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-slate-600">
                        {col.icon}
                        <span className="font-bold text-sm">{col.label}</span>
                      </div>
                      <span className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                        {colTasks.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="p-3 space-y-2 min-h-[120px]">
                      {colTasks.length === 0 && (
                        <p className="text-center text-xs text-slate-300 py-6">Хоосон</p>
                      )}
                      {colTasks.map(task => {
                        const p = PRIORITY_MAP[task.priority]
                        const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done"
                        return (
                          <div key={task._id} className="bg-slate-50 hover:bg-slate-100/80 border border-slate-100 rounded-xl p-3.5 group transition-all">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <p className="text-sm font-semibold text-slate-700 leading-snug">{task.title}</p>
                              <button onClick={() => deleteTask(task._id)}
                                className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all flex-shrink-0 mt-0.5">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {task.description && (
                              <p className="text-xs text-slate-400 mb-2 leading-relaxed">{task.description}</p>
                            )}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.color}`}>
                                  {p.label}
                                </span>
                                {task.dueDate && (
                                  <span className={`flex items-center gap-1 text-xs ${isOverdue ? "text-red-500" : "text-slate-400"}`}>
                                    {isOverdue ? <AlertCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                    {new Date(task.dueDate).toLocaleDateString("mn-MN", { month: "short", day: "numeric" })}
                                  </span>
                                )}
                              </div>
                            </div>
                            {/* Move buttons */}
                            <div className="flex gap-1 mt-2.5 opacity-0 group-hover:opacity-100 transition-all">
                              {COLUMNS.filter(c => c.key !== col.key).map(c => (
                                <button key={c.key} onClick={() => moveTask(task._id, c.key)}
                                  className="flex items-center gap-1 text-xs bg-white border border-slate-200 hover:border-slate-300 text-slate-500 hover:text-slate-700 px-2 py-1 rounded-lg transition-all">
                                  <ChevronRight className="w-3 h-3" /> {c.label}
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
        </div>
      )}
    </div>
  )
}
