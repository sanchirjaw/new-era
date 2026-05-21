"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import Link from "next/link"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  type NodeTypes,
  Handle,
  Position,
  Panel,
  MarkerType,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { ChevronLeft, Plus, Save, Trash2, GitBranch, CheckCircle2, X, Loader2 } from "lucide-react"

// ─── Node color themes ────────────────────────────────────
const NODE_THEMES = [
  { id: "indigo",  bg: "#eef2ff", border: "#6366f1", text: "#3730a3", dot: "#6366f1" },
  { id: "emerald", bg: "#ecfdf5", border: "#10b981", text: "#065f46", dot: "#10b981" },
  { id: "rose",    bg: "#fff1f2", border: "#f43f5e", text: "#9f1239", dot: "#f43f5e" },
  { id: "amber",   bg: "#fffbeb", border: "#f59e0b", text: "#92400e", dot: "#f59e0b" },
  { id: "violet",  bg: "#f5f3ff", border: "#7c3aed", text: "#4c1d95", dot: "#7c3aed" },
  { id: "sky",     bg: "#f0f9ff", border: "#0ea5e9", text: "#0c4a6e", dot: "#0ea5e9" },
  { id: "slate",   bg: "#f8fafc", border: "#64748b", text: "#1e293b", dot: "#64748b" },
]

// ─── Custom Node Component ────────────────────────────────
function CustomNode({ data, selected }: { data: any; selected: boolean }) {
  const theme = NODE_THEMES.find(t => t.id === data.theme) ?? NODE_THEMES[0]

  return (
    <div
      style={{
        background: theme.bg,
        borderColor: selected ? theme.dot : theme.border,
        borderWidth: selected ? 2 : 1.5,
        borderStyle: "solid",
        borderRadius: 16,
        padding: "12px 16px",
        minWidth: 140,
        maxWidth: 220,
        boxShadow: selected
          ? `0 0 0 3px ${theme.dot}33, 0 4px 12px ${theme.dot}22`
          : "0 2px 8px rgba(0,0,0,0.08)",
        transition: "all 0.15s ease",
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.dot, border: "none", width: 8, height: 8 }} />
      <Handle type="target" position={Position.Left} style={{ background: theme.dot, border: "none", width: 8, height: 8 }} />

      {/* Color dot */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: theme.dot, flexShrink: 0 }} />
        {data.tag && (
          <span style={{
            fontSize: 9, fontWeight: 700, textTransform: "uppercase",
            letterSpacing: "0.05em", color: theme.dot,
          }}>
            {data.tag}
          </span>
        )}
      </div>

      {/* Title */}
      <p style={{ fontSize: 13, fontWeight: 700, color: theme.text, margin: 0, lineHeight: 1.3 }}>
        {data.label || "Нэргүй"}
      </p>

      {/* Note */}
      {data.note && (
        <p style={{ fontSize: 11, color: theme.text, opacity: 0.6, marginTop: 4, margin: "4px 0 0", lineHeight: 1.4 }}>
          {data.note}
        </p>
      )}

      <Handle type="source" position={Position.Bottom} style={{ background: theme.dot, border: "none", width: 8, height: 8 }} />
      <Handle type="source" position={Position.Right} style={{ background: theme.dot, border: "none", width: 8, height: 8 }} />
    </div>
  )
}

const nodeTypes: NodeTypes = { custom: CustomNode }

// ─── Default edge style ───────────────────────────────────
const defaultEdgeOptions = {
  animated: false,
  style: { stroke: "#94a3b8", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8", width: 16, height: 16 },
}

let idCounter = Date.now()
const newId = () => `n_${++idCounter}`

// ─── Main Component ───────────────────────────────────────
export default function FlowPage() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [nodeForm, setNodeForm] = useState({ label: "", note: "", tag: "", theme: "indigo" })
  const [selectedNodes, setSelectedNodes] = useState<string[]>([])

  // Load from DB
  useEffect(() => {
    fetch("/api/admin/personal/flow", { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        if (d.nodes?.length) setNodes(d.nodes)
        if (d.edges?.length) setEdges(d.edges)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges(eds => addEdge({ ...params, ...defaultEdgeOptions }, eds)),
    [setEdges]
  )

  const handleSave = async () => {
    setSaving(true)
    await fetch("/api/admin/personal/flow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ nodes, edges }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleAddNode = () => {
    if (!nodeForm.label) return
    const newNode: Node = {
      id: newId(),
      type: "custom",
      position: { x: 200 + Math.random() * 300, y: 150 + Math.random() * 200 },
      data: {
        label: nodeForm.label,
        note: nodeForm.note,
        tag: nodeForm.tag,
        theme: nodeForm.theme,
      },
    }
    setNodes(nds => [...nds, newNode])
    setNodeForm({ label: "", note: "", tag: "", theme: "indigo" })
    setShowAddModal(false)
  }

  const handleDeleteSelected = () => {
    setNodes(nds => nds.filter(n => !n.selected))
    setEdges(eds => eds.filter(e => !e.selected))
  }

  const hasSelected = nodes.some(n => n.selected) || edges.some(e => e.selected)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1a1f36] via-[#23294a] to-[#1e2d4a] px-6 pt-8 pb-6 flex-shrink-0">
        <div className="max-w-7xl mx-auto">
          <Link href="/admin/personal" className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white text-sm mb-4 transition-colors">
            <ChevronLeft className="h-4 w-4" /> Хувийн орон зай
          </Link>

          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <GitBranch className="h-5 w-5 text-rose-300" />
                <span className="text-rose-300 text-sm font-medium">Flow Diagram</span>
              </div>
              <h1 className="text-2xl font-bold text-white">Зураглал</h1>
            </div>

            <div className="flex items-center gap-2">
              {hasSelected && (
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors border border-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" /> Устгах
                </button>
              )}
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors backdrop-blur-sm border border-white/10"
              >
                <Plus className="h-4 w-4" /> Node нэмэх
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                  saved
                    ? "bg-emerald-500 text-white"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white"
                }`}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {saving ? "Хадгалж байна..." : saved ? "Хадгалагдлаа!" : "Хадгалах"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Flow Canvas */}
      <div className="flex-1" style={{ height: "calc(100vh - 160px)" }}>
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" /> Ачааллаж байна...
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.2}
            maxZoom={2}
            deleteKeyCode="Delete"
            className="bg-gray-50"
          >
            <Background color="#e2e8f0" gap={20} size={1} />
            <Controls
              style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 16,
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
            />
            <MiniMap
              nodeColor={(n) => {
                const theme = NODE_THEMES.find(t => t.id === n.data?.theme) ?? NODE_THEMES[0]
                return theme.dot
              }}
              style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 16,
              }}
            />

            {/* Empty state */}
            {nodes.length === 0 && (
              <Panel position="top-center">
                <div className="bg-white rounded-2xl px-6 py-4 shadow-sm border border-gray-100 text-center mt-20">
                  <GitBranch className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500 font-medium">Node нэмж эхлэцгээе</p>
                  <p className="text-xs text-gray-400 mt-1">Дээрх "Node нэмэх" товчийг дарна уу</p>
                </div>
              </Panel>
            )}
          </ReactFlow>
        )}
      </div>

      {/* Add Node Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-gray-900">Node нэмэх</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Гарчиг *</label>
                <input
                  type="text" placeholder="Node-ийн нэр"
                  value={nodeForm.label}
                  onChange={e => setNodeForm(f => ({ ...f, label: e.target.value }))}
                  className="w-full border border-gray-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  autoFocus
                  onKeyDown={e => e.key === "Enter" && handleAddNode()}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Тэмдэглэл</label>
                <input
                  type="text" placeholder="Дэлгэрэнгүй тайлбар..."
                  value={nodeForm.note}
                  onChange={e => setNodeForm(f => ({ ...f, note: e.target.value }))}
                  className="w-full border border-gray-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Шошго (tag)</label>
                <input
                  type="text" placeholder="жнь: API, UI, DB"
                  value={nodeForm.tag}
                  onChange={e => setNodeForm(f => ({ ...f, tag: e.target.value }))}
                  className="w-full border border-gray-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">Өнгө</label>
                <div className="flex gap-2 flex-wrap">
                  {NODE_THEMES.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setNodeForm(f => ({ ...f, theme: t.id }))}
                      style={{
                        width: 28, height: 28, borderRadius: "50%",
                        background: t.dot,
                        border: nodeForm.theme === t.id ? `3px solid ${t.dot}` : "3px solid transparent",
                        outline: nodeForm.theme === t.id ? `2px solid ${t.dot}55` : "none",
                        cursor: "pointer",
                        transition: "all 0.15s",
                        transform: nodeForm.theme === t.id ? "scale(1.2)" : "scale(1)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Preview */}
            {nodeForm.label && (
              <div className="mt-4 p-3 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-400 mb-2">Урьдчилж харах</p>
                <div
                  style={{
                    background: NODE_THEMES.find(t => t.id === nodeForm.theme)?.bg,
                    border: `1.5px solid ${NODE_THEMES.find(t => t.id === nodeForm.theme)?.border}`,
                    borderRadius: 12,
                    padding: "10px 14px",
                    display: "inline-block",
                    minWidth: 120,
                  }}
                >
                  {nodeForm.tag && (
                    <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", color: NODE_THEMES.find(t => t.id === nodeForm.theme)?.dot, marginBottom: 4 }}>
                      {nodeForm.tag}
                    </p>
                  )}
                  <p style={{ fontSize: 13, fontWeight: 700, color: NODE_THEMES.find(t => t.id === nodeForm.theme)?.text, margin: 0 }}>
                    {nodeForm.label}
                  </p>
                  {nodeForm.note && (
                    <p style={{ fontSize: 11, color: NODE_THEMES.find(t => t.id === nodeForm.theme)?.text, opacity: 0.6, marginTop: 3, margin: "3px 0 0" }}>
                      {nodeForm.note}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-2xl text-sm text-gray-600 hover:bg-gray-50">
                Болих
              </button>
              <button
                onClick={handleAddNode}
                disabled={!nodeForm.label}
                className="flex-1 py-2.5 bg-gray-900 text-white rounded-2xl text-sm font-medium hover:bg-gray-700 disabled:opacity-40"
              >
                Нэмэх
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
