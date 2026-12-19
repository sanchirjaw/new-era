"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Plus, X, ChevronLeft, Kanban, Clock, ChevronRight
} from "lucide-react"

interface Task {
  _id: string
  title: string
  description: string
  status: "todo" | "doing" | "done"
  priority: "low" | "normal" | "high"
  dueDate: string | null
}

const PRIORITY_MAP = {
  high:   { label: "Яаралтай", bg: "bg-rose-500/10 text-rose-500" },
  normal: { label: "Дунд",     bg: "bg-amber-500/10 text-amber-500" },
  low:    { label: "Бага",     bg: "bg-void-3 text-muted-foreground" },
}

const COLUMNS: { key: Task["status"]; label: string; color: string; headerBg: string; dot: string }[] = [
  { key: "todo",  label: "Хийх",       color: "text-muted-foreground",   headerBg: "bg-muted",   dot: "bg-slate-400" },
  { key: "doing", label: "Хийж байна", color: "text-mint",  headerBg: "bg-mint/10",   dot: "bg-mint" },
  { key: "done",  label: "Дууссан",    color: "text-emerald-400", headerBg: "bg-emerald-500/10",  dot: "bg-emerald-500" },
]

const NEXT_STATUS: Record<Task["status"], Task["status"] | null> = {
  todo: "doing", doing: "done", done: null
}
const PREV_STATUS: Record<Task["status"], Task["status"] | null> = {
  todo: null, doing: "todo", done: "doing"
}

export default function KanbanPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: "", description: "", priority: "normal", dueDate: "" })
  const [saving, setSaving] = useState(false)

  const fetchTasks = async () => {
    setLoading(true)
    const r = await fetch("/api/admin/personal/tasks", { credentials: "include" })
    const d = await r.json()
    setTasks(d.tasks || [])
    setLoading(false)
  }

  useEffect(() => { fetchTasks() }, [])

  const handleSave = async () => {
    if (!form.title) return
    setSaving(true)
    await fetch("/api/admin/personal/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...form, status: "todo" }),
    })
    setSaving(false)
    setShowForm(false)
    setForm({ title: "", description: "", priority: "normal", dueDate: "" })
    fetchTasks()
  }

  const handleMove = async (id: string, status: Task["status"]) => {
    await fetch("/api/admin/personal/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id, status }),
    })
    fetchTasks()
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/admin/personal/tasks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id }),
    })
    fetchTasks()
  }

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false
    return new Date(dueDate) < new Date()
  }

  return (
    <div className="min-h-screen bg-muted/50">
      {/* Hero */}
      <div className="bg-void-2 border-b border-line px-6 pt-10 pb-16">
        <div className="max-w-6xl mx-auto">
          <Link href="/admin/personal" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-white text-sm mb-6 transition-colors">
            <ChevronLeft className="h-4 w-4" /> Хувийн орон зай
          </Link>

          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Kanban className="h-5 w-5 text-emerald-300" />
                <span className="text-emerald-300 text-sm font-medium">Төлөвлөгөө</span>
              </div>
              <h1 className="text-2xl font-bold text-white">Kanban Board</h1>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors backdrop-blur-sm border border-white/10"
            >
              <Plus className="h-4 w-4" /> Ажил нэмэх
            </button>
          </div>

          {/* Stats */}
          <div className="flex gap-4 mt-5">
            {COLUMNS.map(col => {
              const count = tasks.filter(t => t.status === col.key).length
              return (
                <div key={col.key} className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                  <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                  <span className="text-white/60 text-xs">{col.label}</span>
                  <span className="text-white text-xs font-semibold">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Board */}
      <div className="max-w-6xl mx-auto px-6 -mt-4 pb-12">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">Ачааллаж байна...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COLUMNS.map(col => {
              const colTasks = tasks.filter(t => t.status === col.key)
              return (
                <div key={col.key} className="flex flex-col gap-3">
                  {/* Column header */}
                  <div className={`${col.headerBg} rounded-2xl px-4 py-3 flex items-center justify-between`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                      <span className={`text-sm font-semibold ${col.color}`}>{col.label}</span>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-white/80 ${col.color}`}>
                      {colTasks.length}
                    </span>
                  </div>

                  {/* Task cards */}
                  {colTasks.map(task => {
                    const pm = PRIORITY_MAP[task.priority]
                    const overdue = isOverdue(task.dueDate)
                    const prev = PREV_STATUS[task.status]
                    const next = NEXT_STATUS[task.status]
                    return (
                      <div key={task._id} className="group bg-card rounded-2xl p-4 shadow-sm border border-border hover:shadow-md transition-all">
                        {/* Priority + Delete */}
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${pm.bg}`}>
                            {pm.label}
                          </span>
                          <button
                            onClick={() => handleDelete(task._id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-grey hover:text-rose-400 -mt-0.5"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-foreground mb-1 leading-snug">{task.title}</p>
                        {task.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed mb-2">{task.description}</p>
                        )}

                        {/* Due date */}
                        {task.dueDate && (
                          <div className={`flex items-center gap-1 text-xs mb-3 ${overdue ? "text-rose-500" : "text-muted-foreground"}`}>
                            <Clock className="h-3 w-3" />
                            <span>{new Date(task.dueDate).toLocaleDateString("mn-MN")}</span>
                            {overdue && <span className="text-rose-500 font-medium">(Хоцорсон)</span>}
                          </div>
                        )}

                        {/* Move buttons */}
                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          {prev && (
                            <button
                              onClick={() => handleMove(task._id, prev)}
                              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-grey bg-muted hover:bg-muted px-2 py-1 rounded-lg transition-colors"
                            >
                              <ChevronLeft className="h-3 w-3" /> Буцаах
                            </button>
                          )}
                          {next && (
                            <button
                              onClick={() => handleMove(task._id, next)}
                              className="flex items-center gap-1 text-[10px] text-mint hover:text-mint bg-mint/10 hover:bg-mint/15 px-2 py-1 rounded-lg transition-colors ml-auto"
                            >
                              Дараах <ChevronRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}

                  {/* Empty state */}
                  {colTasks.length === 0 && (
                    <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center">
                      <p className="text-xs text-grey">Ажил байхгүй</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-foreground">Ажил нэмэх</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Гарчиг *</label>
                <input
                  type="text" placeholder="Юу хийх вэ?"
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Тайлбар</label>
                <textarea
                  placeholder="Дэлгэрэнгүй..."
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 resize-none"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Яаралтай байдал</label>
                <div className="flex gap-2">
                  {(["low", "normal", "high"] as const).map(p => (
                    <button
                      key={p}
                      onClick={() => setForm(f => ({ ...f, priority: p }))}
                      className={`flex-1 py-2 rounded-xl text-xs font-medium transition-colors border ${
                        form.priority === p
                          ? p === "high" ? "bg-rose-500 text-white border-rose-500"
                            : p === "normal" ? "bg-amber-400 text-white border-amber-400"
                            : "bg-slate-500 text-white border-slate-500"
                          : "border-border text-muted-foreground hover:bg-muted/50"
                      }`}
                    >
                      {p === "high" ? "Яаралтай" : p === "normal" ? "Дунд" : "Бага"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Дуусах огноо</label>
                <input
                  type="date"
                  value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                  className="w-full border border-border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-border rounded-2xl text-sm text-muted-foreground hover:bg-muted/50">
                Болих
              </button>
              <button
                onClick={handleSave} disabled={saving || !form.title}
                className="flex-1 py-2.5 bg-void-2 text-white rounded-2xl text-sm font-medium hover:bg-line-strong disabled:opacity-50"
              >
                {saving ? "Хадгалж байна..." : "Нэмэх"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
