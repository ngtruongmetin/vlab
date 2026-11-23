import { PencilSimple, Plus, Trash, Users } from "@phosphor-icons/react"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { learningApi, type ClassItem, type StudentAccount, type StudentPayload } from "../api/learning"
import { Selector } from "../components/Selector"
import { TeacherShell } from "../components/TeacherShell"

const blank = (): StudentPayload => ({ displayName: "", username: "", password: "", classId: 0, status: "approved" })

export function TeacherStudentsPage() {
  const [students, setStudents] = useState<StudentAccount[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [editing, setEditing] = useState<StudentAccount | null>(null)
  const [creating, setCreating] = useState(false)
  const load = async () => {
    try {
      const [accountData, classData] = await Promise.all([learningApi.accounts({ q: query || undefined, status: status || undefined }), learningApi.classes()])
      setStudents(accountData.accounts)
      setClasses(classData.classes)
    } catch { toast.error("Khong the tai danh sach hoc sinh.") }
  }
  useEffect(() => { void load() }, [query, status])
  const pending = useMemo(() => students.filter((student) => student.status === "pending"), [students])
  return <TeacherShell><section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
    <div className="teacher-heading"><div><p className="eyebrow">Quan ly tai khoan</p><h1>Hoc sinh</h1><p>Tao tai khoan, duyet don dang ky va cap nhat lop hoc.</p></div><button className="button-primary" onClick={() => { setCreating(true); setEditing(null) }}><Plus size={18} />Tao hoc sinh</button></div>
    {creating || editing ? <StudentForm student={editing} classes={classes} onCancel={() => { setCreating(false); setEditing(null) }} onSaved={async () => { setCreating(false); setEditing(null); await load() }} /> : <>
      <div className="student-toolbar"><label className="search-field"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tim theo ten hoac username" /></label><Selector label="Trang thai" value={status} onChange={setStatus} placeholder="Tat ca trang thai" options={[{ value: "pending", label: "Cho duyet" }, { value: "approved", label: "Da duyet" }, { value: "rejected", label: "Tu choi" }]} /></div>
      {pending.length > 0 && <section className="student-pending"><strong>{pending.length} tai khoan dang cho duyet</strong>{pending.map((student) => <div key={student.id}><span>{student.display_name} <small>@{student.username}</small></span><div><button className="button-secondary" onClick={() => void learningApi.decideAccount(student.id, "rejected").then(load)}>Tu choi</button><button className="button-primary" onClick={() => void learningApi.decideAccount(student.id, "approved").then(load)}>Duyet</button></div></div>)}</section>}
      <section className="teacher-panel student-list"><div className="panel-header"><div><p className="eyebrow">Danh sach</p><h2>{students.length} hoc sinh</h2></div><Users size={28} className="text-moss" /></div>{students.length ? students.map((student) => <article key={student.id}><div><span className={`status status-${student.status}`}>{student.status === "approved" ? "Da duyet" : student.status === "pending" ? "Cho duyet" : "Tu choi"}</span><h3>{student.display_name}</h3><p>@{student.username} · {student.class_name || "Chua xep lop"}</p></div><div className="row-actions"><button className="icon-button" aria-label="Chinh sua hoc sinh" onClick={() => setEditing(student)}><PencilSimple size={18} /></button><button className="icon-button text-terracotta" aria-label="Xoa hoc sinh" onClick={() => { if (window.confirm(`Xoa vinh vien tai khoan ${student.display_name}?`)) void learningApi.deleteStudent(student.id).then(load).catch(() => toast.error("Khong the xoa hoc sinh.")) }}><Trash size={18} /></button></div></article>) : <div className="empty-state"><Users size={30} /><h2>Chua co hoc sinh phu hop</h2></div>}</section>
    </>}
  </section></TeacherShell>
}

function StudentForm({ student, classes, onCancel, onSaved }: { student: StudentAccount | null; classes: ClassItem[]; onCancel: () => void; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState<StudentPayload>(() => student ? { displayName: student.display_name, username: student.username, password: "", classId: student.class_id || 0, status: student.status } : blank())
  const [saving, setSaving] = useState(false)
  const update = <K extends keyof StudentPayload>(key: K, value: StudentPayload[K]) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true)
    try { if (student) await learningApi.updateStudent(student.id, form); else await learningApi.createStudent(form); toast.success(student ? "Da cap nhat hoc sinh." : "Da tao hoc sinh."); await onSaved() } catch (error: unknown) { toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || "Khong the luu hoc sinh.") } finally { setSaving(false) }
  }
  return <form className="editor-form" onSubmit={submit}><div className="editor-form-head"><div><h2>{student ? "Chinh sua hoc sinh" : "Tao hoc sinh"}</h2><p>{student ? "Bo trong mat khau neu khong can dat lai." : "Tai khoan moi se duoc tao theo lop da chon."}</p></div><div className="row-actions"><button type="button" className="button-secondary" onClick={onCancel}>Huy</button><button className="button-primary" disabled={saving}>{saving ? "Dang luu..." : "Luu hoc sinh"}</button></div></div><div className="form-grid"><label>Ho va ten<input value={form.displayName} onChange={(event) => update("displayName", event.target.value)} required maxLength={160} /></label><label>Username<input value={form.username} onChange={(event) => update("username", event.target.value)} required pattern="[a-zA-Z0-9._-]{3,64}" /></label><label>Mat khau{student ? " moi" : ""}<input type="password" value={form.password} onChange={(event) => update("password", event.target.value)} required={!student} minLength={student && !form.password ? undefined : 8} /></label><Selector label="Lop hoc" value={form.classId || ""} onChange={(value) => update("classId", Number(value))} options={classes.map((item) => ({ value: item.id, label: `${item.name} · Khoi ${item.grade}` }))} required /><Selector label="Trang thai" value={form.status} onChange={(value) => update("status", value as StudentPayload["status"])} options={[{ value: "approved", label: "Da duyet" }, { value: "pending", label: "Cho duyet" }, { value: "rejected", label: "Tu choi" }]} /></div></form>
}
