import { PencilSimple, Plus, Trash, Users } from "@phosphor-icons/react"
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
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
  const load = useCallback(async () => {
    try {
      const [accountData, classData] = await Promise.all([learningApi.accounts({ q: query || undefined, status: status || undefined }), learningApi.classes()])
      setStudents(accountData.accounts)
      setClasses(classData.classes)
    } catch { toast.error("Không thể tải danh sách học sinh.") }
  }, [query, status])
  useEffect(() => { void load() }, [load])
  const pending = useMemo(() => students.filter((student) => student.status === "pending"), [students])
  return <TeacherShell><section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
    <div className="teacher-heading"><div><p className="eyebrow">Quản lý tài khoản</p><h1>Học sinh</h1><p>Tạo tài khoản, duyệt đơn đăng ký và cập nhật lớp học.</p></div><button className="button-primary" onClick={() => { setCreating(true); setEditing(null) }}><Plus size={18} />Tạo học sinh</button></div>
    {creating || editing ? <StudentForm student={editing} classes={classes} onCancel={() => { setCreating(false); setEditing(null) }} onSaved={async () => { setCreating(false); setEditing(null); await load() }} /> : <>
      <div className="student-toolbar"><label className="search-field"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên hoặc tên đăng nhập" /></label><Selector label="Trạng thái" value={status} onChange={setStatus} placeholder="Tất cả trạng thái" options={[{ value: "pending", label: "Chờ duyệt" }, { value: "approved", label: "Đã duyệt" }, { value: "rejected", label: "Từ chối" }]} /></div>
      {pending.length > 0 && <section className="student-pending"><strong>{pending.length} tài khoản đang chờ duyệt</strong>{pending.map((student) => <div key={student.id}><span>{student.display_name} <small>@{student.username}</small></span><div><button className="button-secondary" onClick={() => void learningApi.decideAccount(student.id, "rejected").then(load)}>Từ chối</button><button className="button-primary" onClick={() => void learningApi.decideAccount(student.id, "approved").then(load)}>Duyệt</button></div></div>)}</section>}
      <section className="teacher-panel student-list"><div className="panel-header"><div><p className="eyebrow">Danh sách</p><h2>{students.length} học sinh</h2></div><Users size={28} className="text-moss" /></div>{students.length ? students.map((student) => <article key={student.id}><div><span className={`status status-${student.status}`}>{student.status === "approved" ? "Đã duyệt" : student.status === "pending" ? "Chờ duyệt" : "Từ chối"}</span><h3>{student.display_name}</h3><p>@{student.username} · {student.class_name || "Chưa xếp lớp"}</p></div><div className="row-actions"><button className="icon-button" aria-label="Chỉnh sửa học sinh" onClick={() => setEditing(student)}><PencilSimple size={18} /></button><button className="icon-button text-terracotta" aria-label="Xóa học sinh" onClick={() => { if (window.confirm(`Xóa vĩnh viễn tài khoản ${student.display_name}?`)) void learningApi.deleteStudent(student.id).then(load).catch(() => toast.error("Không thể xóa học sinh.")) }}><Trash size={18} /></button></div></article>) : <div className="empty-state"><Users size={30} /><h2>Chưa có học sinh phù hợp</h2></div>}</section>
    </>}
  </section></TeacherShell>
}

function StudentForm({ student, classes, onCancel, onSaved }: { student: StudentAccount | null; classes: ClassItem[]; onCancel: () => void; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState<StudentPayload>(() => student ? { displayName: student.display_name, username: student.username, password: "", classId: student.class_id || 0, status: student.status } : blank())
  const [saving, setSaving] = useState(false)
  const update = <K extends keyof StudentPayload>(key: K, value: StudentPayload[K]) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true)
    try { if (student) await learningApi.updateStudent(student.id, form); else await learningApi.createStudent(form); toast.success(student ? "Đã cập nhật học sinh." : "Đã tạo học sinh."); await onSaved() } catch (error: unknown) { toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || "Không thể lưu học sinh.") } finally { setSaving(false) }
  }
  return <form className="editor-form" onSubmit={submit}><div className="editor-form-head"><div><h2>{student ? "Chỉnh sửa học sinh" : "Tạo học sinh"}</h2><p>{student ? "Bỏ trống mật khẩu nếu không cần đặt lại." : "Tài khoản mới sẽ được tạo theo lớp đã chọn."}</p></div><div className="row-actions"><button type="button" className="button-secondary" onClick={onCancel}>Hủy</button><button className="button-primary" disabled={saving}>{saving ? "Đang lưu..." : "Lưu học sinh"}</button></div></div><div className="form-grid"><label>Họ và tên<input value={form.displayName} onChange={(event) => update("displayName", event.target.value)} required maxLength={160} /></label><label>Tên đăng nhập<input value={form.username} onChange={(event) => update("username", event.target.value)} required pattern="[a-zA-Z0-9._-]{3,64}" /></label><label>Mật khẩu{student ? " mới" : ""}<input type="password" value={form.password} onChange={(event) => update("password", event.target.value)} required={!student} minLength={student && !form.password ? undefined : 8} /></label><Selector label="Lớp học" value={form.classId || ""} onChange={(value) => update("classId", Number(value))} options={classes.map((item) => ({ value: item.id, label: `${item.name} · Khối ${item.grade}` }))} required /><Selector label="Trạng thái" value={form.status} onChange={(value) => update("status", value as StudentPayload["status"])} options={[{ value: "approved", label: "Đã duyệt" }, { value: "pending", label: "Chờ duyệt" }, { value: "rejected", label: "Từ chối" }]} /></div></form>
}
