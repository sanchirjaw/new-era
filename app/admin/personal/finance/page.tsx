"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import {
  TrendingUp, TrendingDown, Plus, X, ChevronLeft,
  ArrowUpRight, ArrowDownRight, Filter, Wallet
} from "lucide-react"

interface FinanceItem {
  _id: string
  type: "income" | "expense"
  amount: number
  description: string
  category: string
  date: string
}

const fmt = (n: number) => "₮" + n.toLocaleString()

const CAT_EMOJI: Record<string, string> = {
  "Цалин": "💼", "Борлуулалт": "🛒", "Хөрөнгө оруулалт": "📈",
  "Зардал": "🧾", "Хоол": "🍱", "Тээвэр": "🚗",
  "Утас/интернэт": "📱", "Бусад": "📦"
}
const FIN_CATEGORIES = Object.keys(CAT_EMOJI)

// ─── SparkBar ─────────────────────────────────────────────
function SparkBar({ items }: { items: FinanceItem[] }) {
  const months = useMemo(() => {
    const map: Record<string, { inc: number; exp: number }> = {}
    items.forEach(i => {
      const m = new Date(i.date).toLocaleDateString("mn-MN", { month: "short" })
      if (!map[m]) map[m] = { inc: 0, exp: 0 }
      if (i.type === "income") map[m].inc += i.amount
      else map[m].exp += i.amount
    })
    return Object.entries(map).slice(-6)
  }, [items])

  const max = Math.max(...months.flatMap(([, v]) => [v.inc, v.exp]), 1)
  return (
    <div className="flex items-end gap-2 h-20">
      {months.map(([m, v]) => (
        <div key={m} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full flex gap-0.5 items-end h-14">
            <div className="flex-1 bg-emerald-400/80 rounded-t-sm transition-all" style={{ height: `${(v.inc / max) * 100}%` }} />
            <div className="flex-1 bg-rose-400/80 rounded-t-sm transition-all" style={{ height: `${(v.exp / max) * 100}%` }} />
          </div>
          <span className="text-[9px] text-white/50 font-medium">{m}</span>
        </div>
      ))}
    </div>
  )
}

export default function FinancePage() {
  const [items, setItems] = useState<FinanceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all")
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ type: "income", amount: "", description: "", category: "Бусад", date: "" })
  const [saving, setSaving] = useState(false)

  const fetchItems = async () => {
    setLoading(true)
    const r = await fetch("/api/admin/personal/finances", { credentials: "include" })
    const d = await r.json()
    setItems(d.items || [])
    setLoading(false)
  }

  useEffect(() => { fetchItems() }, [])

  const totalIncome = items.filter(i => i.type === "income").reduce((s, i) => s + i.amount, 0)
  const totalExpense = items.filter(i => i.type === "expense").reduce((s, i) => s + i.amount, 0)
  const balance = totalIncome - totalExpense

  const catBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    items.filter(i => i.type === "expense").forEach(i => {
      map[i.category] = (map[i.category] || 0) + i.amount
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [items])

  const filtered = items.filter(i => filter === "all" || i.type === filter)

  const handleSave = async () => {
    if (!form.amount || !form.description) return
    setSaving(true)
    await fetch("/api/admin/personal/finances", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...form, amount: Number(form.amount), date: form.date || new Date().toISOString() }),
    })
    setSaving(false)
    setShowForm(false)
    setForm({ type: "income", amount: "", description: "", category: "Бусад", date: "" })
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/admin/personal/finances", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id }),
    })
    fetchItems()
  }

  return (
    <div className="min-h-screen bg-muted/50">
      {/* Hero */}
      <div className="bg-void-2 border-b border-line px-6 pt-10 pb-20">
        <div className="max-w-5xl mx-auto">
          <Link href="/admin/personal" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-white text-sm mb-6 transition-colors">
            <ChevronLeft className="h-4 w-4" /> Хувийн орон зай
          </Link>

          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Wallet className="h-5 w-5 text-mint" />
                <span className="text-mint text-sm font-medium">Санхүү</span>
              </div>
              <h1 className="text-2xl font-bold text-white">Орлого & Зарлага</h1>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors backdrop-blur-sm border border-white/10"
            >
              <Plus className="h-4 w-4" /> Бүртгэх
            </button>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
              <p className="text-muted-foreground text-xs mb-1">Үлдэгдэл</p>
              <p className={`text-xl font-bold ${balance >= 0 ? "text-white" : "text-rose-400"}`}>{fmt(balance)}</p>
            </div>
            <div className="bg-emerald-500/20 backdrop-blur-sm rounded-2xl p-4 border border-emerald-500/20">
              <p className="text-emerald-300 text-xs mb-1">Орлого</p>
              <p className="text-xl font-bold text-emerald-300">{fmt(totalIncome)}</p>
            </div>
            <div className="bg-rose-500/20 backdrop-blur-sm rounded-2xl p-4 border border-rose-500/20">
              <p className="text-rose-300 text-xs mb-1">Зарлага</p>
              <p className="text-xl font-bold text-rose-300">{fmt(totalExpense)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 -mt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart + Categories */}
          <div className="flex flex-col gap-4">
            {/* Chart card */}
            <div className="bg-void-2 border border-line rounded-3xl p-5">
              <p className="text-white/70 text-xs font-medium mb-3">Сарын динамик</p>
              {items.length > 0 ? <SparkBar items={items} /> : (
                <div className="h-20 flex items-center justify-center text-white/30 text-xs">Мэдээлэл байхгүй</div>
              )}
              <div className="flex gap-4 mt-3">
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-400" /><span className="text-white/50 text-xs">Орлого</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-rose-400" /><span className="text-white/50 text-xs">Зарлага</span></div>
              </div>
            </div>

            {/* Categories */}
            <div className="bg-card rounded-3xl p-5 shadow-sm border border-border">
              <p className="text-sm font-semibold text-foreground mb-4">Зарлагын ангилал</p>
              {catBreakdown.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Мэдээлэл байхгүй</p>
              ) : catBreakdown.map(([cat, amt]) => (
                <div key={cat} className="mb-3">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-muted-foreground">{CAT_EMOJI[cat] || "📦"} {cat}</span>
                    <span className="text-xs font-medium text-grey">{fmt(amt)}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full">
                    <div className="h-1.5 bg-rose-400 rounded-full" style={{ width: `${(amt / totalExpense) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Transaction list */}
          <div className="lg:col-span-2 bg-card rounded-3xl shadow-sm border border-border overflow-hidden">
            {/* Filter tabs */}
            <div className="flex items-center gap-1 p-4 border-b border-border">
              <Filter className="h-4 w-4 text-muted-foreground mr-1" />
              {(["all", "income", "expense"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    filter === f ? "bg-void-2 text-white" : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {f === "all" ? "Бүгд" : f === "income" ? "Орлого" : "Зарлага"}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">Ачааллаж байна...</div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Wallet className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">Бүртгэл байхгүй байна</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 max-h-[500px] overflow-y-auto">
                {filtered.map(item => (
                  <div key={item._id} className="group flex items-center gap-3 px-5 py-3.5 hover:bg-muted/50 transition-colors">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      item.type === "income" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-500"
                    }`}>
                      {item.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {CAT_EMOJI[item.category] || "📦"} {item.category} · {new Date(item.date).toLocaleDateString("mn-MN")}
                      </p>
                    </div>
                    <p className={`text-sm font-semibold flex-shrink-0 ${item.type === "income" ? "text-emerald-400" : "text-rose-500"}`}>
                      {item.type === "income" ? "+" : "-"}{fmt(item.amount)}
                    </p>
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-grey hover:text-rose-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-foreground">Бүртгэл нэмэх</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>

            {/* Type toggle */}
            <div className="flex gap-2 mb-4 bg-muted p-1 rounded-2xl">
              {(["income", "expense"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setForm(f => ({ ...f, type: t }))}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                    form.type === t
                      ? t === "income" ? "bg-emerald-500 text-white shadow" : "bg-rose-500 text-white shadow"
                      : "text-muted-foreground"
                  }`}
                >
                  {t === "income" ? "Орлого" : "Зарлага"}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Дүн (₮)</label>
                <input
                  type="number" placeholder="0"
                  value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-mint/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Тайлбар</label>
                <input
                  type="text" placeholder="Юунд зориулсан бэ?"
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-mint/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Ангилал</label>
                <select
                  value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-mint/40 bg-card"
                >
                  {FIN_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Огноо</label>
                <input
                  type="date"
                  value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-mint/40"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-border rounded-2xl text-sm text-muted-foreground hover:bg-muted/50">
                Болих
              </button>
              <button
                onClick={handleSave} disabled={saving}
                className="flex-1 py-2.5 bg-void-2 text-white rounded-2xl text-sm font-medium hover:bg-line-strong disabled:opacity-50"
              >
                {saving ? "Хадгалж байна..." : "Хадгалах"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
