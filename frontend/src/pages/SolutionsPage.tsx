import { ArrowLeft, ArrowRight, CheckCircle, PencilSimple, Plus, Trash, X } from "@phosphor-icons/react"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { Link } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { solutionsApi, type SolutionEntry, type SolutionPayload, type SolutionTopic } from "../api/solutions"
import { Selector } from "../components/Selector"

const entryStatusLabels: Record<string, string> = {
  draft: "Bản nháp",
  pending: "Chờ duyệt",
  changes_requested: "Cần chỉnh sửa",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  hidden: "Đã ẩn",
}

const steps = [
  ["problem", "Vấn đề cần lắng nghe", "Trình bày thực trạng và vấn đề em muốn được lắng nghe."],
  ["evidence", "Góc nhìn đa chiều", "Phân tích nguyên nhân, dữ kiện và các quan điểm khác nhau."],
  ["solution", "Ý tưởng giải pháp", "Đề xuất hướng giải quyết cho vấn đề."],
  ["actionSteps", "Giải pháp được quan tâm", "Giới thiệu một giải pháp khả thi, có thể áp dụng thực tế."],
  ["followUp", "Nhật ký thay đổi", "Nêu thay đổi dự kiến hoặc thực tế sau khi áp dụng."],
] as const
type ProcessField = (typeof steps)[number][0]
const blank: SolutionPayload = { topicId: null, title: "", submittedByName: "", problem: "", evidence: "", perspectives: "", solution: "", actionSteps: "", followUp: "", avoidNote: "", sourceNote: "", safetyChecked: false }

export function SolutionsPage() {
  const [entries, setEntries] = useState<SolutionEntry[]>([]), [topics, setTopics] = useState<SolutionTopic[]>([]), [availableTopics, setAvailableTopics] = useState<SolutionTopic[]>([]), [topicId, setTopicId] = useState(""), [open, setOpen] = useState(false)
  const load = useCallback(async () => {
    try {
      const [entryData, topicData] = await Promise.all([solutionsApi.entries(), solutionsApi.topics()])
      const availableTopicIds = new Set(entryData.entries.map((entry) => entry.topicId).filter((id): id is number => id !== null))
      setTopics(topicData.topics)
      setAvailableTopics(topicData.topics.filter((topic) => availableTopicIds.has(topic.id)))
      setEntries(topicId ? entryData.entries.filter((entry) => entry.topicId === Number(topicId)) : entryData.entries)
    } catch {
      toast.error("Không thể tải kho giải pháp.")
    }
  }, [topicId])
  useEffect(() => { void load() }, [load])
  return <section className="solutions-page"><header className="solutions-hero"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-[1.25fr_.75fr] lg:px-8 lg:py-16"><div><p className="eyebrow text-amber-200">Hộp Giải Pháp Học Đường</p><h1>Lắng nghe vấn đề.<br />Cùng tạo thay đổi.</h1><p>Một quy trình năm quá trình để phân tích, đề xuất và theo dõi thay đổi.</p><button className="button-solution mt-8" onClick={() => setOpen(true)}>Gửi giải pháp <ArrowRight size={18} /></button></div><aside className="solution-hero-aside"><span>Quy trình</span><strong>05</strong><p>Từ thực trạng đến nhật ký thay đổi sau khi áp dụng.</p></aside></div></header><div className="mx-auto max-w-7xl px-4 py-8 lg:px-8"><div className="solution-steps">{steps.map((item, index) => <div className="solution-step" key={item[0]}><span>0{index + 1}</span><strong>{item[1]}</strong><p>{item[2]}</p></div>)}</div><div className="solution-browse-head mt-10"><div><p className="eyebrow">Giải pháp đã được duyệt</p><h2>Kho tham khảo</h2></div><div className="w-full max-w-sm"><Selector label="Lọc theo chủ đề" value={topicId} onChange={setTopicId} placeholder="Tất cả chủ đề" options={[{ value: "", label: "Tất cả chủ đề" }, ...availableTopics.map((topic) => ({ value: topic.id, label: topic.title }))]} /></div></div><div className="solution-grid">{entries.length ? entries.map((entry) => <Link className="solution-reference-card" key={entry.id} to={`/hop-giai-phap/${entry.id}`}><h3>{entry.title}</h3><p className="solution-reference-problem">{entry.problem}</p><span className="solution-reference-detail">Xem toàn bộ giải pháp <ArrowRight size={16} /></span></Link>) : <div className="empty-state"><h2>Chưa có giải pháp phù hợp</h2><p>Giáo viên sẽ đưa các bài đã duyệt vào đây.</p></div>}</div></div>{open && <SubmitModal topics={topics} onClose={() => setOpen(false)} onDone={() => { setOpen(false); void load() }} />}</section>
}

export function SubmitModal({ topics, entry, onClose, onDone }: { topics: SolutionTopic[]; entry?: SolutionEntry; onClose: () => void; onDone: () => void }) { const { user } = useAuth(); return <div className="solution-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="solution-modal" role="dialog" aria-modal="true"><div className="solution-modal-head"><div><p className="eyebrow">Quy trình 5 quá trình</p><h2>{entry ? "Chỉnh sửa giải pháp" : "Gửi một giải pháp"}</h2></div><button className="icon-button" aria-label="Đóng" onClick={onClose}><X size={21} /></button></div>{entry || user ? <Submit topics={topics} entry={entry} isTeacher={user?.role === "teacher"} isAnonymous={!user} onDone={onDone} /> : <Submit topics={topics} isTeacher={false} isAnonymous onDone={onDone} />}</div></div> }

function Submit({ topics, entry, isTeacher, isAnonymous, onDone }: { topics: SolutionTopic[]; entry?: SolutionEntry; isTeacher: boolean; isAnonymous?: boolean; onDone: () => void }) {
  const [form, setForm] = useState<SolutionPayload>(() => entry ? { ...blank, topicId: entry.topicId, title: entry.title, problem: entry.problem, evidence: entry.evidence, solution: entry.solution, actionSteps: entry.actionSteps, followUp: entry.followUp || "" } : blank)
  const [step, setStep] = useState(0)
  const topic = topics.find((item) => item.id === form.topicId)
  const field = steps[step][0] as ProcessField
  const update = (key: keyof SolutionPayload, value: string | boolean | number | null) => setForm((current) => ({ ...current, [key]: value }))
  const currentStepComplete = Boolean(String(form[field] || "").trim())
  const complete = Boolean(form.topicId && form.problem.trim() && form.evidence.trim() && form.solution.trim() && form.actionSteps.trim())
  const send = async () => {
    if (!complete) return
    try {
      if (entry) {
        if (isTeacher) await solutionsApi.updateTeacherEntry(entry.id, { ...form, title: entry.title })
        else await solutionsApi.updateEntry(entry.id, { ...form, title: entry.title })
        toast.success(isTeacher ? "Đã cập nhật giải pháp." : "Bản chỉnh sửa đã được gửi cho giáo viên duyệt.")
      } else {
        await solutionsApi.submit({ ...form, title: topic?.title || "Giải pháp học đường" })
        toast.success(isAnonymous ? "Bài đã gửi chờ giáo viên duyệt. Vì bạn chưa đăng nhập nên không thể chỉnh sửa bài gửi." : isTeacher ? "Giải pháp đã được đăng." : "Bài đã được gửi cho giáo viên duyệt.")
      }
      onDone()
    } catch (error: unknown) {
      toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || "Không thể gửi giải pháp.")
    }
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (step !== 4) return
    await send()
  }
  return <form className="solution-timeline-form" onSubmit={submit}>{isAnonymous && !entry && <label className="anonymous-name-field">Tên người gửi<input value={form.submittedByName || ""} onChange={(event) => update("submittedByName", event.target.value)} maxLength={160} required /></label>}{entry ? <div className="topic-prompt"><strong>{entry.topicTitle || "Giải pháp học đường"}</strong><p>Bản chỉnh sửa sẽ được gửi cho giáo viên duyệt.</p></div> : <><Selector label="Chọn chủ đề" value={form.topicId || ""} onChange={(value) => update("topicId", value ? Number(value) : null)} options={topics.map((item) => ({ value: item.id, label: item.title }))} required /><div className="topic-prompt"><strong>{topic?.title || "Quy trình gửi giải pháp"}</strong></div></>}<ol className="process-timeline process-timeline-static" aria-label="Tiến trình gửi giải pháp">{steps.map((item, index) => <li key={item[0]} className={index === step ? "active" : index < step ? "complete" : ""} aria-current={index === step ? "step" : undefined}><span>{index + 1}</span>{item[1]}</li>)}</ol><section className="process-panel"><p className="eyebrow">Quá trình {step + 1}/5{step === 4 ? " · Không bắt buộc" : ""}</p><h3>{steps[step][1]}{step < 4 && " *"}</h3><p>{steps[step][2]}</p><textarea value={String(form[field] || "")} onChange={(event) => update(field, event.target.value)} required={step < 4} rows={7} /></section><div className="flex flex-wrap items-center justify-between gap-3"><button type="button" className="button-secondary" disabled={!step} onClick={() => setStep((value) => value - 1)}><ArrowLeft size={17} />Trước</button>{step < 4 ? <button type="button" className="button-solution" disabled={!form.topicId || (step < 4 && !currentStepComplete)} onClick={(event) => { event.preventDefault(); if (step === 3) setStep(4); else setStep((value) => value + 1) }}>{step === 3 ? "Quá trình 5 (không bắt buộc)" : "Tiếp"} <ArrowRight size={17} /></button> : <button type="submit" className="button-solution" disabled={!complete}><CheckCircle size={17} />{entry ? "Gửi bản chỉnh sửa" : isTeacher ? "Gửi và đăng giải pháp" : "Gửi cho giáo viên duyệt"}</button>}</div></form>
}

export function MyEntries({ entries, onRefresh }: { entries: SolutionEntry[]; onRefresh: () => void }) {
  const [editing, setEditing] = useState<SolutionEntry | null>(null)
  return <section className="student-contributions"><div className="student-section-heading"><div><p className="eyebrow">Hộp Giải Pháp</p><h2>Đóng góp của em</h2></div><Link className="text-link" to="/hop-giai-phap">Mở Hộp Giải Pháp <ArrowRight size={16} /></Link></div><div className="my-entries">{entries.length ? entries.map((entry) => <article key={entry.id}><div className="student-entry-copy"><small className={`entry-status ${entry.status}`}>{entryStatusLabels[entry.status] || "Chưa xác định"}</small><h3>{entry.title}</h3><p>{entry.problem}</p>{entry.teacherNote && <p className="teacher-note">Phản hồi giáo viên: {entry.teacherNote}</p>}<small className="student-entry-date">Cập nhật {new Date(entry.updatedAt).toLocaleDateString("vi-VN")}</small></div><button className="button-secondary student-edit-entry" aria-label={`Chỉnh sửa ${entry.title}`} onClick={() => setEditing(entry)}><PencilSimple size={17} />Chỉnh sửa</button></article>) : <div className="student-empty-contribution"><p>Chưa có bài gửi nào.</p><Link to="/hop-giai-phap">Chọn một chủ đề để bắt đầu <ArrowRight size={16} /></Link></div>}</div>{editing && <SubmitModal topics={[]} entry={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); onRefresh() }} />}</section>
}
export function TeacherWorkspace() {
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  const [topics, setTopics] = useState<SolutionTopic[]>([])
  const [title, setTitle] = useState("")
  const [editingTopic, setEditingTopic] = useState<SolutionTopic | null>(null)
  const [editingEntry, setEditingEntry] = useState<SolutionEntry | null>(null)
  const load = async () => {
    try {
      const [entryData, topicData] = await Promise.all([solutionsApi.teacherEntries(), solutionsApi.teacherTopics()])
      setEntries(entryData.entries)
      setTopics(topicData.topics)
    } catch {
      toast.error("Không thể tải dữ liệu Hộp Giải Pháp.")
    }
  }
  useEffect(() => { void load() }, [])
  const saveTopic = async (event: FormEvent) => {
    event.preventDefault()
    try {
      if (editingTopic) await solutionsApi.updateTopic(editingTopic.id, { title })
      else await solutionsApi.createTopic({ title })
      setTitle("")
      setEditingTopic(null)
      await load()
      toast.success(editingTopic ? "Đã cập nhật chủ đề." : "Đã tạo chủ đề.")
    } catch {
      toast.error("Không thể lưu chủ đề.")
    }
  }
  const review = async (entry: SolutionEntry) => {
    try {
      await solutionsApi.review(entry.id, { status: "approved", teacherNote: "", categories: [], featured: false })
      await load()
      toast.success("Đã duyệt giải pháp.")
    } catch {
      toast.error("Không thể duyệt giải pháp.")
    }
  }
  const removeEntry = async (entry: SolutionEntry) => {
    if (!window.confirm(`Xóa giải pháp “${entry.title}”?`)) return
    try {
      await solutionsApi.deleteEntry(entry.id)
      await load()
    } catch {
      toast.error("Không thể xóa giải pháp.")
    }
  }
  const removeTopic = async (topic: SolutionTopic) => {
    if (!window.confirm(`Xóa chủ đề “${topic.title}”?`)) return
    try {
      await solutionsApi.deleteTopic(topic.id)
      await load()
    } catch {
      toast.error("Không thể xóa chủ đề.")
    }
  }
  return <div className="teacher-workspace"><section className="teacher-create-topic"><p className="eyebrow">Chủ đề</p><h2>{editingTopic ? "Sửa tên chủ đề" : "Tạo chủ đề"}</h2><form className="teacher-topic-form" onSubmit={(event) => void saveTopic(event)}><label>Tên chủ đề<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Tôn trọng sự khác biệt" maxLength={220} required /></label><div className="flex gap-2"><button className="button-primary" disabled={!title.trim()}><Plus size={17} />{editingTopic ? "Lưu chủ đề" : "Tạo chủ đề"}</button>{editingTopic && <button type="button" className="button-secondary" onClick={() => { setEditingTopic(null); setTitle("") }}>Hủy</button>}</div></form><div className="topic-list">{topics.map((topic) => <div key={topic.id}><span>{topic.title}</span><div className="row-actions"><button className="icon-button" aria-label={`Sửa chủ đề ${topic.title}`} title="Sửa chủ đề" onClick={() => { setEditingTopic(topic); setTitle(topic.title) }}><PencilSimple size={16} /></button><button className="icon-button text-terracotta" aria-label={`Xóa chủ đề ${topic.title}`} title="Xóa chủ đề" onClick={() => void removeTopic(topic)}><Trash size={16} /></button></div></div>)}</div></section><section className="teacher-review-board"><div className="teacher-review-heading"><div><p className="eyebrow">Bài gửi và kho nội dung</p><h2>Hộp Giải Pháp</h2></div><span>{entries.length} bài</span></div>{entries.length ? entries.map((entry) => <article key={entry.id}><div className="teacher-entry-copy"><small className={`entry-status ${entry.status}`}>{entryStatusLabels[entry.status] || "Chưa xác định"}</small><h3>{entry.title}</h3><p>{entry.problem}</p><small className="teacher-entry-author">Người gửi: <strong>{entry.submittedByName || "Không rõ"}</strong> · @{entry.submittedByUsername || "?"} · {entry.topicTitle || "Không có chủ đề"}</small></div><div className="teacher-review-actions"><Link className="button-secondary" to={`/hop-giai-phap/${entry.id}`}>Chi tiết</Link><button className="button-secondary" aria-label={`Sửa giải pháp ${entry.title}`} onClick={() => setEditingEntry(entry)}><PencilSimple size={17} />Chỉnh sửa</button>{entry.status !== "approved" && <button className="button-solution" onClick={() => void review(entry)}>Duyệt</button>}<button className="icon-button text-terracotta" aria-label={`Xóa giải pháp ${entry.title}`} title="Xóa giải pháp" onClick={() => void removeEntry(entry)}><Trash size={17} /></button></div></article>) : <div className="teacher-empty-entries"><p>Chưa có giải pháp nào được gửi.</p><span>Bài gửi sẽ xuất hiện cùng tên người gửi và trạng thái duyệt.</span></div>}</section>{editingEntry && <SubmitModal topics={[]} entry={editingEntry} onClose={() => setEditingEntry(null)} onDone={() => { setEditingEntry(null); void load() }} />}</div>
}
