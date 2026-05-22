"use client"

import {
  useState, useCallback, useEffect, useRef,
} from "react"
import Link from "next/link"
import {
  ReactFlow, Background, Controls, MiniMap, addEdge,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  type Node, type Edge, type Connection, type NodeTypes,
  Handle, Position, Panel, ConnectionMode,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  ChevronLeft, Plus, Save, Trash2, Brain, CheckCircle2, Loader2,
  LayoutGrid, Undo2, Redo2, AlignCenter, Settings2, X,
  Pencil, Copy, Layers, FilePlus, Search,
} from "lucide-react"

// ─── Themes ──────────────────────────────────────────────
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
  { id: "default",    label: "Муруй" },
  { id: "straight",   label: "Шулуун" },
  { id: "smoothstep", label: "Шатлал" },
  { id: "step",       label: "Алхам" },
]

let uid = Date.now()
const newId = () => `n_${++uid}`

type BoardInfo = { _id: string; name: string; nodeCount: number; updatedAt: string }

// ─── Custom Node ──────────────────────────────────────────
function MindNode({ id, data, selected }: { id: string; data: any; selected: boolean }) {
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const t = getTheme(data.theme)
  const shape = data.shape ?? "card"
  const isRoot = !!data.isRoot

  const startEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditVal(data.label ?? "")
    setEditing(true)
    setTimeout(() => inputRef.current?.focus(), 30)
  }

  const endEdit = () => {
    setEditing(false)
    data.onLabelChange?.(id, editVal)
  }

  const borderRadius =
    shape === "bubble" || shape === "pill" ? 999 :
    shape === "box" ? 6 :
    isRoot ? 20 : 14

  const hs = { background: "transparent", border: "none", width: 10, height: 10, zIndex: 5 }

  return (
    <div style={{ position: "relative" }}>
      <Handle type="target" position={Position.Top}    style={hs} />
      <Handle type="target" position={Position.Left}   style={hs} />
      <Handle type="target" position={Position.Bottom} style={hs} />
      <Handle type="target" position={Position.Right}  style={hs} />

      {/* Card */}
      <div
        onDoubleClick={startEdit}
        style={{
          background: t.bg,
          border: `${selected ? 2.5 : isRoot ? 2 : 1.5}px solid ${t.border}`,
          borderRadius,
          padding: shape === "bubble" || shape === "pill"
            ? (isRoot ? "14px 28px" : "10px 22px")
            : (isRoot ? "14px 18px" : "10px 14px"),
          minWidth: isRoot ? 150 : 110,
          maxWidth: 230,
          boxShadow: selected
            ? `0 0 0 3px ${t.line}44, 0 6px 20px ${t.line}33`
            : isRoot ? `0 4px 20px ${t.line}44` : `0 2px 10px rgba(0,0,0,0.07)`,
          cursor: "default",
          userSelect: "none" as const,
          transition: "box-shadow 0.15s",
        }}
      >
        {isRoot && (
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.border, marginBottom: 6 }} />
        )}
        {editing ? (
          <input
            ref={inputRef}
            value={editVal}
            onChange={e => setEditVal(e.target.value)}
            onBlur={endEdit}
            onKeyDown={e => e.key === "Enter" && endEdit()}
            style={{
              background: "transparent", border: "none", outline: "none",
              fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600,
              color: t.text, width: "100%", padding: 0,
            }}
          />
        ) : (
          <p style={{ fontSize: isRoot ? 14 : 12, fontWeight: isRoot ? 800 : 600, color: t.text, margin: 0, lineHeight: 1.3 }}>
            {data.label || "..."}
          </p>
        )}
        {data.note && !editing && (
          <p style={{ fontSize: 10, color: t.text, opacity: 0.55, marginTop: 4, lineHeight: 1.4 }}>
            {data.note}
          </p>
        )}
      </div>

      <Handle type="source" position={Position.Right}  id="r" style={{ ...hs, right: -5 }} />
      <Handle type="source" position={Position.Bottom} id="b" style={{ ...hs, bottom: -5 }} />
      <Handle type="source" position={Position.Left}   id="l" style={{ ...hs, left: -5 }} />
      <Handle type="source" position={Position.Top}    id="t" style={{ ...hs, top: -5 }} />

      {/* + button */}
      <button
        className="mind-add-btn"
        onMouseDown={e => { e.stopPropagation(); data.onAddChild?.(id) }}
        title="Дэд node (Tab)"
        style={{
          position: "absolute", right: -15, top: "50%", transform: "translateY(-50%)",
          width: 24, height: 24, borderRadius: "50%",
          background: t.border, color: "#fff", border: "2.5px solid #fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, fontWeight: 700, cursor: "pointer",
          boxShadow: `0 2px 8px ${t.line}77`,
          opacity: 0, transition: "opacity 0.15s",
          zIndex: 20, lineHeight: 1, padding: 0,
        }}
      >+</button>
    </div>
  )
}

const nodeTypes: NodeTypes = { mind: MindNode }

// ─── Context Menu ──────────────────────────────────────────
function CtxMenu({ x, y, nodeId, edgeId, onClose, onDelete, onDuplicate, onAddChild }: any) {
  return (
    <div style={{ position: "fixed", left: x, top: y, zIndex: 9999 }} onMouseLeave={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden py-1 w-44">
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

// ─── Canvas ───────────────────────────────────────────────
function MindCanvas({ boardId, onBoardUpdate }: { boardId: string | null; onBoardUpdate: (n: Node[], e: Edge[]) => void }) {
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
  const edgeStyleRef = useRef(edgeStyle)
  useEffect(() => { edgeStyleRef.current = edgeStyle }, [edgeStyle])

  // ── Clean data for save (remove functions) ──
  const cleanNodes = (ns: Node[]) => ns.map(n => ({
    ...n, data: { ...n.data, onAddChild: undefined, onLabelChange: undefined }
  }))

  // ── History ──
  const pushHist = (ns: Node[], es: Edge[]) => {
    hist.current = hist.current.slice(0, histIdx.current + 1)
    hist.current.push({ nodes: cleanNodes(ns), edges: es })
    if (hist.current.length > 60) hist.current.shift(); else histIdx.current++
  }

  const undo = () => {
    if (histIdx.current <= 0) return
    histIdx.current--
    const s = hist.current[histIdx.current]
    setNodes(wire(s.nodes)); setEdges(s.edges)
  }
  const redo = () => {
    if (histIdx.current >= hist.current.length - 1) return
    histIdx.current++
    const s = hist.current[histIdx.current]
    setNodes(wire(s.nodes)); setEdges(s.edges)
  }

  // ── Wire callbacks to nodes ──
  const wire = useCallback((ns: Node[]): Node[] =>
    ns.map(n => ({ ...n, data: { ...n.data, onAddChild: addChild, onLabelChange: labelChange } }))
  , [])

  // ── Auto-save ──
  const autoSave = useCallback((ns: Node[], es: Edge[]) => {
    if (!boardId) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      fetch("/api/admin/personal/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: boardId, nodes: cleanNodes(ns), edges: es }),
      }).then(() => onBoardUpdate(ns, es))
    }, 1500)
  }, [boardId])

  // ── Label change ──
  const labelChange = useCallback((nid: string, val: string) => {
    setNodes(prev => {
      const updated = prev.map(n => n.id === nid ? { ...n, data: { ...n.data, label: val } } : n)
      setSelNode(s => s?.id === nid ? { ...s, data: { ...s.data, label: val } } : s)
      pushHist(updated, [])
      autoSave(updated, [])
      return updated
    })
  }, [autoSave])

  // ── Add child ──
  const addChild = useCallback((parentId: string) => {
    setNodes(prev => {
      const parent = prev.find(n => n.id === parentId)
      if (!parent) return prev
      const childId = newId()
      const themeId = (parent.data?.theme as string) ?? "indigo"
      const child: Node = {
        id: childId, type: "mind",
        position: { x: parent.position.x + 220, y: parent.position.y + (Math.random() - 0.5) * 140 },
        data: { label: "Шинэ", theme: themeId, shape: parent.data?.shape ?? "card", isRoot: false,
          onAddChild: addChild, onLabelChange: labelChange },
      }
      const edge: Edge = {
        id: `e_${parentId}_${childId}`, source: parentId, target: childId,
        type: edgeStyleRef.current,
        style: { stroke: getTheme(themeId).line, strokeWidth: 2.5 },
      }
      const updNodes = [...prev, child]
      setEdges(es => {
        const updEdges = [...es, edge]
        pushHist(updNodes, updEdges)
        autoSave(updNodes, updEdges)
        return updEdges
      })
      return updNodes
    })
  }, [autoSave, labelChange])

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
      .finally(() => setLoading(false))
  }, [boardId])

  // ── Keyboard ──
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); undo() }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.shiftKey && e.key === "Z"))) { e.preventDefault(); redo() }
      if (e.key === "Tab") {
        e.preventDefault()
        setSelNode(s => { if (s) addChild(s.id); return s })
      }
    }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [addChild])

  // ── Connect ──
  const onConnect = useCallback((p: Connection) => {
    if (!p.source || !p.target) return
    setNodes(prev => {
      const src = prev.find(n => n.id === p.source)
      const themeId = (src?.data?.theme as string) ?? "indigo"
      const edge: Edge = {
        id: `e_${p.source}_${p.target}_${Date.now()}`,
        source: p.source!, target: p.target!,
        type: edgeStyleRef.current,
        style: { stroke: getTheme(themeId).line, strokeWidth: 2.5 },
      }
      setEdges(es => {
        const updated = addEdge(edge, es)
        pushHist(prev, updated); autoSave(prev, updated)
        return updated
      })
      return prev
    })
  }, [autoSave])

  // ── Add root node ──
  const addRoot = () => {
    const id = newId()
    const themeId = THEMES[Math.floor(Math.random() * THEMES.length)].id
    const node: Node = {
      id, type: "mind",
      position: { x: 200 + Math.random() * 300, y: 200 + Math.random() * 200 },
      data: { label: "Шинэ санаа", theme: themeId, shape: "card", isRoot: true,
        onAddChild: addChild, onLabelChange: labelChange },
    }
    setNodes(prev => {
      const updated = [...prev, node]
      pushHist(updated, []); autoSave(updated, [])
      return updated
    })
  }

  // ── Auto layout ──
  const autoLayout = () => {
    setNodes(prev => {
      setEdges(es => {
        const childMap: Record<string, string[]> = {}
        es.forEach(e => { if (!childMap[e.source]) childMap[e.source] = []; childMap[e.source].push(e.target) })
        const roots = prev.filter(n => !es.some(e => e.target === n.id))
        const pos: Record<string, { x: number; y: number }> = {}
        let ry = 80
        const lay = (nid: string, x: number, y: number) => {
          pos[nid] = { x, y }
          const ch = childMap[nid] ?? []
          let cy = y - ((ch.length - 1) * 100) / 2
          ch.forEach(c => { lay(c, x + 240, cy); cy += 100 })
        }
        roots.forEach(r => { lay(r.id, 80, ry); ry += 400 })
        const updated = prev.map(n => pos[n.id] ? { ...n, position: pos[n.id] } : n)
        pushHist(updated, es); autoSave(updated, es)
        setTimeout(() => fitView({ padding: 0.25 }), 100)
        return es
      })
      return prev // will be updated by setNodes in setTimeout
    })
    // Re-set nodes after edges read
    setNodes(prev => prev.map(n => ({ ...n })))
  }

  // ── Duplicate ──
  const duplicate = (nid: string) => {
    setNodes(prev => {
      const src = prev.find(n => n.id === nid)
      if (!src) return prev
      const dup: Node = {
        ...src, id: newId(),
        position: { x: src.position.x + 40, y: src.position.y + 40 },
        data: { ...src.data, onAddChild: addChild, onLabelChange: labelChange },
      }
      const updated = [...prev, dup]
      pushHist(updated, []); autoSave(updated, [])
      return updated
    })
  }

  // ── Delete ──
  const deleteItem = (nid: string | null, eid: string | null) => {
    setNodes(prev => {
      const ns = nid ? prev.filter(n => n.id !== nid) : prev
      setEdges(es => {
        const updated = eid ? es.filter(e => e.id !== eid) :
          nid ? es.filter(e => e.source !== nid && e.target !== nid) : es
        pushHist(ns, updated); autoSave(ns, updated)
        return updated
      })
      if (nid) setSelNode(null)
      if (eid) setSelEdgeId(null)
      return ns
    })
  }

  const deleteSelected = () => {
    setNodes(prev => {
      const selIds = new Set(prev.filter(n => n.selected).map(n => n.id))
      const ns = prev.filter(n => !n.selected)
      setEdges(es => {
        const updated = es.filter(e => !e.selected && !selIds.has(e.source) && !selIds.has(e.target))
        pushHist(ns, updated); autoSave(ns, updated)
        return updated
      })
      return ns
    })
  }

  // ── Save ──
  const save = async () => {
    if (!boardId) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaving(true)
    setNodes(prev => {
      setEdges(es => {
        fetch("/api/admin/personal/flow", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ id: boardId, nodes: cleanNodes(prev), edges: es }),
        }).then(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000) })
        return es
      })
      return prev
    })
  }

  // ── Update node prop ──
  const updateNode = (prop: string, val: any) => {
    setNodes(prev => {
      const updated = prev.map(n =>
        n.id === selNode?.id ? { ...n, data: { ...n.data, [prop]: val } } : n
      )
      setSelNode(s => s ? { ...s, data: { ...s.data, [prop]: val } } : s)
      autoSave(updated, [])
      return updated
    })
  }

  const updateEdge = (prop: string, val: any) => {
    setEdges(prev => {
      const updated = prev.map(e => e.id === selEdgeId ? { ...e, [prop]: val } : e)
      autoSave([], updated)
      return updated
    })
  }

  const selChange = useCallback(({ nodes: sn, edges: se }: any) => {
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
      <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-gray-100 flex-shrink-0 flex-wrap">
        <div className="flex gap-1">
          <button onClick={undo} title="Ctrl+Z" className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"><Undo2 className="h-4 w-4" /></button>
          <button onClick={redo} title="Ctrl+Y" className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"><Redo2 className="h-4 w-4" /></button>
        </div>
        <div className="h-5 w-px bg-gray-200" />
        {EDGE_TYPES.map(et => (
          <button key={et.id} onClick={() => setEdgeStyle(et.id)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              edgeStyle === et.id ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}>{et.label}</button>
        ))}
        <div className="h-5 w-px bg-gray-200" />
        <button onClick={autoLayout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100">
          <LayoutGrid className="h-3.5 w-3.5" /> Auto layout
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
        <button onClick={save} disabled={saving}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${saved ? "bg-emerald-500 text-white" : "bg-gray-900 hover:bg-gray-700 text-white"}`}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
          {saved ? "Хадгалагдлаа!" : "Хадгалах"}
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Canvas */}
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
              onSelectionChange={selChange}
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
              <MiniMap nodeColor={n => getTheme((n.data?.theme as string) ?? "indigo").line}
                style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 14 }} zoomable pannable />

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

          {/* Hint */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/90 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm border border-gray-100 text-xs text-gray-400 pointer-events-none whitespace-nowrap">
            <span>Hover → <b className="text-gray-500">+</b> child</span>
            <span><b className="text-gray-500">Tab</b> child</span>
            <span>Давхар дарж засах</span>
            <span><b className="text-gray-500">Del</b> устгах</span>
            <span><b className="text-gray-500">Ctrl+Z</b> буцаах</span>
          </div>
        </div>

        {/* Right panel */}
        {(selNode || selEdgeId) && (
          <div className="w-60 bg-white border-l border-gray-100 flex flex-col overflow-y-auto flex-shrink-0">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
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
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Гарчиг</label>
                  <input key={selNode.id} type="text" defaultValue={selNode.data.label as string}
                    onBlur={e => updateNode("label", e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Тэмдэглэл</label>
                  <textarea key={`note_${selNode.id}`} defaultValue={selNode.data.note as string}
                    onBlur={e => updateNode("note", e.target.value)} rows={2}
                    placeholder="Нэмэлт тайлбар..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Хэлбэр</label>
                  <div className="grid grid-cols-5 gap-1">
                    {SHAPES.map(s => (
                      <button key={s.id} onClick={() => updateNode("shape", s.id)} title={s.label}
                        className={`py-1.5 rounded-lg text-base transition-colors border ${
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
                    {EDGE_TYPES.map(et => (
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
        .react-flow__node:hover .mind-add-btn { opacity: 1 !important; }
        .react-flow__node-mind .react-flow__handle { opacity: 0; transition: opacity 0.15s; }
        .react-flow__node-mind:hover .react-flow__handle,
        .react-flow__node-mind.selected .react-flow__handle { opacity: 0.8; }
        .react-flow__edge.selected .react-flow__edge-path { stroke-width: 4 !important; }
      `}</style>
    </div>
  )
}

// ─── Board sidebar ────────────────────────────────────────
function BoardSidebar({ boards, activeId, onSelect, onCreate, onDelete, onRename, loading }: {
  boards: BoardInfo[]; activeId: string | null
  onSelect: (id: string) => void; onCreate: () => void
  onDelete: (id: string) => void; onRename: (id: string, name: string) => void
  loading: boolean
}) {
  const [search, setSearch] = useState("")
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState("")
  const filtered = boards.filter(b => b.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="w-52 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
      <div className="px-3 pt-3 pb-2 border-b border-gray-100">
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
          <p className="text-center py-6 text-[11px] text-gray-300">Байхгүй</p>
        ) : filtered.map(b => (
          <div key={b._id} className={`group mx-1.5 mb-0.5 rounded-xl transition-colors ${activeId === b._id ? "bg-indigo-50" : "hover:bg-gray-50"}`}>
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

      <div className="p-2.5 border-t border-gray-100">
        <button onClick={onCreate}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors">
          <Plus className="h-3 w-3" /> Шинэ зураглал
        </button>
      </div>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────
function Inner() {
  const [boards, setBoards] = useState<BoardInfo[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeName, setActiveName] = useState("")
  const [boardsLoading, setBoardsLoading] = useState(true)
  const [leftOpen, setLeftOpen] = useState(true)

  const fetchBoards = async () => {
    const r = await fetch("/api/admin/personal/flow", { credentials: "include" })
    const d = await r.json()
    const list: BoardInfo[] = d.boards ?? []
    setBoards(list)
    setBoardsLoading(false)
    if (list.length > 0 && !activeId) {
      setActiveId(list[0]._id); setActiveName(list[0].name)
    }
  }
  useEffect(() => { fetchBoards() }, [])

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
      {/* Top header */}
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
          <MindCanvas boardId={activeId} onBoardUpdate={(ns) => {
            setBoards(prev => prev.map(b => b._id === activeId ? { ...b, nodeCount: ns.length, updatedAt: new Date().toISOString() } : b))
          }} />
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
