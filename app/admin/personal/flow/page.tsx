"use client"

import {
  useState, useCallback, useEffect, useRef, KeyboardEvent as RKE
} from "react"
import Link from "next/link"
import {
  ReactFlow, Background, Controls, MiniMap, addEdge,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  type Node, type Edge, type Connection, type NodeTypes, type NodeProps,
  Handle, Position, Panel, MarkerType, ConnectionMode,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  ChevronLeft, Plus, Save, Trash2, Brain, CheckCircle2, Loader2,
  LayoutGrid, Undo2, Redo2, ZoomIn, Download, Settings2, X,
  Pencil, Copy, Layers, AlignCenter, ChevronRight, MoreHorizontal,
  GitBranch, Circle, Square, Diamond, Minus, PanelLeft, PanelRight,
  Search, FolderOpen, FilePlus, Sparkles,
} from "lucide-react"

// ─── Constants ────────────────────────────────────────────
const THEMES = [
  { id: "indigo",  bg: "#eef2ff", border: "#818cf8", text: "#3730a3", line: "#818cf8", name: "Цэнхэр" },
  { id: "violet",  bg: "#f5f3ff", border: "#a78bfa", text: "#4c1d95", line: "#a78bfa", name: "Нил ягаан" },
  { id: "rose",    bg: "#fff1f2", border: "#fb7185", text: "#9f1239", line: "#fb7185", name: "Ягаан" },
  { id: "amber",   bg: "#fffbeb", border: "#fbbf24", text: "#92400e", line: "#fbbf24", name: "Шар" },
  { id: "emerald", bg: "#ecfdf5", border: "#34d399", text: "#065f46", line: "#34d399", name: "Ногоон" },
  { id: "sky",     bg: "#f0f9ff", border: "#38bdf8", text: "#0c4a6e", line: "#38bdf8", name: "Тэнгэр" },
  { id: "slate",   bg: "#f8fafc", border: "#94a3b8", text: "#1e293b", line: "#94a3b8", name: "Саарал" },
]
const getTheme = (id: string) => THEMES.find(t => t.id === id) ?? THEMES[0]

const SHAPES = [
  { id: "card",    label: "Карт",     icon: "▭" },
  { id: "bubble",  label: "Бөмбөлөг", icon: "◯" },
  { id: "box",     label: "Хайрцаг",  icon: "□" },
  { id: "diamond", label: "Ромб",     icon: "◇" },
  { id: "pill",    label: "Пилл",     icon: "⬭" },
]

const EDGE_TYPES = [
  { id: "default",     label: "Муруй" },
  { id: "straight",    label: "Шулуун" },
  { id: "smoothstep",  label: "Шатлал" },
  { id: "step",        label: "Алхам" },
]

let uid = Date.now()
const newId = () => `n_${++uid}`

type BoardInfo = { _id: string; name: string; nodeCount: number; updatedAt: string }

// ─── Node Shape Renderer ──────────────────────────────────
function NodeShape({
  shape, theme, label, note, isRoot, selected, editing,
  onEdit, inputRef, editVal, setEditVal, onBlur
}: any) {
  const t = getTheme(theme)
  const base: React.CSSProperties = {
    background: t.bg,
    border: `${selected ? 2.5 : isRoot ? 2 : 1.5}px solid ${t.border}`,
    color: t.text,
    boxShadow: selected
      ? `0 0 0 3px ${t.line}44, 0 6px 20px ${t.line}33`
      : isRoot ? `0 4px 20px ${t.line}44` : `0 2px 10px rgba(0,0,0,0.07)`,
    transition: "all 0.15s",
    cursor: "default",
    minWidth: isRoot ? 160 : 120,
    maxWidth: 240,
    padding: isRoot ? "14px 18px" : "10px 14px",
    userSelect: "none" as const,
  }

  const shapeStyle: React.CSSProperties =
    shape === "bubble"  ? { ...base, borderRadius: 999, padding: isRoot ? "14px 28px" : "10px 22px" } :
    shape === "box"     ? { ...base, borderRadius: 6 } :
    shape === "diamond" ? { ...base, borderRadius: 6, transform: "rotate(45deg)", padding: "18px" } :
    shape === "pill"    ? { ...base, borderRadius: 999 } :
                          { ...base, borderRadius: isRoot ? 20 : 14 }

  const innerStyle: React.CSSProperties = shape === "diamond"
    ? { transform: "rotate(-45deg)", display: "flex", flexDirection: "column", alignItems: "center" }
    : {}

  return (
    <div style={shapeStyle} onDoubleClick={onEdit}>
      <div style={innerStyle}>
        {isRoot && shape !== "diamond" && (
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.border, marginBottom: 6 }} />
        )}
        {editing ? (
          <input
            ref={inputRef}
            value={editVal}
            onChange={e => setEditVal(e.target.value)}
            onBlur={onBlur}
            onKeyDown={(e: RKE<HTMLInputElement>) => { if (e.key === "Enter") onBlur() }}
            style={{
              background: "transparent", border: "none", outline: "none",
              fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600,
              color: t.text, width: "100%", padding: 0, textAlign: "center",
            }}
          />
        ) : (
          <p style={{
            fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600,
            color: t.text, margin: 0, lineHeight: 1.3,
            textAlign: shape === "diamond" ? "center" : "left",
          }}>
            {label || "..."}
          </p>
        )}
        {note && !editing && (
          <p style={{
            fontSize: 10, color: t.text, opacity: 0.55,
            marginTop: 4, lineHeight: 1.4,
            textAlign: shape === "diamond" ? "center" : "left",
          }}>{note}</p>
        )}
      </div>
    </div>
  )
}

// ─── Custom Node ──────────────────────────────────────────
function MindNode({ id, data, selected }: NodeProps) {
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState(data.label as string)
  const inputRef = useRef<HTMLInputElement>(null)
  const theme = getTheme(data.theme as string)

  const onEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditing(true)
    setEditVal(data.label as string)
    setTimeout(() => inputRef.current?.focus(), 30)
  }

  const onBlur = () => {
    setEditing(false)
    ;(data.onLabelChange as any)?.(id, editVal)
  }

  const hs = {
    background: "transparent", border: "none", width: 10, height: 10, zIndex: 5
  }

  return (
    <div style={{ position: "relative" }}>
      <Handle type="target" position={Position.Top}    style={hs} />
      <Handle type="target" position={Position.Left}   style={hs} />
      <Handle type="target" position={Position.Bottom} style={hs} />
      <Handle type="target" position={Position.Right}  style={hs} />

      <NodeShape
        shape={data.shape} theme={data.theme} label={data.label}
        note={data.note} isRoot={data.isRoot} selected={selected}
        editing={editing} onEdit={onEdit} inputRef={inputRef}
        editVal={editVal} setEditVal={setEditVal} onBlur={onBlur}
      />

      <Handle type="source" position={Position.Right}  id="r" style={{ ...hs, right: -5 }} />
      <Handle type="source" position={Position.Bottom} id="b" style={{ ...hs, bottom: -5 }} />
      <Handle type="source" position={Position.Left}   id="l" style={{ ...hs, left: -5 }} />
      <Handle type="source" position={Position.Top}    id="t" style={{ ...hs, top: -5 }} />

      {/* + child button */}
      <button
        className="mind-add-btn"
        onMouseDown={e => { e.stopPropagation(); (data.onAddChild as any)?.(id) }}
        title="Дэд node нэмэх (Tab)"
        style={{
          position: "absolute", right: -15, top: "50%", transform: "translateY(-50%)",
          width: 24, height: 24, borderRadius: "50%",
          background: theme.border, color: "#fff", border: "2.5px solid #fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 15, fontWeight: 700, cursor: "pointer",
          boxShadow: `0 2px 8px ${theme.line}77`,
          opacity: 0, transition: "opacity 0.15s, transform 0.15s",
          zIndex: 10, lineHeight: 1,
        }}
      >+</button>
    </div>
  )
}

const nodeTypes: NodeTypes = { mind: MindNode }

// ─── Context Menu ─────────────────────────────────────────
function ContextMenu({
  x, y, nodeId, edgeId, onClose, onDelete, onDuplicate, onAddChild, onEdit
}: any) {
  return (
    <div
      style={{ position: "fixed", left: x, top: y, zIndex: 9999 }}
      onMouseLeave={onClose}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden py-1 w-48">
        {nodeId && (
          <>
            <button onClick={() => { onAddChild(nodeId); onClose() }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
              <Plus className="h-3.5 w-3.5 text-indigo-500" /> Дэд node нэмэх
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
          </>
        )}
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

// ─── Main Canvas ──────────────────────────────────────────
function MindCanvas({
  boardId, boardName, onBoardUpdate
}: {
  boardId: string | null
  boardName: string
  onBoardUpdate: (nodes: Node[], edges: Edge[]) => void
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; nodeId?: string; edgeId?: string } | null>(null)
  const [edgeType, setEdgeType] = useState("default")
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const history = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const histIdx = useRef(-1)
  const { fitView } = useReactFlow()

  // ── History ──
  const pushHistory = useCallback((ns: Node[], es: Edge[]) => {
    const clean = (arr: any[]) => arr.map(x => ({
      ...x, data: { ...x.data, onAddChild: undefined, onLabelChange: undefined }
    }))
    history.current = history.current.slice(0, histIdx.current + 1)
    history.current.push({ nodes: clean(ns), edges: es })
    if (history.current.length > 60) history.current.shift()
    histIdx.current = history.current.length - 1
  }, [])

  const undo = useCallback(() => {
    if (histIdx.current <= 0) return
    histIdx.current--
    const snap = history.current[histIdx.current]
    setNodes(attachCallbacks(snap.nodes))
    setEdges(snap.edges)
  }, [])

  const redo = useCallback(() => {
    if (histIdx.current >= history.current.length - 1) return
    histIdx.current++
    const snap = history.current[histIdx.current]
    setNodes(attachCallbacks(snap.nodes))
    setEdges(snap.edges)
  }, [])

  // ── Callbacks attached to node data ──
  const addChildFn = useCallback((parentId: string) => {
    setNodes(prev => {
      const parent = prev.find(n => n.id === parentId)
      if (!parent) return prev
      const childId = newId()
      const themeId = (parent.data?.theme as string) ?? "indigo"
      const shape = (parent.data?.shape as string) ?? "card"
      const pos = {
        x: parent.position.x + 220,
        y: parent.position.y + (Math.random() - 0.5) * 160,
      }
      const childNode: Node = {
        id: childId, type: "mind", position: pos,
        data: makeData(childId, "Шинэ", themeId, shape, false),
      }
      const newEdge: Edge = {
        id: `e_${parentId}_${childId}`,
        source: parentId, target: childId,
        type: edgeType,
        style: { stroke: getTheme(themeId).line, strokeWidth: 2.5 },
        animated: false,
      }
      const updated = [...prev, childNode]
      setEdges(es => {
        const updEs = [...es, newEdge]
        pushHistory(updated, updEs)
        autoSave(updated, updEs)
        return updEs
      })
      return updated
    })
  }, [edgeType])

  const labelChangeFn = useCallback((nid: string, val: string) => {
    setNodes(prev => {
      const updated = prev.map(n => n.id === nid ? { ...n, data: { ...n.data, label: val } } : n)
      setEdges(es => { pushHistory(updated, es); autoSave(updated, es); return es })
      return updated
    })
  }, [])

  function makeData(id: string, label: string, theme: string, shape: string, isRoot: boolean) {
    return {
      label, theme, shape, isRoot, note: "",
      onAddChild: (pid: string) => addChildFn(pid),
      onLabelChange: (nid: string, val: string) => labelChangeFn(nid, val),
    }
  }

  const attachCallbacks = (ns: Node[]): Node[] =>
    ns.map(n => ({
      ...n, data: {
        ...n.data,
        onAddChild: (pid: string) => addChildFn(pid),
        onLabelChange: (nid: string, val: string) => labelChangeFn(nid, val),
      }
    }))

  // ── Load board ──
  useEffect(() => {
    if (!boardId) { setNodes([]); setEdges([]); setLoading(false); return }
    setLoading(true)
    fetch(`/api/admin/personal/flow?id=${boardId}`, { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        const ns = attachCallbacks(d.board?.nodes ?? [])
        const es = d.board?.edges ?? []
        setNodes(ns); setEdges(es)
        pushHistory(ns, es)
        setTimeout(() => fitView({ padding: 0.25 }), 100)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [boardId])

  // ── Auto-save ──
  const autoSave = useCallback((ns: Node[], es: Edge[]) => {
    if (!boardId) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      fetch("/api/admin/personal/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: boardId,
          nodes: ns.map(n => ({ ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined } })),
          edges: es,
        }),
      }).then(() => onBoardUpdate(ns, es))
    }, 1500)
  }, [boardId])

  const handleSave = async () => {
    if (!boardId) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaving(true)
    await fetch("/api/admin/personal/flow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        id: boardId,
        nodes: nodes.map(n => ({ ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined } })),
        edges,
      }),
    })
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  // ── Connect ──
  const onConnect = useCallback((params: Connection) => {
    const src = nodes.find(n => n.id === params.source)
    const themeId = (src?.data?.theme as string) ?? "indigo"
    const newEdge: Edge = {
      id: `e_${params.source}_${params.target}_${Date.now()}`,
      source: params.source!, target: params.target!,
      type: edgeType,
      style: { stroke: getTheme(themeId).line, strokeWidth: 2.5 },
    }
    setEdges(es => {
      const updated = addEdge(newEdge, es)
      pushHistory(nodes, updated); autoSave(nodes, updated)
      return updated
    })
  }, [nodes, edgeType])

  // ── Add root node ──
  const addRootNode = () => {
    const id = newId()
    const themeId = THEMES[Math.floor(Math.random() * THEMES.length)].id
    const node: Node = {
      id, type: "mind",
      position: { x: 200 + Math.random() * 300, y: 200 + Math.random() * 200 },
      data: makeData(id, "Шинэ санаа", themeId, "card", true),
    }
    const updated = [...nodes, node]
    setNodes(updated)
    pushHistory(updated, edges)
    autoSave(updated, edges)
  }

  // ── Auto layout (radial tree) ──
  const autoLayout = () => {
    const roots = nodes.filter(n => !edges.some(e => e.target === n.id))
    if (roots.length === 0) return

    const childMap: Record<string, string[]> = {}
    edges.forEach(e => {
      if (!childMap[e.source]) childMap[e.source] = []
      childMap[e.source].push(e.target)
    })

    const positioned: Record<string, { x: number; y: number }> = {}
    let rootY = 80

    const layout = (nid: string, x: number, y: number, level: number) => {
      positioned[nid] = { x, y }
      const children = childMap[nid] ?? []
      let cy = y - ((children.length - 1) * 100) / 2
      children.forEach(cid => {
        layout(cid, x + 240, cy, level + 1)
        cy += 100
      })
    }

    roots.forEach(r => { layout(r.id, 80, rootY, 0); rootY += 400 })

    const updated = nodes.map(n => positioned[n.id]
      ? { ...n, position: positioned[n.id] }
      : n
    )
    setNodes(attachCallbacks(updated))
    pushHistory(updated, edges)
    autoSave(updated, edges)
    setTimeout(() => fitView({ padding: 0.25 }), 100)
  }

  // ── Duplicate node ──
  const duplicateNode = (nid: string) => {
    const src = nodes.find(n => n.id === nid)
    if (!src) return
    const newNid = newId()
    const dup: Node = {
      ...src, id: newNid,
      position: { x: src.position.x + 40, y: src.position.y + 40 },
      data: { ...src.data, onAddChild: (pid: string) => addChildFn(pid), onLabelChange: (nid2: string, v: string) => labelChangeFn(nid2, v) },
    }
    const updated = [...nodes, dup]
    setNodes(updated)
    pushHistory(updated, edges)
    autoSave(updated, edges)
  }

  // ── Delete ──
  const deleteItem = (nid: string | null, eid: string | null) => {
    let ns = nodes, es = edges
    if (nid) {
      ns = nodes.filter(n => n.id !== nid)
      es = edges.filter(e => e.source !== nid && e.target !== nid)
    }
    if (eid) es = edges.filter(e => e.id !== eid)
    setNodes(ns); setEdges(es)
    pushHistory(ns, es); autoSave(ns, es)
    setSelectedNode(null); setSelectedEdgeId(null)
  }

  const deleteSelected = () => {
    const selNodeIds = new Set(nodes.filter(n => n.selected).map(n => n.id))
    const ns = nodes.filter(n => !n.selected)
    const es = edges.filter(e => !e.selected && !selNodeIds.has(e.source) && !selNodeIds.has(e.target))
    setNodes(ns); setEdges(es)
    pushHistory(ns, es); autoSave(ns, es)
  }

  // ── Selection sync ──
  const onSelectionChange = useCallback(({ nodes: sn, edges: se }: any) => {
    setSelectedNode(sn?.[0] ?? null)
    setSelectedEdgeId(se?.[0]?.id ?? null)
  }, [])

  // ── Update selected node prop ──
  const updateNode = (prop: string, val: any) => {
    if (!selectedNode) return
    const updated = nodes.map(n => n.id === selectedNode.id
      ? { ...n, data: { ...n.data, [prop]: val } }
      : n
    )
    setNodes(updated)
    setSelectedNode(prev => prev ? { ...prev, data: { ...prev.data, [prop]: val } } : null)
    pushHistory(updated, edges)
    autoSave(updated, edges)
  }

  const updateEdge = (prop: string, val: any) => {
    if (!selectedEdgeId) return
    const updated = edges.map(e => e.id === selectedEdgeId ? { ...e, [prop]: val } : e)
    setEdges(updated)
    pushHistory(nodes, updated)
    autoSave(nodes, updated)
  }

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); undo() }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) { e.preventDefault(); redo() }
      if (e.key === "Tab" && selectedNode) { e.preventDefault(); addChildFn(selectedNode.id) }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [undo, redo, selectedNode])

  const hasSelected = nodes.some(n => n.selected) || edges.some(e => e.selected)

  if (!boardId) {
    return (
      <div className="flex items-center justify-center h-full flex-col gap-3 text-gray-400">
        <FolderOpen className="h-12 w-12 opacity-30" />
        <p className="text-base font-medium">Зүүн талаас зураглал сонгоно уу</p>
        <p className="text-sm opacity-70">Эсвэл шинэ зураглал үүсгэнэ үү</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-gray-100 flex-shrink-0">
        {/* Undo/Redo */}
        <div className="flex gap-1 mr-1">
          <button onClick={undo} title="Буцаах (Ctrl+Z)"
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
            <Undo2 className="h-4 w-4" />
          </button>
          <button onClick={redo} title="Дахин хийх (Ctrl+Y)"
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        <div className="h-5 w-px bg-gray-200" />

        {/* Edge type */}
        <div className="flex gap-1">
          {EDGE_TYPES.map(et => (
            <button key={et.id} onClick={() => setEdgeType(et.id)}
              title={et.label}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                edgeType === et.id ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"
              }`}>
              {et.label}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-gray-200" />

        {/* Actions */}
        <button onClick={autoLayout} title="Автомат байршуулах"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
          <LayoutGrid className="h-3.5 w-3.5" /> Auto layout
        </button>

        <button onClick={() => fitView({ padding: 0.25 })}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
          <AlignCenter className="h-3.5 w-3.5" /> Fit
        </button>

        {hasSelected && (
          <>
            <div className="h-5 w-px bg-gray-200" />
            <button onClick={deleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors">
              <Trash2 className="h-3.5 w-3.5" /> Устгах
            </button>
          </>
        )}

        <div className="flex-1" />

        <button onClick={addRootNode}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-medium transition-colors">
          <Plus className="h-3.5 w-3.5" /> Санаа нэмэх
        </button>

        <button onClick={handleSave} disabled={saving}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${
            saved ? "bg-emerald-500 text-white" : "bg-gray-900 hover:bg-gray-700 text-white"
          }`}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : saved ? <CheckCircle2 className="h-3.5 w-3.5" />
            : <Save className="h-3.5 w-3.5" />}
          {saved ? "Хадгалагдлаа!" : "Хадгалах"}
        </button>
      </div>

      {/* Canvas + right panel */}
      <div className="flex flex-1 min-h-0">
        {/* ReactFlow */}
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
              onSelectionChange={onSelectionChange}
              onNodeContextMenu={(e, node) => {
                e.preventDefault()
                setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: node.id })
              }}
              onEdgeContextMenu={(e, edge) => {
                e.preventDefault()
                setCtxMenu({ x: e.clientX, y: e.clientY, edgeId: edge.id })
              }}
              onPaneClick={() => { setCtxMenu(null); setSelectedNode(null); setSelectedEdgeId(null) }}
              fitView fitViewOptions={{ padding: 0.25 }}
              minZoom={0.1} maxZoom={3}
              deleteKeyCode="Delete"
              connectionMode={ConnectionMode.Loose}
              style={{ background: "#f8fafc" }}
            >
              <Background color="#e2e8f0" gap={24} size={1} />
              <Controls style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 16, boxShadow: "0 2px 10px rgba(0,0,0,0.07)" }} />
              <MiniMap
                nodeColor={n => getTheme((n.data?.theme as string) ?? "indigo").line}
                style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 16 }}
                zoomable pannable
              />

              {nodes.length === 0 && !loading && (
                <Panel position="top-center">
                  <div className="bg-white rounded-3xl px-8 py-6 shadow-sm border border-gray-100 text-center mt-24">
                    <Brain className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-gray-500 mb-1">Node нэмж эхлүүлцгээе</p>
                    <p className="text-xs text-gray-400">Toolbar-ийн "Санаа нэмэх" эсвэл доорх товчийг дарна уу</p>
                    <button onClick={addRootNode}
                      className="mt-4 px-5 py-2 bg-indigo-600 text-white rounded-2xl text-sm font-medium hover:bg-indigo-500 transition-colors">
                      <Plus className="h-4 w-4 inline mr-1" /> Эхний node үүсгэх
                    </button>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          )}

          {/* Hint bar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/90 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm border border-gray-100 text-xs text-gray-400 pointer-events-none">
            <span>✦ Node hover → <b className="text-gray-500">+</b> дэд нэмэх</span>
            <span>✦ <b className="text-gray-500">Tab</b> → child</span>
            <span>✦ Давхар дарж засах</span>
            <span>✦ <b className="text-gray-500">Delete</b> устгах</span>
            <span>✦ <b className="text-gray-500">Ctrl+Z</b> буцаах</span>
          </div>
        </div>

        {/* Right Properties Panel */}
        {(selectedNode || selectedEdgeId) && (
          <div className="w-64 bg-white border-l border-gray-100 flex flex-col overflow-y-auto flex-shrink-0">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-semibold text-gray-700">
                  {selectedNode ? "Node тохиргоо" : "Холболт"}
                </span>
              </div>
              <button onClick={() => { setSelectedNode(null); setSelectedEdgeId(null) }}
                className="text-gray-300 hover:text-gray-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedNode && (
              <div className="p-4 space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Гарчиг</label>
                  <input
                    type="text"
                    defaultValue={selectedNode.data.label as string}
                    onBlur={e => updateNode("label", e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                {/* Note */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Тэмдэглэл</label>
                  <textarea
                    defaultValue={selectedNode.data.note as string}
                    onBlur={e => updateNode("note", e.target.value)}
                    rows={2}
                    placeholder="Нэмэлт тайлбар..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  />
                </div>

                {/* Shape */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Хэлбэр</label>
                  <div className="grid grid-cols-5 gap-1">
                    {SHAPES.map(s => (
                      <button key={s.id} onClick={() => updateNode("shape", s.id)}
                        title={s.label}
                        className={`py-1.5 rounded-lg text-base transition-colors border ${
                          (selectedNode.data.shape ?? "card") === s.id
                            ? "bg-gray-900 text-white border-gray-900"
                            : "border-gray-200 hover:bg-gray-50 text-gray-600"
                        }`}>
                        {s.icon}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Theme */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-2">Өнгө</label>
                  <div className="flex flex-wrap gap-2">
                    {THEMES.map(t => (
                      <button key={t.id} onClick={() => updateNode("theme", t.id)}
                        title={t.name}
                        style={{
                          width: 28, height: 28, borderRadius: "50%", background: t.line,
                          border: (selectedNode.data.theme ?? "indigo") === t.id
                            ? `3px solid white` : "3px solid transparent",
                          outline: (selectedNode.data.theme ?? "indigo") === t.id
                            ? `2px solid ${t.line}` : "none",
                          cursor: "pointer",
                          transform: (selectedNode.data.theme ?? "indigo") === t.id ? "scale(1.2)" : "scale(1)",
                          transition: "all 0.15s",
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Root toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">Үндсэн node</span>
                  <button
                    onClick={() => updateNode("isRoot", !(selectedNode.data.isRoot as boolean))}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      selectedNode.data.isRoot ? "bg-indigo-500" : "bg-gray-200"
                    }`}>
                    <div className={`absolute top-0.5 h-4 w-4 bg-white rounded-full shadow transition-transform ${
                      selectedNode.data.isRoot ? "translate-x-5" : "translate-x-0.5"
                    }`} />
                  </button>
                </div>

                <div className="border-t border-gray-100 pt-3 space-y-1.5">
                  <button onClick={() => duplicateNode(selectedNode.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                    <Copy className="h-3.5 w-3.5 text-sky-500" /> Хуулах
                  </button>
                  <button onClick={() => addChildFn(selectedNode.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                    <Plus className="h-3.5 w-3.5 text-indigo-500" /> Дэд node нэмэх
                  </button>
                  <button onClick={() => deleteItem(selectedNode.id, null)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" /> Устгах
                  </button>
                </div>
              </div>
            )}

            {selectedEdgeId && !selectedNode && (
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Шугамын төрөл</label>
                  <div className="flex flex-col gap-1">
                    {EDGE_TYPES.map(et => (
                      <button key={et.id}
                        onClick={() => updateEdge("type", et.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                          edges.find(e => e.id === selectedEdgeId)?.type === et.id
                            ? "bg-gray-900 text-white"
                            : "text-gray-600 hover:bg-gray-50"
                        }`}>
                        {et.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Шошго</label>
                  <input
                    type="text"
                    defaultValue={edges.find(e => e.id === selectedEdgeId)?.label as string ?? ""}
                    onBlur={e => updateEdge("label", e.target.value)}
                    placeholder="Холболтын нэр..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div className="border-t border-gray-100 pt-3">
                  <button onClick={() => deleteItem(null, selectedEdgeId)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" /> Холболт устгах
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Context menu */}
      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x} y={ctxMenu.y}
          nodeId={ctxMenu.nodeId} edgeId={ctxMenu.edgeId}
          onClose={() => setCtxMenu(null)}
          onDelete={deleteItem}
          onDuplicate={duplicateNode}
          onAddChild={addChildFn}
          onEdit={() => {}}
        />
      )}

      <style>{`
        .react-flow__node:hover .mind-add-btn { opacity: 1 !important; }
        .react-flow__node-mind .react-flow__handle { opacity: 0; transition: opacity 0.15s; }
        .react-flow__node-mind:hover .react-flow__handle { opacity: 0.7; }
        .react-flow__node-mind.selected .react-flow__handle { opacity: 1; }
        .react-flow__controls button { border-radius: 10px !important; }
        .react-flow__edge.selected .react-flow__edge-path { stroke-width: 3.5 !important; filter: drop-shadow(0 0 4px rgba(0,0,0,0.2)); }
      `}</style>
    </div>
  )
}

// ─── Sidebar (board list) ─────────────────────────────────
function BoardSidebar({
  boards, activeBoardId, onSelect, onCreate, onDelete, onRename, loading
}: {
  boards: BoardInfo[]
  activeBoardId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
  onRename: (id: string, name: string) => void
  loading: boolean
}) {
  const [search, setSearch] = useState("")
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState("")

  const filtered = boards.filter(b => b.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="w-56 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-gray-400" />
            <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Зураглалууд</span>
          </div>
          <button onClick={onCreate}
            className="p-1 rounded-lg hover:bg-indigo-50 text-indigo-500 transition-colors" title="Шинэ зураглал">
            <FilePlus className="h-4 w-4" />
          </button>
        </div>
        {/* Search */}
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-gray-300 absolute left-2.5 top-2" />
          <input
            type="text" placeholder="Хайх..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-gray-50"
          />
        </div>
      </div>

      {/* Board list */}
      <div className="flex-1 overflow-y-auto py-2">
        {loading ? (
          <div className="flex items-center justify-center py-8 text-gray-300">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs text-gray-300">Зураглал байхгүй</p>
          </div>
        ) : filtered.map(b => (
          <div key={b._id}
            className={`group mx-2 mb-0.5 rounded-xl transition-colors ${
              activeBoardId === b._id ? "bg-indigo-50" : "hover:bg-gray-50"
            }`}
          >
            {renamingId === b._id ? (
              <div className="px-3 py-2">
                <input
                  autoFocus value={renameVal}
                  onChange={e => setRenameVal(e.target.value)}
                  onBlur={() => { onRename(b._id, renameVal); setRenamingId(null) }}
                  onKeyDown={e => {
                    if (e.key === "Enter") { onRename(b._id, renameVal); setRenamingId(null) }
                    if (e.key === "Escape") setRenamingId(null)
                  }}
                  className="w-full text-xs border border-indigo-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            ) : (
              <button className="w-full text-left px-3 py-2.5" onClick={() => onSelect(b._id)}>
                <div className="flex items-start justify-between gap-1">
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-medium truncate ${
                      activeBoardId === b._id ? "text-indigo-700" : "text-gray-700"
                    }`}>{b.name}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {b.nodeCount} node · {b.updatedAt ? new Date(b.updatedAt).toLocaleDateString("mn-MN") : "—"}
                    </p>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={e => { e.stopPropagation(); setRenamingId(b._id); setRenameVal(b.name) }}
                      className="p-1 rounded hover:bg-white text-gray-400 hover:text-gray-600">
                      <Pencil className="h-2.5 w-2.5" />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); if (confirm(`"${b.name}" устгах уу?`)) onDelete(b._id) }}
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

      {/* Footer */}
      <div className="p-3 border-t border-gray-100">
        <button onClick={onCreate}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Шинэ зураглал
        </button>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────
function FlowPageInner() {
  const [boards, setBoards] = useState<BoardInfo[]>([])
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null)
  const [activeBoardName, setActiveBoardName] = useState("")
  const [boardsLoading, setBoardsLoading] = useState(true)
  const [leftOpen, setLeftOpen] = useState(true)

  const fetchBoards = async () => {
    const r = await fetch("/api/admin/personal/flow", { credentials: "include" })
    const d = await r.json()
    const list: BoardInfo[] = d.boards ?? []
    setBoards(list)
    setBoardsLoading(false)
    if (!activeBoardId && list.length > 0) {
      setActiveBoardId(list[0]._id)
      setActiveBoardName(list[0].name)
    }
  }

  useEffect(() => { fetchBoards() }, [])

  const handleSelect = (id: string) => {
    const b = boards.find(b => b._id === id)
    setActiveBoardId(id)
    setActiveBoardName(b?.name ?? "")
  }

  const handleCreate = async () => {
    const r = await fetch("/api/admin/personal/flow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: "Шинэ зураглал", nodes: [], edges: [] }),
    })
    const d = await r.json()
    await fetchBoards()
    setActiveBoardId(d.id)
    setActiveBoardName("Шинэ зураглал")
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/admin/personal/flow", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id }),
    })
    if (activeBoardId === id) setActiveBoardId(null)
    await fetchBoards()
  }

  const handleRename = async (id: string, name: string) => {
    await fetch("/api/admin/personal/flow", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id, name }),
    })
    setBoards(prev => prev.map(b => b._id === id ? { ...b, name } : b))
    if (activeBoardId === id) setActiveBoardName(name)
  }

  const handleBoardUpdate = async (nodes: Node[], edges: Edge[]) => {
    setBoards(prev => prev.map(b =>
      b._id === activeBoardId ? { ...b, nodeCount: nodes.length, updatedAt: new Date().toISOString() } : b
    ))
  }

  return (
    <div style={{ height: "100vh" }} className="flex flex-col bg-gray-50">
      {/* Top header */}
      <div className="bg-gradient-to-r from-[#1a1f36] to-[#23294a] px-5 py-3 flex items-center gap-3 flex-shrink-0 border-b border-white/5">
        <Link href="/admin/personal"
          className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors mr-1">
          <ChevronLeft className="h-4 w-4" />
        </Link>

        <button onClick={() => setLeftOpen(v => !v)}
          className="p-2 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors" title="Sidebar">
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-violet-400" />
          <span className="text-white font-semibold text-sm">
            {activeBoardName || "Mind Map"}
          </span>
          {activeBoardName && (
            <span className="text-slate-500 text-xs">— Оюун зураглал</span>
          )}
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="hidden md:inline">{boards.length} зураглал</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {leftOpen && (
          <BoardSidebar
            boards={boards}
            activeBoardId={activeBoardId}
            onSelect={handleSelect}
            onCreate={handleCreate}
            onDelete={handleDelete}
            onRename={handleRename}
            loading={boardsLoading}
          />
        )}

        <div className="flex-1 min-w-0">
          <MindCanvas
            boardId={activeBoardId}
            boardName={activeBoardName}
            onBoardUpdate={handleBoardUpdate}
          />
        </div>
      </div>
    </div>
  )
}

export default function FlowPage() {
  return (
    <ReactFlowProvider>
      <FlowPageInner />
    </ReactFlowProvider>
  )
}
