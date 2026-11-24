import { ChalkboardTeacher, PencilSimple, Plus, Trash, Users } from "@phosphor-icons/react"
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { learningApi, type ClassItem, type StudentAccount, type StudentPayload } from "../api/learning"
import { Selector } from "../components/Selector"
import { TeacherShell } from "../components/TeacherShell"

type Tab = "students" | "classes"
const blank = (classId = 0): StudentPayload => ({ displayName: "", username: "", password: "", classId, status: "approved" })
const normalizeClass = (item: ClassItem): ClassItem => ({ ...item, id: Number(item.id), grade: Number(item.grade), student_count: Number(item.student_count || 0) })
const apiError = (error: unknown, fallback: string) => (error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback

export function TeacherStudentsPage() {
  const [students, setStudents] = useState<StudentAccount[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [tab, setTab] = useState<Tab>("students")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [editing, setEditing] = useState<StudentAccount | null>(null)
  const [creating, setCreating] = useState(false)
  const [preferredClassId, setPreferredClassId] = useState(0)

  const load = useCallback(async () => {
    try {
      const [accountData, classData] = await Promise.all([
        learningApi.accounts({ q: query || undefined, status: status || undefined }),
        learningApi.classes(),
      ])
      setStudents(accountData.accounts)
      setClasses(classData.classes.map(normalizeClass))
    } catch { toast.error("Không thể tải danh sách học sinh và lớp học.") }
  }, [query, status])
  useEffect(() => { void load() }, [load])
  const pending = useMemo(() => students.filter((student) => student.status === "pending"), [students])

  const addClassToList = (item: ClassItem) => {
    const created = normalizeClass(item)
    setClasses((current) => [...current.filter((value) => value.id !== created.id), created].sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, "vi")))
    setPreferredClassId(created.id)
  }

  return <TeacherShell><section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
    <div className="teacher-heading"><div><p className="eyebrow">Quản lý tài khoản</p><h1>Học sinh và lớp học</h1><p>Tạo lớp trước khi xếp học sinh, duyệt đăng ký và cập nhật tài khoản.</p></div><button className="button-primary" disabled={!classes.length} onClick={() => { setTab("students"); setCreating(true); setEditing(null) }}><Plus size={18} />Tạo học sinh</button></div>
    <nav className="teacher-tabs" aria-label="Quản lý học sinh và lớp học">
      <button className={tab === "students" ? "teacher-tab teacher-tab-active" : "teacher-tab"} onClick={() => { setTab("students"); setCreating(false); setEditing(null) }}><Users size={18} />Học sinh</button>
      <button className={tab === "classes" ? "teacher-tab teacher-tab-active" : "teacher-tab"} onClick={() => { setTab("classes"); setCreating(false); setEditing(null) }}><ChalkboardTeacher size={18} />Lớp học <span className="student-class-count">{classes.length}</span></button>
    </nav>
    {tab === "classes" ? <ClassManager classes={classes} onChanged={load} onCreated={(item) => setPreferredClassId(item.id)} /> : creating || editing ? (
      <StudentForm student={editing} classes={classes} defaultClassId={classes.some((item) => item.id === preferredClassId) ? preferredClassId : 0} onClassCreated={addClassToList} onCancel={() => { setCreating(false); setEditing(null) }} onSaved={async () => { setCreating(false); setEditing(null); await load() }} />
    ) : <>
      {!classes.length && <div className="student-class-required"><ChalkboardTeacher size={24} /><div><strong>Chưa có lớp học</strong><p>Tạo lớp để có thể xếp lớp khi thêm học sinh.</p></div><button className="button-primary" onClick={() => setTab("classes")}><Plus size={17} />Tạo lớp</button></div>}
      <div className="student-toolbar"><label className="search-field"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên hoặc tên đăng nhập" /></label><Selector label="Trạng thái" value={status} onChange={setStatus} placeholder="Tất cả trạng thái" options={[{ value: "pending", label: "Chờ duyệt" }, { value: "approved", label: "Đã duyệt" }, { value: "rejected", label: "Từ chối" }]} /></div>
      {pending.length > 0 && <section className="student-pending"><strong>{pending.length} tài khoản đang chờ duyệt</strong>{pending.map((student) => <div key={student.id}><span>{student.display_name} <small>@{student.username}</small></span><div><button className="button-secondary" onClick={() => void learningApi.decideAccount(student.id, "rejected").then(load)}>Từ chối</button><button className="button-primary" onClick={() => void learningApi.decideAccount(student.id, "approved").then(load)}>Duyệt</button></div></div>)}</section>}
      <section className="teacher-panel student-list"><div className="panel-header"><div><p className="eyebrow">Danh sách</p><h2>{students.length} học sinh</h2></div><Users size={28} className="text-moss" /></div>{students.length ? students.map((student) => <article key={student.id}><div><span className={`status status-${student.status}`}>{student.status === "approved" ? "Đã duyệt" : student.status === "pending" ? "Chờ duyệt" : "Từ chối"}</span><h3>{student.display_name}</h3><p>@{student.username} · {student.class_name || "Chưa xếp lớp"}</p></div><div className="row-actions"><button className="icon-button" aria-label="Chỉnh sửa học sinh" onClick={() => setEditing(student)}><PencilSimple size={18} /></button><button className="icon-button text-terracotta" aria-label="Xóa học sinh" onClick={() => { if (window.confirm(`Xóa vĩnh viễn tài khoản ${student.display_name}?`)) void learningApi.deleteStudent(student.id).then(load).catch(() => toast.error("Không thể xóa học sinh.")) }}><Trash size={18} /></button></div></article>) : <div className="empty-state"><Users size={30} /><h2>Chưa có học sinh phù hợp</h2></div>}</section>
    </>}
  </section></TeacherShell>
}

function StudentForm({ student, classes, defaultClassId, onClassCreated, onCancel, onSaved }: {
  student: StudentAccount | null
  classes: ClassItem[]
  defaultClassId: number
  onClassCreated: (item: ClassItem) => void
  onCancel: () => void
  onSaved: () => Promise<void>
}) {
  const [form, setForm] = useState<StudentPayload>(() => student ? { displayName: student.display_name, username: student.username, password: "", classId: Number(student.class_id || 0), status: student.status } : blank(defaultClassId))
  const [saving, setSaving] = useState(false)
  const [addingClass, setAddingClass] = useState(false)
  const [className, setClassName] = useState("")
  const [classGrade, setClassGrade] = useState("6")
  const [savingClass, setSavingClass] = useState(false)
  const update = <K extends keyof StudentPayload>(key: K, value: StudentPayload[K]) => setForm((current) => ({ ...current, [key]: value }))

  const createClass = async () => {
    if (!className.trim()) return
    setSavingClass(true)
    try {
      const result = await learningApi.addClass(className, Number(classGrade))
      const created = normalizeClass(result.class)
      onClassCreated(created)
      update("classId", created.id)
      setAddingClass(false)
      setClassName("")
      toast.success("Đã tạo lớp và chọn cho học sinh.")
    } catch (error) { toast.error(apiError(error, "Không thể tạo lớp.")) }
    finally { setSavingClass(false) }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!classes.some((item) => item.id === form.classId)) return toast.error("Cần chọn lớp học.")
    setSaving(true)
    try {
      if (student) await learningApi.updateStudent(student.id, form)
      else await learningApi.createStudent(form)
      toast.success(student ? "Đã cập nhật học sinh." : "Đã tạo học sinh.")
      await onSaved()
    } catch (error) { toast.error(apiError(error, "Không thể lưu học sinh.")) }
    finally { setSaving(false) }
  }

  return <form className="editor-form" onSubmit={submit}>
    <div className="editor-form-head"><div><h2>{student ? "Chỉnh sửa học sinh" : "Tạo học sinh"}</h2><p>{student ? "Bỏ trống mật khẩu nếu không cần đặt lại." : "Tài khoản mới sẽ được tạo theo lớp đã chọn."}</p></div><div className="row-actions"><button type="button" className="button-secondary" onClick={onCancel}>Hủy</button><button className="button-primary" type="submit" disabled={saving || savingClass}>{saving ? "Đang lưu..." : "Lưu học sinh"}</button></div></div>
    <div className="form-grid"><label>Họ và tên<input value={form.displayName} onChange={(event) => update("displayName", event.target.value)} required maxLength={160} /></label><label>Tên đăng nhập<input value={form.username} onChange={(event) => update("username", event.target.value)} required pattern="[a-zA-Z0-9._-]{3,64}" /></label><label>Mật khẩu{student ? " mới" : ""}<input type="password" autoComplete="new-password" value={form.password} onChange={(event) => update("password", event.target.value)} required={!student} minLength={student && !form.password ? undefined : 8} /></label><div className="student-class-picker"><Selector label="Lớp học" value={form.classId || ""} onChange={(value) => update("classId", Number(value))} options={classes.map((item) => ({ value: item.id, label: `${item.name} · Khối ${item.grade}` }))} required /><button className="text-link" type="button" onClick={() => setAddingClass((value) => !value)}><Plus size={16} />{addingClass ? "Đóng tạo lớp" : "Thêm lớp mới"}</button></div><Selector label="Trạng thái" value={form.status} onChange={(value) => update("status", value as StudentPayload["status"])} options={[{ value: "approved", label: "Đã duyệt" }, { value: "pending", label: "Chờ duyệt" }, { value: "rejected", label: "Từ chối" }]} /></div>
    {addingClass && <div className="student-inline-class"><label>Tên lớp<input value={className} onChange={(event) => setClassName(event.target.value)} maxLength={100} placeholder="Ví dụ: 6A1" /></label><Selector label="Khối" value={classGrade} onChange={setClassGrade} options={[6, 7, 8, 9].map((grade) => ({ value: grade, label: `Khối ${grade}` }))} /><button type="button" className="button-secondary" disabled={savingClass || !className.trim()} onClick={() => void createClass()}><Plus size={17} />{savingClass ? "Đang tạo..." : "Tạo và chọn lớp"}</button></div>}
  </form>
}

function ClassManager({ classes, onChanged, onCreated }: {
  classes: ClassItem[]
  onChanged: () => Promise<void>
  onCreated: (item: ClassItem) => void
}) {
  const [editing, setEditing] = useState<ClassItem | null>(null)
  const remove = async (item: ClassItem) => {
    if (!window.confirm(`Xóa lớp ${item.name}?`)) return
    try { await learningApi.deleteClass(item.id); if (editing?.id === item.id) setEditing(null); await onChanged(); toast.success("Đã xóa lớp.") }
    catch (error) { toast.error(apiError(error, "Không thể xóa lớp.")) }
  }
  return <div className="management-grid student-classes-grid">
    <ClassForm key={editing?.id || "new"} initial={editing} onCancel={() => setEditing(null)} onSaved={async (item) => { if (!editing) onCreated(item); setEditing(null); await onChanged() }} />
    <section className="teacher-panel"><div className="panel-header"><h2>Lớp hiện có</h2><span>{classes.length} lớp</span></div>{classes.length ? classes.map((item) => <div className="compact-row" key={item.id}><span><strong>{item.name}</strong><small>Khối {item.grade} · {item.student_count || 0} học sinh</small></span><div className="row-actions"><button type="button" className="icon-button" aria-label={`Sửa lớp ${item.name}`} onClick={() => setEditing(item)}><PencilSimple size={18} /></button><button type="button" className="icon-button text-terracotta" aria-label={`Xóa lớp ${item.name}`} onClick={() => void remove(item)}><Trash size={18} /></button></div></div>) : <p className="student-empty-classes">Chưa có lớp. Tạo lớp đầu tiên để xếp học sinh.</p>}</section>
  </div>
}

function ClassForm({ initial, onCancel, onSaved }: {
  initial: ClassItem | null
  onCancel: () => void
  onSaved: (item: ClassItem) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name || "")
  const [grade, setGrade] = useState(String(initial?.grade || 6))
  const [saving, setSaving] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      const result = initial ? await learningApi.updateClass(initial.id, name, Number(grade)) : await learningApi.addClass(name, Number(grade))
      await onSaved(normalizeClass(result.class))
      if (!initial) setName("")
      toast.success(initial ? "Đã cập nhật lớp." : "Đã tạo lớp.")
    } catch (error) { toast.error(apiError(error, "Không thể lưu lớp.")) }
    finally { setSaving(false) }
  }
  return <form className="teacher-panel student-class-form" onSubmit={submit}>
    <h2>{initial ? `Sửa lớp ${initial.name}` : "Tạo lớp học"}</h2>
    <label>Tên lớp<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ví dụ: 6A1" maxLength={100} required /></label>
    <Selector label="Khối" value={grade} onChange={setGrade} options={[6, 7, 8, 9].map((item) => ({ value: item, label: `Khối ${item}` }))} required />
    <div className="row-actions"><button className="button-primary" type="submit" disabled={saving}><Plus size={17} />{saving ? "Đang lưu..." : initial ? "Lưu lớp" : "Tạo lớp"}</button>{initial && <button className="button-secondary" type="button" onClick={onCancel}>Hủy</button>}</div>
  </form>
}
