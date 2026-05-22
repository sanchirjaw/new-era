"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import Link from "next/link"
import {
  ReactFlow, Background, Controls, MiniMap,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  addEdge, ConnectionMode,
  type Node, type Edge, type Connection, type NodeTypes,
  Handle, Position, Panel,
} from "@xyflow/react"
import {
  ChevronLeft, Plus, Save, Trash2, Brain, CheckCircle2, Loader2,
  LayoutGrid, Undo2, Redo2, AlignCenter, Settings2, X,
  Pencil, Copy, Layers, FilePlus, Search, ImageIcon,
} from "lucide-react"

// ── Themes ─────────────────────────────────────────────
const THEMES = [
  { id: "indigo",  bg: "#eef2ff", border: "#818cf8", text: "#3730a3", line: "#818cf8", name: "Цэнхэр" },
  { id: "violet",  bg: "#f5f3ff", border: "#a78bfa", text: "#4c1d95", line: "#a78bfa", name: "Нил" },
  { id: "rose",    bg: "#fff1f2", border: "#fb7185", text: "#9f1239", line: "#fb7185", name: "Ягаан" },
  { id: "amber",   bg: "#fffbeb", border: "#fbbf24", text: "#92400e", line: "#fbbf24", name: "Шар" },
  { id: "emerald", bg: "#ecfdf5", border: "#34d399", text: "#065f46", line: "#34d399", name: "Ногоон" },
  { id: "sky",     bg: "#f0f9ff", border: "#38bdf8", text: "#0c4a6e", line: "#38bdf8", name: "Тэнгэр" },
  { id: "slate",   bg: "#f8fafc", border: "#94a3b8", text: "#1e293b", line: "#94a3b8", name: "Саарал" },
]
const T = (id: string) => THEMES.find(t => t.id === id) ?? THEMES[0]

const SHAPES = [
  { id: "card",   icon: "▭" }, { id: "bubble", icon: "◯" },
  { id: "box",    icon: "□" }, { id: "diamond", icon: "◇" },
  { id: "pill",   icon: "⬭" },
]
const ETYPES = [
  { id: "default", label: "Муруй" }, { id: "straight", label: "Шулуун" },
  { id: "smoothstep", label: "Шатлал" }, { id: "step", label: "Алхам" },
]

let uid = Date.now()
const nid = () => `n_${++uid}`

type BoardInfo = { _id: string; name: string; nodeCount: number; updatedAt: string }

// ── Custom Node ─────────────────────────────────────────
function MindNode({ id, data, selected }: { id: string; data: any; selected: boolean }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState("")
  const ref = useRef<HTMLInputElement>(null)
  const t = T(data.theme ?? "indigo")
  const shape = data.shape ?? "card"
  const isRoot = !!data.isRoot
  // Invisible large hit area for target handles
  const ht = { background: "transparent", border: "none", width: 16, height: 16, zIndex: 5 }
  // Visible colored dot for source handles
  const hs = {
    width: 10, height: 10, zIndex: 10,
    background: t.border, border: "2px solid white",
    borderRadius: "50%",
    boxShadow: `0 0 0 2px ${t.line}55`,
    cursor: "crosshair",
    opacity: 0,
    transition: "opacity 0.15s, transform 0.15s",
  }

  const startEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setVal(data.label ?? "")
    setEditing(true)
    setTimeout(() => ref.current?.focus(), 30)
  }
  const endEdit = () => {
    setEditing(false)
    data.onLabelChange?.(id, val)
  }

  const radius =
    shape === "bubble" || shape === "pill" ? 999 :
    shape === "box" ? 6 : isRoot ? 20 : 14

  const padH = shape === "bubble" || shape === "pill" ? (isRoot ? 28 : 22) : (isRoot ? 18 : 14)

  return (
    <div style={{ position: "relative" }}>
      <Handle type="target" position={Position.Top}    style={ht} />
      <Handle type="target" position={Position.Left}   style={ht} />
      <Handle type="target" position={Position.Bottom} style={ht} />
      <Handle type="target" position={Position.Right}  style={ht} />

      <div onDoubleClick={startEdit} style={{
        background: t.bg,
        border: `${selected ? 2.5 : isRoot ? 2 : 1.5}px solid ${t.border}`,
        borderRadius: radius,
        padding: 0,
        minWidth: isRoot ? 160 : 120, maxWidth: 240,
        overflow: "hidden",
        boxShadow: selected
          ? `0 0 0 3px ${t.line}44, 0 6px 20px ${t.line}33`
          : isRoot ? `0 4px 20px ${t.line}44` : "0 2px 10px rgba(0,0,0,0.07)",
        cursor: "default", userSelect: "none" as const, transition: "box-shadow 0.15s",
      }}>
        {/* Image */}
        {data.image && (
          <div style={{ width: "100%", maxHeight: 140, overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.image} alt=""
              style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }} />
          </div>
        )}

        {/* Content */}
        <div style={{ padding: `${isRoot ? 12 : 9}px ${padH}px` }}>
          {isRoot && !data.image && (
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.border, marginBottom: 6 }} />
          )}
          {editing ? (
            <input ref={ref} value={val} onChange={e => setVal(e.target.value)}
              onBlur={endEdit} onKeyDown={e => e.key === "Enter" && endEdit()}
              style={{ background: "transparent", border: "none", outline: "none",
                fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600,
                color: t.text, width: "100%", padding: 0 }} />
          ) : (
            <p style={{ fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600,
              color: t.text, margin: 0, lineHeight: 1.3 }}>
              {data.label || "..."}
            </p>
          )}
          {data.note && !editing && (
            <p style={{ fontSize: 10, color: t.text, opacity: 0.55, marginTop: 4, lineHeight: 1.4 }}>
              {data.note}
            </p>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Right}  id="r" className="mind-handle" style={hs} />
      <Handle type="source" position={Position.Bottom} id="b" className="mind-handle" style={hs} />
      <Handle type="source" position={Position.Left}   id="l" className="mind-handle" style={hs} />
      <Handle type="source" position={Position.Top}    id="t" className="mind-handle" style={hs} />

      <button className="mind-add-btn" onMouseDown={e => { e.stopPropagation(); data.onAddChild?.(id) }}
        style={{
          position: "absolute", right: -15, top: "50%", transform: "translateY(-50%)",
          width: 24, height: 24, borderRadius: "50%", background: t.border, color: "#fff",
          border: "2.5px solid #fff", display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, fontWeight: 700, cursor: "pointer",
          boxShadow: `0 2px 8px ${t.line}77`, opacity: 0, transition: "opacity 0.15s",
          zIndex: 20, lineHeight: 1, padding: 0,
        }}>+</button>
    </div>
  )
}

const nodeTypes: NodeTypes = { mind: MindNode }

// ── Context Menu ────────────────────────────────────────
function CtxMenu({ x, y, nodeId, edgeId, onClose, onDelete, onDuplicate, onAddChild }: any) {
  return (
    <div style={{ position: "fixed", left: x, top: y, zIndex: 9999 }} onMouseLeave={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 py-1 w-44 overflow-hidden">
        {nodeId && <>
          <button onClick={() => { onAddChild(nodeId); onClose() }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            <Plus className="h-3.5 w-3.5 text-indigo-500" /> Дэд node
          </button>
          <button onClick={() => { onDuplicate(nodeId); onClose() }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            <Copy className="h-3.5 w-3.5 text-sky-500" /> Хуулах
          </button>
          <div className="border-t border-gray-100 my-1" />
          <button onClick={() => { onDelete(nodeId, null); onClose() }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-3.5 w-3.5" /> Устгах
          </button>
        </>}
        {edgeId && (
          <button onClick={() => { onDelete(null, edgeId); onClose() }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-3.5 w-3.5" /> Холболт устгах
          </button>
        )}
      </div>
    </div>
  )
}

// ── Board Sidebar ───────────────────────────────────────
function BoardSidebar({ boards, activeId, onSelect, onCreate, onDelete, onRename, loading }: {
  boards: BoardInfo[]; activeId: string | null
  onSelect: (id: string) => void; onCreate: () => void
  onDelete: (id: string) => void; onRename: (id: string, n: string) => void
  loading: boolean
}) {
  const [search, setSearch] = useState("")
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState("")
  const filtered = boards.filter(b => (b.name ?? "").toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="w-52 bg-white border-r border-gray-100 flex flex-col flex-shrink-0 h-full">
      <div className="px-3 pt-3 pb-2 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-gray-400" />
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Зураглалууд</span>
          </div>
          <button onClick={onCreate} className="p-1 rounded-lg hover:bg-indigo-50 text-indigo-500" title="Шинэ">
            <FilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="h-3 w-3 text-gray-300 absolute left-2.5 top-2.5" />
          <input type="text" placeholder="Хайх..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full text-[11px] pl-7 pr-2 py-1.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-gray-50" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-1.5">
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-gray-300" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-center py-6 text-[11px] text-gray-300">Зураглал байхгүй</p>
        ) : filtered.map(b => (
          <div key={b._id}
            className={`group mx-1.5 mb-0.5 rounded-xl transition-colors ${activeId === b._id ? "bg-indigo-50" : "hover:bg-gray-50"}`}>
            {renamingId === b._id ? (
              <div className="px-2.5 py-2">
                <input autoFocus value={renameVal} onChange={e => setRenameVal(e.target.value)}
                  onBlur={() => { onRename(b._id, renameVal); setRenamingId(null) }}
                  onKeyDown={e => {
                    if (e.key === "Enter") { onRename(b._id, renameVal); setRenamingId(null) }
                    if (e.key === "Escape") setRenamingId(null)
                  }}
                  className="w-full text-[11px] border border-indigo-300 rounded-lg px-2 py-1 focus:outline-none" />
              </div>
            ) : (
              <button className="w-full text-left px-2.5 py-2.5" onClick={() => onSelect(b._id)}>
                <div className="flex items-start justify-between gap-1">
                  <div className="flex-1 min-w-0">
                    <p className={`text-[11px] font-medium truncate ${activeId === b._id ? "text-indigo-700" : "text-gray-700"}`}>{b.name}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">{b.nodeCount} node</p>
                  </div>
                  <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
                    <button onClick={e => { e.stopPropagation(); setRenamingId(b._id); setRenameVal(b.name) }}
                      className="p-1 rounded hover:bg-white text-gray-400 hover:text-gray-600">
                      <Pencil className="h-2.5 w-2.5" />
                    </button>
                    <button onClick={e => { e.stopPropagation(); if (confirm(`"${b.name}" устгах уу?`)) onDelete(b._id) }}
                      className="p-1 rounded hover:bg-rose-50 text-gray-400 hover:text-rose-500">
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="p-2.5 border-t border-gray-100 flex-shrink-0">
        <button onClick={onCreate}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors">
          <Plus className="h-3 w-3" /> Шинэ зураглал
        </button>
      </div>
    </div>
  )
}

// ── Canvas (uses refs to avoid nested state setters) ────
function MindCanvas({ boardId, onBoardUpdate }: {
  boardId: string | null
  onBoardUpdate: (n: Node[]) => void
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selNode, setSelNode] = useState<Node | null>(null)
  const [selEdgeId, setSelEdgeId] = useState<string | null>(null)
  const [ctxMenu, setCtxMenu] = useState<any>(null)
  const [edgeStyle, setEdgeStyle] = useState("default")
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hist = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const histIdx = useRef(-1)
  const { fitView } = useReactFlow()

  // ── Refs to always have latest state without closure issues ──
  const nodesRef = useRef<Node[]>([])
  const edgesRef = useRef<Edge[]>([])
  const boardIdRef = useRef<string | null>(null)
  const edgeStyleRef = useRef("default")

  useEffect(() => { nodesRef.current = nodes }, [nodes])
  useEffect(() => { edgesRef.current = edges }, [edges])
  useEffect(() => { boardIdRef.current = boardId }, [boardId])
  useEffect(() => { edgeStyleRef.current = edgeStyle }, [edgeStyle])

  // ── Helpers ──
  const cleanData = (ns: Node[]) =>
    ns.map(n => ({ ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined } }))

  const persist = (ns: Node[], es: Edge[]) => {
    const id = boardIdRef.current
    if (!id) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      fetch("/api/admin/personal/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, nodes: cleanData(ns), edges: es }),
      }).then(() => onBoardUpdate(ns))
    }, 1200)
  }

  const pushHist = (ns: Node[], es: Edge[]) => {
    hist.current = hist.current.slice(0, histIdx.current + 1)
    hist.current.push({ nodes: cleanData(ns), edges: es })
    if (hist.current.length > 60) hist.current.shift(); else histIdx.current++
  }

  // ── Wire callbacks ──
  const wire = (ns: Node[]): Node[] =>
    ns.map(n => ({ ...n, data: { ...n.data, onAddChild: addChild, onLabelChange: labelChange } }))

  // ── Label change ──
  const labelChange = useCallback((nodeId: string, newLabel: string) => {
    const updated = nodesRef.current.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, label: newLabel } } : n
    )
    setNodes(wire(updated))
    setSelNode(s => s?.id === nodeId ? { ...s, data: { ...s.data, label: newLabel } } : s)
    pushHist(updated, edgesRef.current)
    persist(updated, edgesRef.current)
  }, [])

  // ── Add child ──
  const addChild = useCallback((parentId: string) => {
    const ns = nodesRef.current
    const es = edgesRef.current
    const parent = ns.find(n => n.id === parentId)
    if (!parent) return
    const childId = nid()
    const themeId = (parent.data?.theme as string) ?? "indigo"
    const child: Node = {
      id: childId, type: "mind",
      position: { x: parent.position.x + 220, y: parent.position.y + (Math.random() - 0.5) * 140 },
      data: { label: "Шинэ", theme: themeId, shape: parent.data?.shape ?? "card",
        isRoot: false, note: "", onAddChild: addChild, onLabelChange: labelChange },
    }
    const edge: Edge = {
      id: `e_${parentId}_${childId}`, source: parentId, target: childId,
      type: edgeStyleRef.current,
      style: { stroke: T(themeId).line, strokeWidth: 2.5 },
    }
    const updNodes = [...ns, child]
    const updEdges = [...es, edge]
    setNodes(updNodes)
    setEdges(updEdges)
    pushHist(updNodes, updEdges)
    persist(updNodes, updEdges)
  }, [labelChange])

  // ── Load board ──
  useEffect(() => {
    if (!boardId) { setNodes([]); setEdges([]); return }
    setLoading(true)
    fetch(`/api/admin/personal/flow?id=${boardId}`, { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        const ns = wire(d.board?.nodes ?? [])
        const es = d.board?.edges ?? []
        setNodes(ns); setEdges(es)
        pushHist(ns, es)
        setTimeout(() => fitView({ padding: 0.25 }), 150)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [boardId])

  // ── Keyboard ──
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault()
        if (histIdx.current <= 0) return
        histIdx.current--
        const s = hist.current[histIdx.current]
        setNodes(wire(s.nodes)); setEdges(s.edges)
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.shiftKey && e.key === "Z"))) {
        e.preventDefault()
        if (histIdx.current >= hist.current.length - 1) return
        histIdx.current++
        const s = hist.current[histIdx.current]
        setNodes(wire(s.nodes)); setEdges(s.edges)
      }
      if (e.key === "Tab") {
        e.preventDefault()
        const sn = selNode
        if (sn) addChild(sn.id)
      }
    }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [addChild, selNode])

  // ── Connect ──
  const onConnect = useCallback((p: Connection) => {
    if (!p.source || !p.target) return
    const ns = nodesRef.current
    const es = edgesRef.current
    const src = ns.find(n => n.id === p.source)
    const themeId = (src?.data?.theme as string) ?? "indigo"
    const edge: Edge = {
      id: `e_${p.source}_${p.target}_${Date.now()}`,
      source: p.source, target: p.target,
      type: edgeStyleRef.current,
      style: { stroke: T(themeId).line, strokeWidth: 2.5 },
    }
    const updEdges = addEdge(edge, es)
    setEdges(updEdges)
    pushHist(ns, updEdges)
    persist(ns, updEdges)
  }, [])

  // ── Add root ──
  const addRoot = () => {
    const id = nid()
    const themeId = THEMES[Math.floor(Math.random() * THEMES.length)].id
    const node: Node = {
      id, type: "mind",
      position: { x: 200 + Math.random() * 300, y: 200 + Math.random() * 200 },
      data: { label: "Шинэ санаа", theme: themeId, shape: "card", isRoot: true, note: "",
        onAddChild: addChild, onLabelChange: labelChange },
    }
    const updated = [...nodesRef.current, node]
    setNodes(updated)
    pushHist(updated, edgesRef.current)
    persist(updated, edgesRef.current)
  }

  // ── Auto layout ──
  const autoLayout = () => {
    const ns = nodesRef.current
    const es = edgesRef.current
    const childMap: Record<string, string[]> = {}
    es.forEach(e => { if (!childMap[e.source]) childMap[e.source] = []; childMap[e.source].push(e.target) })
    const roots = ns.filter(n => !es.some(e => e.target === n.id))
    const pos: Record<string, { x: number; y: number }> = {}
    let ry = 80
    const lay = (nodeId: string, x: number, y: number) => {
      pos[nodeId] = { x, y }
      const ch = childMap[nodeId] ?? []
      let cy = y - ((ch.length - 1) * 100) / 2
      ch.forEach(c => { lay(c, x + 240, cy); cy += 100 })
    }
    roots.forEach(r => { lay(r.id, 80, ry); ry += 400 })
    const updated = ns.map(n => pos[n.id] ? { ...n, position: pos[n.id] } : n)
    setNodes(wire(updated))
    pushHist(updated, es); persist(updated, es)
    setTimeout(() => fitView({ padding: 0.25 }), 100)
  }

  // ── Duplicate ──
  const duplicate = (nodeId: string) => {
    const src = nodesRef.current.find(n => n.id === nodeId)
    if (!src) return
    const dup: Node = {
      ...src, id: nid(),
      position: { x: src.position.x + 40, y: src.position.y + 40 },
      data: { ...src.data, onAddChild: addChild, onLabelChange: labelChange },
    }
    const updated = [...nodesRef.current, dup]
    setNodes(updated)
    pushHist(updated, edgesRef.current); persist(updated, edgesRef.current)
  }

  // ── Delete ──
  const deleteItem = (nodeId: string | null, edgeId: string | null) => {
    const ns = nodeId ? nodesRef.current.filter(n => n.id !== nodeId) : nodesRef.current
    const es = edgeId ? edgesRef.current.filter(e => e.id !== edgeId) :
      nodeId ? edgesRef.current.filter(e => e.source !== nodeId && e.target !== nodeId) :
      edgesRef.current
    setNodes(ns); setEdges(es)
    if (nodeId) setSelNode(null)
    if (edgeId) setSelEdgeId(null)
    pushHist(ns, es); persist(ns, es)
  }

  const deleteSelected = () => {
    const selIds = new Set(nodesRef.current.filter(n => n.selected).map(n => n.id))
    const ns = nodesRef.current.filter(n => !n.selected)
    const es = edgesRef.current.filter(e => !e.selected && !selIds.has(e.source) && !selIds.has(e.target))
    setNodes(ns); setEdges(es)
    pushHist(ns, es); persist(ns, es)
  }

  // ── Manual save ──
  const handleSave = () => {
    const id = boardIdRef.current
    if (!id) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaving(true)
    fetch("/api/admin/personal/flow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id, nodes: cleanData(nodesRef.current), edges: edgesRef.current }),
    }).then(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000) })
  }

  // ── Update selected node ──
  const updateNode = (prop: string, value: any) => {
    if (!selNode) return
    const updated = nodesRef.current.map(n =>
      n.id === selNode.id ? { ...n, data: { ...n.data, [prop]: value } } : n
    )
    setNodes(wire(updated))
    setSelNode(s => s ? { ...s, data: { ...s.data, [prop]: value } } : s)
    persist(updated, edgesRef.current)
  }

  const updateEdge = (prop: string, value: any) => {
    if (!selEdgeId) return
    const updated = edgesRef.current.map(e => e.id === selEdgeId ? { ...e, [prop]: value } : e)
    setEdges(updated)
    persist(nodesRef.current, updated)
  }

  const onSelChange = useCallback(({ nodes: sn, edges: se }: any) => {
    setSelNode(sn?.[0] ?? null)
    setSelEdgeId(se?.[0]?.id ?? null)
  }, [])

  const hasSelected = nodes.some(n => n.selected) || edges.some(e => e.selected)

  if (!boardId) {
    return (
      <div className="flex items-center justify-center h-full flex-col gap-3 text-gray-400">
        <Layers className="h-12 w-12 opacity-20" />
        <p className="text-sm font-medium">Зүүн талаас зураглал сонгоно уу</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 px-4 py-2 bg-white border-b border-gray-100 flex-shrink-0 flex-wrap">
        <button onClick={() => {
          if (histIdx.current <= 0) return
          histIdx.current--
          const s = hist.current[histIdx.current]
          setNodes(wire(s.nodes)); setEdges(s.edges)
        }} title="Ctrl+Z" className="p-2 rounded-xl hover:bg-gray-100 text-gray-500">
          <Undo2 className="h-4 w-4" />
        </button>
        <button onClick={() => {
          if (histIdx.current >= hist.current.length - 1) return
          histIdx.current++
          const s = hist.current[histIdx.current]
          setNodes(wire(s.nodes)); setEdges(s.edges)
        }} title="Ctrl+Y" className="p-2 rounded-xl hover:bg-gray-100 text-gray-500">
          <Redo2 className="h-4 w-4" />
        </button>
        <div className="h-5 w-px bg-gray-200 mx-1" />
        {ETYPES.map(et => (
          <button key={et.id} onClick={() => setEdgeStyle(et.id)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              edgeStyle === et.id ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}>{et.label}</button>
        ))}
        <div className="h-5 w-px bg-gray-200 mx-1" />
        <button onClick={autoLayout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100">
          <LayoutGrid className="h-3.5 w-3.5" /> Layout
        </button>
        <button onClick={() => fitView({ padding: 0.25 })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100">
          <AlignCenter className="h-3.5 w-3.5" /> Fit
        </button>
        {hasSelected && (
          <button onClick={deleteSelected} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-3.5 w-3.5" /> Устгах
          </button>
        )}
        <div className="flex-1" />
        <button onClick={addRoot} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-medium">
          <Plus className="h-3.5 w-3.5" /> Санаа нэмэх
        </button>
        <button onClick={handleSave} disabled={saving}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${saved ? "bg-emerald-500 text-white" : "bg-gray-900 hover:bg-gray-700 text-white"}`}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
          {saved ? "Хадгалагдлаа!" : "Хадгалах"}
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* ReactFlow canvas */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> Ачааллаж байна...
            </div>
          ) : (
            <ReactFlow
              nodes={nodes} edges={edges}
              onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
              onConnect={onConnect} nodeTypes={nodeTypes}
              onSelectionChange={onSelChange}
              onNodeContextMenu={(e, n) => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: n.id }) }}
              onEdgeContextMenu={(e, ed) => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, edgeId: ed.id }) }}
              onPaneClick={() => { setCtxMenu(null); setSelNode(null); setSelEdgeId(null) }}
              fitView fitViewOptions={{ padding: 0.25 }}
              minZoom={0.1} maxZoom={3}
              deleteKeyCode="Delete"
              connectionMode={ConnectionMode.Loose}
              style={{ background: "#f8fafc" }}
            >
              <Background color="#e2e8f0" gap={24} size={1} />
              <Controls style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 14, boxShadow: "0 2px 10px rgba(0,0,0,0.07)" }} />
              <MiniMap nodeColor={n => T((n.data?.theme as string) ?? "indigo").line}
                style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 14 }}
                zoomable pannable />

              {nodes.length === 0 && (
                <Panel position="top-center">
                  <div className="bg-white rounded-3xl px-8 py-6 shadow-sm border border-gray-100 text-center mt-20">
                    <Brain className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-gray-500 mb-1">Санаагаа эхлүүлцгээе</p>
                    <button onClick={addRoot}
                      className="mt-3 px-5 py-2 bg-indigo-600 text-white rounded-2xl text-sm font-medium hover:bg-indigo-500">
                      <Plus className="h-4 w-4 inline mr-1" /> Эхний node
                    </button>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          )}

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/90 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm border border-gray-100 text-xs text-gray-400 pointer-events-none whitespace-nowrap">
            <span>Hover → <b className="text-gray-500">+</b></span>
            <span><b className="text-gray-500">Tab</b> child</span>
            <span>Давхар дарж засах</span>
            <span><b className="text-gray-500">Del</b> устгах</span>
            <span><b className="text-gray-500">Ctrl+Z/Y</b></span>
          </div>
        </div>

        {/* Properties panel */}
        {(selNode || selEdgeId) && (
          <div className="w-60 bg-white border-l border-gray-100 flex flex-col overflow-y-auto flex-shrink-0">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-semibold text-gray-700">{selNode ? "Node" : "Холболт"}</span>
              </div>
              <button onClick={() => { setSelNode(null); setSelEdgeId(null) }} className="text-gray-300 hover:text-gray-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            {selNode && (
              <div className="p-4 space-y-4">
                {/* Image upload */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Зураг</label>
                  {selNode.data.image ? (
                    <div className="relative rounded-xl overflow-hidden border border-gray-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={selNode.data.image as string} alt=""
                        className="w-full h-28 object-cover" />
                      <button
                        onClick={() => updateNode("image", "")}
                        className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-gray-200 rounded-xl p-4 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors">
                      <div className="w-8 h-8 bg-gray-100 rounded-xl flex items-center justify-center">
                        <ImageIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <span className="text-xs text-gray-400">Зураг оруулах</span>
                      <span className="text-[10px] text-gray-300">JPG, PNG, GIF, WebP</span>
                      <input type="file" accept="image/*" className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          const reader = new FileReader()
                          reader.onload = ev => updateNode("image", ev.target?.result as string)
                          reader.readAsDataURL(file)
                        }} />
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Гарчиг</label>
                  <input key={selNode.id} type="text" defaultValue={selNode.data.label as string}
                    onBlur={e => updateNode("label", e.target.value)}
                    onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Тэмдэглэл</label>
                  <textarea key={`note_${selNode.id}`} defaultValue={selNode.data.note as string ?? ""}
                    onBlur={e => updateNode("note", e.target.value)}
                    rows={2} placeholder="Нэмэлт тайлбар..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Хэлбэр</label>
                  <div className="grid grid-cols-5 gap-1">
                    {SHAPES.map(s => (
                      <button key={s.id} onClick={() => updateNode("shape", s.id)}
                        className={`py-1.5 rounded-lg text-base border transition-colors ${
                          (selNode.data.shape ?? "card") === s.id ? "bg-gray-900 text-white border-gray-900" : "border-gray-200 hover:bg-gray-50 text-gray-600"
                        }`}>{s.icon}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-2">Өнгө</label>
                  <div className="flex flex-wrap gap-2">
                    {THEMES.map(t => (
                      <button key={t.id} onClick={() => updateNode("theme", t.id)} title={t.name}
                        style={{
                          width: 26, height: 26, borderRadius: "50%", background: t.line,
                          border: (selNode.data.theme ?? "indigo") === t.id ? "3px solid white" : "3px solid transparent",
                          outline: (selNode.data.theme ?? "indigo") === t.id ? `2px solid ${t.line}` : "none",
                          cursor: "pointer",
                          transform: (selNode.data.theme ?? "indigo") === t.id ? "scale(1.2)" : "scale(1)",
                          transition: "all 0.15s",
                        }} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">Үндсэн node</span>
                  <button onClick={() => updateNode("isRoot", !selNode.data.isRoot)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${selNode.data.isRoot ? "bg-indigo-500" : "bg-gray-200"}`}>
                    <div className={`absolute top-0.5 h-4 w-4 bg-white rounded-full shadow transition-transform ${selNode.data.isRoot ? "translate-x-5" : "translate-x-0.5"}`} />
                  </button>
                </div>
                <div className="border-t border-gray-100 pt-3 space-y-1">
                  <button onClick={() => addChild(selNode.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50">
                    <Plus className="h-3.5 w-3.5 text-indigo-500" /> Дэд node нэмэх
                  </button>
                  <button onClick={() => duplicate(selNode.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50">
                    <Copy className="h-3.5 w-3.5 text-sky-500" /> Хуулах
                  </button>
                  <button onClick={() => deleteItem(selNode.id, null)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50">
                    <Trash2 className="h-3.5 w-3.5" /> Устгах
                  </button>
                </div>
              </div>
            )}

            {selEdgeId && !selNode && (
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Шугамын төрөл</label>
                  <div className="flex flex-col gap-1">
                    {ETYPES.map(et => (
                      <button key={et.id} onClick={() => updateEdge("type", et.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                          edges.find(e => e.id === selEdgeId)?.type === et.id ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
                        }`}>{et.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Шошго</label>
                  <input type="text" defaultValue={edges.find(e => e.id === selEdgeId)?.label as string ?? ""}
                    onBlur={e => updateEdge("label", e.target.value)}
                    placeholder="Холболтын нэр..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
                <div className="border-t border-gray-100 pt-3">
                  <button onClick={() => deleteItem(null, selEdgeId)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50">
                    <Trash2 className="h-3.5 w-3.5" /> Устгах
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {ctxMenu && (
        <CtxMenu {...ctxMenu}
          onClose={() => setCtxMenu(null)}
          onDelete={deleteItem} onDuplicate={duplicate} onAddChild={addChild} />
      )}

      <style>{`
        /* + button */
        .react-flow__node:hover .mind-add-btn { opacity: 1 !important; }

        /* Source handles: show on hover as colored dots */
        .react-flow__node-mind .mind-handle { opacity: 0 !important; }
        .react-flow__node-mind:hover .mind-handle { opacity: 1 !important; transform: scale(1.2); }
        .react-flow__node-mind.selected .mind-handle { opacity: 1 !important; }

        /* Connection line while dragging */
        .react-flow__connection-path { stroke: #818cf8 !important; stroke-width: 2.5 !important; }
        .react-flow__connectionline { stroke: #818cf8 !important; stroke-width: 2.5 !important; }

        /* Target handles: large invisible hit area */
        .react-flow__node-mind .react-flow__handle-target { opacity: 0 !important; }

        /* Highlight target on drag-over */
        .react-flow__node-mind.connecting .react-flow__handle-target { opacity: 0.5 !important; }

        /* Selected edges */
        .react-flow__edge.selected .react-flow__edge-path { stroke-width: 4 !important; }

        /* Cursor while connecting */
        .react-flow__pane.connecting { cursor: crosshair !important; }
      `}</style>
    </div>
  )
}

// ── Root ────────────────────────────────────────────────
function Inner() {
  const [boards, setBoards] = useState<BoardInfo[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeName, setActiveName] = useState("")
  const [boardsLoading, setBoardsLoading] = useState(true)
  const [leftOpen, setLeftOpen] = useState(true)

  const fetchBoards = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/personal/flow", { credentials: "include" })
      const d = await r.json()
      const list: BoardInfo[] = d.boards ?? []
      setBoards(list)
      if (list.length > 0) {
        setActiveId(id => id ?? list[0]._id)
        setActiveName(name => name || list[0].name)
      }
    } catch(e) { console.error(e) }
    finally { setBoardsLoading(false) }
  }, [])

  useEffect(() => { fetchBoards() }, [fetchBoards])

  const handleCreate = async () => {
    const r = await fetch("/api/admin/personal/flow", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ name: "Шинэ зураглал", nodes: [], edges: [] }),
    })
    const d = await r.json()
    await fetchBoards()
    setActiveId(d.id); setActiveName("Шинэ зураглал")
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/admin/personal/flow", {
      method: "DELETE", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ id }),
    })
    if (activeId === id) { setActiveId(null); setActiveName("") }
    fetchBoards()
  }

  const handleRename = async (id: string, name: string) => {
    await fetch("/api/admin/personal/flow", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ id, name }),
    })
    setBoards(prev => prev.map(b => b._id === id ? { ...b, name } : b))
    if (activeId === id) setActiveName(name)
  }

  return (
    <div style={{ height: "100vh" }} className="flex flex-col bg-gray-50">
      <div className="bg-gradient-to-r from-[#1a1f36] to-[#23294a] px-5 py-3 flex items-center gap-3 flex-shrink-0 border-b border-white/5">
        <Link href="/admin/personal" className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <button onClick={() => setLeftOpen(v => !v)}
          className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
          <Layers className="h-4 w-4" />
        </button>
        <Brain className="h-5 w-5 text-violet-400" />
        <span className="text-white font-semibold text-sm">{activeName || "Mind Map"}</span>
        <div className="flex-1" />
        <span className="text-slate-500 text-xs">{boards.length} зураглал</span>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
      </div>

      <div className="flex flex-1 min-h-0">
        {leftOpen && (
          <BoardSidebar boards={boards} activeId={activeId}
            onSelect={id => { setActiveId(id); setActiveName(boards.find(b => b._id === id)?.name ?? "") }}
            onCreate={handleCreate} onDelete={handleDelete} onRename={handleRename}
            loading={boardsLoading} />
        )}
        <div className="flex-1 min-w-0">
          <MindCanvas boardId={activeId}
            onBoardUpdate={ns => setBoards(prev => prev.map(b =>
              b._id === activeId ? { ...b, nodeCount: ns.length, updatedAt: new Date().toISOString() } : b
            ))} />
        </div>
      </div>
    </div>
  )
}

export default function FlowClient() {
  return (
    <ReactFlowProvider>
      <Inner />
    </ReactFlowProvider>
  )
}
