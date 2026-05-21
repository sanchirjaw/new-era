"use client"

import { useState, useCallback, useEffect, useRef } from "react"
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
  useReactFlow,
  ReactFlowProvider,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { ChevronLeft, Plus, Save, Trash2, Brain, CheckCircle2, Loader2, Pencil, Check } from "lucide-react"

// ─── Themes ──────────────────────────────────────────────
const THEMES = [
  { id: "indigo",  bg: "#eef2ff", border: "#818cf8", text: "#3730a3", line: "#818cf8" },
  { id: "violet",  bg: "#f5f3ff", border: "#a78bfa", text: "#4c1d95", line: "#a78bfa" },
  { id: "rose",    bg: "#fff1f2", border: "#fb7185", text: "#9f1239", line: "#fb7185" },
  { id: "amber",   bg: "#fffbeb", border: "#fbbf24", text: "#92400e", line: "#fbbf24" },
  { id: "emerald", bg: "#ecfdf5", border: "#34d399", text: "#065f46", line: "#34d399" },
  { id: "sky",     bg: "#f0f9ff", border: "#38bdf8", text: "#0c4a6e", line: "#38bdf8" },
  { id: "slate",   bg: "#f8fafc", border: "#94a3b8", text: "#1e293b", line: "#94a3b8" },
]
const getTheme = (id: string) => THEMES.find(t => t.id === id) ?? THEMES[0]

let uid = Date.now()
const newId = () => `n_${++uid}`

// ─── Custom MindMap Node ──────────────────────────────────
function MindNode({ id, data, selected }: { id: string; data: any; selected: boolean }) {
  const theme = getTheme(data.theme)
  const [editing, setEditing] = useState(false)
  const [label, setLabel] = useState(data.label)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditing(true)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const handleBlur = () => {
    setEditing(false)
    data.onLabelChange?.(id, label)
  }

  const isRoot = data.isRoot

  return (
    <div style={{ position: "relative" }}>
      {/* Target handles (invisible, all sides) */}
      <Handle type="target" position={Position.Top}    style={handleStyle} />
      <Handle type="target" position={Position.Left}   style={handleStyle} />
      <Handle type="target" position={Position.Bottom} style={handleStyle} />
      <Handle type="target" position={Position.Right}  style={handleStyle} />

      {/* Card */}
      <div
        style={{
          background: isRoot ? `linear-gradient(135deg, ${theme.border}22, ${theme.bg})` : theme.bg,
          border: `${selected ? 2.5 : isRoot ? 2 : 1.5}px solid ${theme.border}`,
          borderRadius: isRoot ? 20 : 14,
          padding: isRoot ? "14px 20px" : "10px 14px",
          minWidth: isRoot ? 160 : 120,
          maxWidth: 220,
          boxShadow: selected
            ? `0 0 0 3px ${theme.line}44, 0 6px 20px ${theme.line}33`
            : isRoot
            ? `0 4px 20px ${theme.line}44`
            : `0 2px 10px rgba(0,0,0,0.07)`,
          cursor: "default",
          transition: "box-shadow 0.15s",
          userSelect: "none",
        }}
        onDoubleClick={handleEdit}
      >
        {isRoot && (
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: theme.border, marginBottom: 6, display: "inline-block"
          }} />
        )}

        {editing ? (
          <input
            ref={inputRef}
            value={label}
            onChange={e => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={e => { if (e.key === "Enter") handleBlur() }}
            style={{
              background: "transparent", border: "none", outline: "none",
              fontSize: isRoot ? 15 : 13, fontWeight: isRoot ? 800 : 600,
              color: theme.text, width: "100%", padding: 0,
            }}
          />
        ) : (
          <p style={{
            fontSize: isRoot ? 15 : 13,
            fontWeight: isRoot ? 800 : 600,
            color: theme.text, margin: 0, lineHeight: 1.3,
          }}>
            {label || "..."}
          </p>
        )}

        {data.note && !editing && (
          <p style={{
            fontSize: 11, color: theme.text, opacity: 0.55,
            marginTop: 4, margin: "4px 0 0", lineHeight: 1.4,
          }}>
            {data.note}
          </p>
        )}
      </div>

      {/* Source handles + Add child button */}
      <Handle type="source" position={Position.Right} id="r"
        style={{ ...handleStyle, right: -6 }} />
      <Handle type="source" position={Position.Bottom} id="b"
        style={{ ...handleStyle, bottom: -6 }} />
      <Handle type="source" position={Position.Left} id="l"
        style={{ ...handleStyle, left: -6 }} />

      {/* + button */}
      <button
        className="add-child-btn"
        onMouseDown={e => { e.stopPropagation(); data.onAddChild?.(id) }}
        style={{
          position: "absolute", right: -14, top: "50%",
          transform: "translateY(-50%)",
          width: 22, height: 22, borderRadius: "50%",
          background: theme.border, color: "white",
          border: "2px solid white",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", fontSize: 14, fontWeight: 700,
          boxShadow: `0 2px 6px ${theme.line}66`,
          opacity: 0, transition: "opacity 0.15s",
          zIndex: 10,
          lineHeight: 1,
        }}
        title="Дэд node нэмэх"
      >+</button>
    </div>
  )
}

const handleStyle = {
  background: "transparent",
  border: "none",
  width: 10, height: 10,
  zIndex: 5,
}

const nodeTypes: NodeTypes = { mind: MindNode }

// ─── Inner canvas component ───────────────────────────────
function MindCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const { screenToFlowPosition, getNode } = useReactFlow()
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Helpers ──
  const makeEdge = (source: string, target: string, themeId: string): Edge => ({
    id: `e_${source}_${target}`,
    source, target,
    type: "default",
    style: {
      stroke: getTheme(themeId).line,
      strokeWidth: 2.5,
    },
    data: { themeId },
  })

  const buildNodeData = (id: string, label: string, theme: string, isRoot = false) => ({
    label, theme, isRoot, note: "",
    onAddChild: (pid: string) => addChild(pid),
    onLabelChange: (nid: string, val: string) => {
      setNodes(ns => ns.map(n => n.id === nid ? { ...n, data: { ...n.data, label: val } } : n))
    },
  })

  // Refresh callbacks after nodes change (so closures stay fresh)
  const refreshCallbacks = useCallback((ns: Node[]) => {
    return ns.map(n => ({
      ...n,
      data: {
        ...n.data,
        onAddChild: (pid: string) => addChild(pid),
        onLabelChange: (nid: string, val: string) => {
          setNodes(prev => prev.map(x => x.id === nid ? { ...x, data: { ...x.data, label: val } } : x))
        },
      },
    }))
  }, [])

  // Load
  useEffect(() => {
    fetch("/api/admin/personal/flow", { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        if (d.nodes?.length) {
          setNodes(refreshCallbacks(d.nodes))
        }
        if (d.edges?.length) setEdges(d.edges)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  // Auto-save debounced
  const triggerAutoSave = useCallback((ns: Node[], es: Edge[]) => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      await fetch("/api/admin/personal/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nodes: ns.map(n => ({ ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined } })),
          edges: es,
        }),
      })
    }, 1500)
  }, [])

  // Manual save
  const handleSave = async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaving(true)
    await fetch("/api/admin/personal/flow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        nodes: nodes.map(n => ({ ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined } })),
        edges,
      }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const onConnect = useCallback(
    (params: Connection) => {
      const srcNode = nodes.find(n => n.id === params.source)
      const themeId = (srcNode?.data?.theme as string) ?? "indigo"
      setEdges(es => addEdge(makeEdge(params.source!, params.target!, themeId), es))
    },
    [nodes, setEdges]
  )

  // Add root node
  const addRootNode = () => {
    const id = newId()
    const pos = { x: 200 + Math.random() * 400, y: 200 + Math.random() * 200 }
    const themeId = THEMES[Math.floor(Math.random() * THEMES.length)].id
    const newNode: Node = {
      id, type: "mind", position: pos,
      data: buildNodeData(id, "Шинэ санаа", themeId, true),
    }
    setNodes(ns => [...ns, newNode])
    triggerAutoSave([...nodes, newNode], edges)
  }

  // Add child node from a parent
  const addChild = useCallback((parentId: string) => {
    const parent = nodes.find(n => n.id === parentId)
    if (!parent) return

    const childId = newId()
    const themeId = (parent.data?.theme as string) ?? "indigo"
    const offset = { x: 200, y: (Math.random() - 0.5) * 140 }
    const pos = { x: parent.position.x + offset.x, y: parent.position.y + offset.y }

    const childNode: Node = {
      id: childId, type: "mind", position: pos,
      data: buildNodeData(childId, "Шинэ", themeId, false),
    }
    const newEdge = makeEdge(parentId, childId, themeId)

    setNodes(ns => {
      const updated = [...ns, childNode]
      triggerAutoSave(updated, [...edges, newEdge])
      return updated
    })
    setEdges(es => [...es, newEdge])
  }, [nodes, edges])

  // Keep callbacks fresh when nodes list changes
  const handleNodesChange: typeof onNodesChange = useCallback((changes) => {
    onNodesChange(changes)
  }, [onNodesChange])

  const handleDeleteSelected = () => {
    setNodes(ns => {
      const updated = ns.filter(n => !n.selected)
      const remaining = new Set(updated.map(n => n.id))
      setEdges(es => {
        const updatedEdges = es.filter(e => !e.selected && remaining.has(e.source) && remaining.has(e.target))
        triggerAutoSave(updated, updatedEdges)
        return updatedEdges
      })
      return updated
    })
  }

  const hasSelected = nodes.some(n => n.selected) || edges.some(e => e.selected)

  return (
    <div className="flex flex-col" style={{ height: "100vh" }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1a1f36] via-[#23294a] to-[#1e2d4a] px-6 pt-8 pb-5 flex-shrink-0">
        <div className="max-w-7xl mx-auto">
          <Link href="/admin/personal" className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white text-sm mb-4 transition-colors">
            <ChevronLeft className="h-4 w-4" /> Хувийн орон зай
          </Link>

          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Brain className="h-5 w-5 text-violet-300" />
                <span className="text-violet-300 text-sm font-medium">Mind Map</span>
              </div>
              <h1 className="text-2xl font-bold text-white">Оюун зураглал</h1>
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
                onClick={addRootNode}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors backdrop-blur-sm border border-white/10"
              >
                <Plus className="h-4 w-4" /> Санаа нэмэх
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                  saved ? "bg-emerald-500 text-white" : "bg-violet-600 hover:bg-violet-500 text-white"
                }`}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" />
                  : saved ? <CheckCircle2 className="h-4 w-4" />
                  : <Save className="h-4 w-4" />}
                {saving ? "Хадгалж..." : saved ? "Хадгалагдлаа!" : "Хадгалах"}
              </button>
            </div>
          </div>

          {/* Hint */}
          <div className="flex gap-4 mt-4 text-xs text-slate-500">
            <span>✦ Node дээр давхар дарж засварлана</span>
            <span>✦ Node-ийн ирмэг дээрх <b className="text-slate-400">+</b> товч → дэд санаа</span>
            <span>✦ Холбогдсон цэгүүдийг чирж холбоно</span>
            <span>✦ Сонгоод <kbd className="bg-white/10 px-1.5 py-0.5 rounded text-slate-400">Delete</kbd></span>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" /> Ачааллаж байна...
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            minZoom={0.15}
            maxZoom={2.5}
            deleteKeyCode="Delete"
            style={{ background: "#f8fafc" }}
            connectionRadius={40}
          >
            <Background color="#e2e8f0" gap={24} size={1} />
            <Controls
              style={{
                background: "white", border: "1px solid #e2e8f0",
                borderRadius: 16, boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
              }}
            />
            <MiniMap
              nodeColor={n => getTheme((n.data?.theme as string) ?? "indigo").line}
              style={{
                background: "white", border: "1px solid #e2e8f0", borderRadius: 16,
              }}
              nodeStrokeWidth={0}
              zoomable pannable
            />

            {nodes.length === 0 && (
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%, -50%)",
                textAlign: "center", pointerEvents: "none",
              }}>
                <Brain style={{ width: 48, height: 48, color: "#cbd5e1", margin: "0 auto 12px" }} />
                <p style={{ color: "#94a3b8", fontSize: 15, fontWeight: 600, margin: 0 }}>
                  Санаагаа эхлүүлцгээе
                </p>
                <p style={{ color: "#cbd5e1", fontSize: 13, marginTop: 6 }}>
                  Дээрх "Санаа нэмэх" товчийг дарна уу
                </p>
              </div>
            )}
          </ReactFlow>
        )}
      </div>

      {/* CSS for hover + button */}
      <style>{`
        .react-flow__node:hover .add-child-btn { opacity: 1 !important; }
        .react-flow__node-mind .react-flow__handle { opacity: 0; }
        .react-flow__node-mind:hover .react-flow__handle { opacity: 1; }
        .react-flow__controls button { border-radius: 10px !important; }
        .react-flow__edge-path { transition: stroke 0.2s; }
        .react-flow__edge.selected .react-flow__edge-path { stroke-width: 3.5 !important; }
      `}</style>
    </div>
  )
}

// ─── Export wrapped with provider ────────────────────────
export default function FlowPage() {
  return (
    <ReactFlowProvider>
      <MindCanvas />
    </ReactFlowProvider>
  )
}
