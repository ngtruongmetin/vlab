import {
  ArrowLeft,
  ArrowRight,
  FloppyDisk,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Plus,
  TreeStructure,
  Trash,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Link, useLocation, useParams } from "react-router-dom"
import {
  learningApi,
  type KnowledgeEdge,
  type KnowledgeLesson,
  type KnowledgeMap,
  type KnowledgeNode,
} from "../api/learning"
import { useAuth } from "../auth/AuthContext"
import { TeacherShell } from "../components/TeacherShell"

export function KnowledgeMapsPage() {
  const { slug } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const teacherRoute = location.pathname.startsWith("/giao-vien/")
  const canEdit = teacherRoute && user?.role === "teacher"
  const basePath = teacherRoute ? "/giao-vien/so-do-tri-thuc" : "/so-do-tri-thuc"
  const [lessons, setLessons] = useState<KnowledgeLesson[]>([])
  const [map, setMap] = useState<KnowledgeMap | null>(null)
  const [lesson, setLesson] = useState<KnowledgeLesson | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError("")
    setMap(null)
    setLesson(null)

    const load = async () => {
      try {
        const index = canEdit
          ? await learningApi.teacherKnowledgeMaps()
          : await learningApi.knowledgeMaps()
        if (alive) setLessons(index.lessons)
      } catch {
        if (alive) setError("Không thể tải danh sách bài học.")
      }

      if (slug) {
        try {
          const result = canEdit
            ? await learningApi.teacherKnowledgeMap(slug)
            : await learningApi.knowledgeMap(slug)
          if (!alive) return
          setMap(result.map)
          setLesson({ id: result.lesson.id, slug: result.lesson.slug, title: result.lesson.title, summary: "", grade: null })
          setError("")
        } catch {
          if (alive) {
            setError("Không tìm thấy sơ đồ hoặc bạn không có quyền xem bài học này.")
            setMap(null)
          }
        }
      }
      if (alive) setLoading(false)
    }

    void load()
    return () => { alive = false }
  }, [canEdit, slug])

  const selectedLesson = lessons.find((item) => item.slug === slug) || lesson || null
  const filteredLessons = useMemo(
    () => lessons.filter((item) => item.title.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi"))),
    [lessons, query]
  )

  const save = async (nextMap: Pick<KnowledgeMap, "nodes" | "edges">) => {
    if (!canEdit || !selectedLesson?.id) return
    setBusy(true)
    try {
      const result = await learningApi.saveKnowledgeMap(selectedLesson.id, nextMap)
      setMap(result.map)
      toast.success("Đã lưu sơ đồ.")
    } catch {
      toast.error("Không thể lưu sơ đồ.")
    } finally {
      setBusy(false)
    }
  }

  const page = slug ? (
    <main className="knowledge-detail">
      <Link className="back-link" to={basePath}><ArrowLeft size={18} /> Tất cả sơ đồ</Link>
      <header className="knowledge-detail-heading">
        <p className="eyebrow">Sơ đồ tri thức · {selectedLesson?.grade ? `Lớp ${selectedLesson.grade}` : "Ngữ văn"}</p>
        <h1>{selectedLesson?.title || "Sơ đồ bài học"}</h1>
        <p>Mindmap tự sinh từ mục tiêu và đề mục trong bài học.</p>
      </header>
      {loading ? <div className="page-status">Đang tải sơ đồ...</div> : error ? <div className="knowledge-empty"><p>{error}</p></div> : map ? <KnowledgeGraph map={map} teacher={canEdit} busy={busy} onSave={save} /> : null}
    </main>
  ) : (
    <main className="knowledge-catalog">
      <header className="knowledge-catalog-heading">
        <div><p className="eyebrow">Học Văn</p><h1>Sơ đồ tri thức</h1><p>Khám phá mối liên hệ giữa mục tiêu và cấu trúc của từng bài học.</p></div>
        <label className="knowledge-search"><MagnifyingGlass size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm bài học" /></label>
      </header>
      {loading ? <div className="page-status">Đang tải danh sách...</div> : error ? <div className="knowledge-empty"><p>{error}</p></div> : filteredLessons.length ? <div className="knowledge-cards">
        {filteredLessons.map((item) => <Link className="knowledge-card" key={item.id} to={`${basePath}/${item.slug}`}>
          <div className="knowledge-card-meta"><span>{item.grade ? `Lớp ${item.grade}` : "Liên khối"}</span>{(item.groups?.map((group) => group.name) || (item.group ? [item.group] : [])).map((group) => <span key={group}>{group}</span>)}</div>
          <h2>{item.title}</h2>
          <p>{item.summary || "Xem sơ đồ khái niệm được tạo từ bài học."}</p>
          {canEdit && <small>{item.has_map ? "Sơ đồ đã tự sinh" : "Sơ đồ sẽ tự sinh khi mở"}</small>}
          <span className="knowledge-card-action">{canEdit ? "Mở và biên tập" : "Mở sơ đồ"}<ArrowRight size={17} /></span>
        </Link>)}
      </div> : <div className="knowledge-empty"><TreeStructure size={30} /><h2>{query ? "Không tìm thấy bài học" : "Chưa có sơ đồ để xem"}</h2><p>{query ? "Thử một từ khóa khác." : "Sơ đồ sẽ xuất hiện khi bài học được xuất bản."}<br />Bài học được sinh mindmap tự động từ nội dung.</p><Link className="button-secondary" to="/hoc-van">Khám phá Học Văn <ArrowRight size={17} /></Link></div>}
    </main>
  )

  return canEdit ? <TeacherShell>{page}</TeacherShell> : page
}

function radialLayout(nodes: KnowledgeNode[]) {
  const root = nodes.find((node) => node.parentId === null) || nodes[0]
  const children = new Map<string, KnowledgeNode[]>()
  for (const node of nodes) {
    if (!node.parentId) continue
    const siblings = children.get(node.parentId) || []
    siblings.push(node)
    children.set(node.parentId, siblings)
  }

  const leafCount = new Map<string, number>()
  const depthById = new Map<string, number>([[root.id, 0]])
  const countLeaves = (node: KnowledgeNode, depth: number): number => {
    depthById.set(node.id, depth)
    const descendants = children.get(node.id) || []
    const count = descendants.length ? descendants.reduce((total, child) => total + countLeaves(child, depth + 1), 0) : 1
    leafCount.set(node.id, count)
    return count
  }
  countLeaves(root, 0)

  const levelCounts = new Map<number, number>()
  for (const depth of depthById.values()) levelCounts.set(depth, (levelCounts.get(depth) || 0) + 1)
  const maxDepth = Math.max(1, ...levelCounts.keys())
  const radiusByDepth = [0]
  for (let depth = 1; depth <= maxDepth; depth++) {
    const ringSpacing = radiusByDepth[depth - 1] + 300
    const collisionSpacing = ((levelCounts.get(depth) || 1) * 250) / (Math.PI * 2)
    radiusByDepth[depth] = Math.max(ringSpacing, collisionSpacing)
  }

  const radius = radiusByDepth[maxDepth]
  const size = Math.max(1200, Math.ceil((radius + 360) * 2))
  const center = size / 2
  const positions = new Map<string, { x: number; y: number }>()
  positions.set(root.id, { x: center - 110, y: center - 44 })

  const place = (parent: KnowledgeNode, startAngle: number, span: number, depth: number) => {
    const childNodes = children.get(parent.id) || []
    const totalWeight = childNodes.reduce((total, child) => total + (leafCount.get(child.id) || 1), 0)
    let cursor = startAngle
    for (const child of childNodes) {
      const childSpan = span * ((leafCount.get(child.id) || 1) / totalWeight)
      const angle = cursor + childSpan / 2
      const distance = radiusByDepth[depth]
      const x = center + Math.cos(angle) * distance
      const y = center + Math.sin(angle) * distance
      positions.set(child.id, { x: x - 110, y: y - 44 })
      place(child, cursor, childSpan, depth + 1)
      cursor += childSpan
    }
  }
  place(root, -Math.PI / 2, Math.PI * 2, 1)

  return {
    width: size,
    height: size,
    nodes: nodes.map((node) => ({ ...node, ...(positions.get(node.id) || { x: center - 110, y: center - 44 }) })),
  }
}

function KnowledgeGraph({ map, teacher, busy, onSave }: {
  map: KnowledgeMap
  teacher: boolean
  busy: boolean
  onSave: (map: Pick<KnowledgeMap, "nodes" | "edges">) => Promise<void>
}) {
  const [nodes, setNodes] = useState(map.nodes)
  const [edges, setEdges] = useState(map.edges)
  const [selected, setSelected] = useState(map.nodes.find((node) => node.parentId === null)?.id || "")
  const [newLabel, setNewLabel] = useState("")
  const [newParent, setNewParent] = useState(map.nodes.find((node) => node.parentId === null)?.id || "")
  const [zoom, setZoom] = useState(0.85)
  useEffect(() => {
    setNodes(map.nodes)
    setEdges(map.edges)
    const rootId = map.nodes.find((node) => node.parentId === null)?.id || ""
    setSelected(rootId)
    setNewParent(rootId)
  }, [map])

  const layout = useMemo(() => radialLayout(nodes), [nodes])
  const nodeById = new Map(layout.nodes.map((node) => [node.id, node]))
  const activeNode = nodeById.get(selected)
  const descendants = new Set<string>()
  if (activeNode) {
    let changed = true
    while (changed) {
      changed = false
      for (const node of nodes) if (node.parentId && (node.parentId === activeNode.id || descendants.has(node.parentId)) && !descendants.has(node.id)) { descendants.add(node.id); changed = true }
    }
  }

  const changeParent = (node: KnowledgeNode, parentId: string) => {
    if (!teacher || node.parentId === null || node.id === parentId) return
    setNodes((current) => current.map((item) => item.id === node.id ? { ...item, parentId } : item))
    setEdges((current) => [...current.filter((edge) => edge.target !== node.id), { id: `edge-${parentId}-${node.id}`, source: parentId, target: node.id }])
  }
  const addNode = () => {
    const label = newLabel.trim()
    const parent = nodeById.get(newParent)
    if (!teacher || !label || !parent) return
    const id = `custom-${globalThis.crypto.randomUUID()}`
    const node: KnowledgeNode = { id, label, kind: "custom", parentId: parent.id, x: 0, y: 0 }
    setNodes((current) => [...current, node])
    setEdges((current) => [...current, { id: `edge-${parent.id}-${id}`, source: parent.id, target: id }])
    setSelected(id)
    setNewLabel("")
  }
  const removeNode = (id: string) => {
    const removed = new Set([id])
    let changed = true
    while (changed) {
      changed = false
      for (const node of nodes) if (node.parentId && removed.has(node.parentId) && !removed.has(node.id)) { removed.add(node.id); changed = true }
    }
    setNodes((current) => current.filter((node) => !removed.has(node.id)))
    setEdges((current) => current.filter((edge) => !removed.has(edge.source) && !removed.has(edge.target)))
    setSelected(map.nodes.find((node) => node.parentId === null)?.id || "")
  }
  const save = () => void onSave({ nodes: layout.nodes, edges })
  const edgePath = (edge: KnowledgeEdge) => {
    const source = nodeById.get(edge.source)
    const target = nodeById.get(edge.target)
    if (!source || !target) return null
    const sx = source.x + 110
    const sy = source.y + 44
    const tx = target.x + 110
    const ty = target.y + 44
    const dx = tx - sx
    const dy = ty - sy
    const distance = Math.max(1, Math.hypot(dx, dy))
    const ux = dx / distance
    const uy = dy / distance
    const sourceScale = 1 / Math.max(Math.abs(ux) / 110, Math.abs(uy) / 44)
    const targetScale = 1 / Math.max(Math.abs(ux) / 110, Math.abs(uy) / 44)
    const startX = sx + ux * sourceScale
    const startY = sy + uy * sourceScale
    const endX = tx - ux * targetScale
    const endY = ty - uy * targetScale
    const curve = 42
    const normalX = -uy * curve
    const normalY = ux * curve
    return `M ${startX} ${startY} C ${startX + dx * 0.3 + normalX} ${startY + dy * 0.3 + normalY}, ${endX - dx * 0.3 + normalX} ${endY - dy * 0.3 + normalY}, ${endX} ${endY}`
  }

  return <>
    <div className="knowledge-toolbar">
      <span>{nodes.length} nút · {edges.length} nhánh</span>
      <div className="knowledge-zoom-controls">
        <button className="icon-button" title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => setZoom((value) => Math.max(0.4, value - 0.1))}><MagnifyingGlassMinus size={19} /></button>
        <span>{Math.round(zoom * 100)}%</span>
        <button className="icon-button" title="Phóng to" aria-label="Phóng to" onClick={() => setZoom((value) => Math.min(1.4, value + 0.1))}><MagnifyingGlassPlus size={19} /></button>
        {teacher && <button className="button-primary" disabled={busy} onClick={save}><FloppyDisk size={17} /> {busy ? "Đang lưu..." : "Lưu sơ đồ"}</button>}
      </div>
    </div>
    <div className="knowledge-canvas-scroll">
      <div className="knowledge-canvas-frame" style={{ width: layout.width * zoom, height: layout.height * zoom }}>
        <div className="knowledge-canvas" style={{ width: layout.width, height: layout.height, transform: `scale(${zoom})` }}>
          <svg className="knowledge-edges" width={layout.width} height={layout.height} aria-hidden="true">
            <defs><marker id="knowledge-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#688b7d" /></marker></defs>
            {edges.map((edge) => {
              const path = edgePath(edge)
              return path ? <path key={edge.id} d={path} markerEnd="url(#knowledge-arrow)" /> : null
            })}
          </svg>
          {layout.nodes.map((node) => teacher ? <button type="button" key={node.id} className={`knowledge-node knowledge-node-${node.kind} ${selected === node.id ? "selected" : ""}`} style={{ left: node.x, top: node.y }} onClick={() => setSelected(node.id)}>{node.label}</button> : <div key={node.id} className={`knowledge-node knowledge-node-${node.kind}`} style={{ left: node.x, top: node.y }}>{node.label}</div>)}
        </div>
      </div>
    </div>
    {teacher && <div className="knowledge-editor">
      <section><h2>Chỉnh nút</h2>{activeNode ? <><label>Tên nút<input value={activeNode.label} onChange={(event) => setNodes((current) => current.map((node) => node.id === activeNode.id ? { ...node, label: event.target.value } : node))} maxLength={200} /></label>{activeNode.parentId !== null && <><label>Nối với<select value={activeNode.parentId} onChange={(event) => changeParent(activeNode, event.target.value)}>{nodes.filter((node) => node.id !== activeNode.id && !descendants.has(node.id)).map((node) => <option value={node.id} key={node.id}>{node.label}</option>)}</select></label><button className="button-secondary text-terracotta" onClick={() => removeNode(activeNode.id)}><Trash size={17} /> Xóa nút và nhánh con</button></>}</> : <p>Chọn một nút trên sơ đồ.</p>}</section>
      <section><h2>Thêm nút</h2><label>Nội dung<input value={newLabel} onChange={(event) => setNewLabel(event.target.value)} maxLength={200} /></label><label>Nối vào<select value={newParent} onChange={(event) => setNewParent(event.target.value)}>{nodes.map((node) => <option value={node.id} key={node.id}>{node.label}</option>)}</select></label><button className="button-secondary" disabled={!newLabel.trim()} onClick={addNode}><Plus size={17} /> Thêm nút</button></section>
    </div>}
  </>
}
