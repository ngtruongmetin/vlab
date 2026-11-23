import { ArrowLeft, ArrowRight, PencilSimple } from "@phosphor-icons/react"
import { useCallback, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { solutionsApi, type SolutionEntry } from "../api/solutions"
import { SubmitModal } from "./SolutionsPage"

const steps = [
  ["Vấn đề cần lắng nghe", "problem"],
  ["Góc nhìn đa chiều", "evidence"],
  ["Ý tưởng giải pháp", "solution"],
  ["Giải pháp được quan tâm", "actionSteps"],
  ["Nhật ký thay đổi", "followUp"],
] as const

export function SolutionEntryPage() {
  const { id = "" } = useParams()
  const { user } = useAuth()
  const [entry, setEntry] = useState<SolutionEntry | null>(null)
  const [active, setActive] = useState(0)
  const [error, setError] = useState("")
  const [editing, setEditing] = useState(false)

  const load = useCallback(() => {
    void solutionsApi.entry(Number(id))
      .then((data) => setEntry(data.entry))
      .catch(() => setError("Nội dung không tồn tại hoặc chưa được duyệt."))
  }, [id])

  useEffect(() => { load() }, [load])

  if (error) return <section className="page-status">{error}</section>
  if (!entry) return <section className="page-status">Đang tải nội dung...</section>

  const field = steps[active][1] as keyof SolutionEntry
  const text = String(entry[field] || "")
  const canEdit = user?.role === "teacher" || entry.submittedBy === user?.id

  return (
    <>
      <article className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
        <Link className="back-link" to="/hop-giai-phap">
          <ArrowLeft size={18} />Hộp Giải Pháp
        </Link>
        <header className="solution-entry-header">
          <small>{entry.publicCode} · {entry.topicTitle || "Chủ đề học đường"}</small>
          <div className="solution-entry-title-row">
            <h1>{entry.title}</h1>
            {canEdit && <button className="button-secondary" onClick={() => setEditing(true)}><PencilSimple size={17} />Chỉnh sửa giải pháp</button>}
          </div>
          <p>Đọc từng quá trình để theo dõi cách vấn đề được phân tích và giải quyết.</p>
          {user?.role === "teacher" && <p className="solution-entry-author">Người gửi: <strong>{entry.submittedByName || "Không rõ"}</strong> · @{entry.submittedByUsername || "?"}</p>}
        </header>
        <nav className="process-timeline entry-timeline">
          {steps.map((item, index) => <button key={item[1]} className={index === active ? "active" : ""} onClick={() => setActive(index)}><span>{index + 1}</span>{item[0]}</button>)}
        </nav>
        <section className="solution-process-reader">
          <p className="eyebrow">Quá trình {active + 1}/5</p>
          <h2>{steps[active][0]}</h2>
          {text ? <p>{text}</p> : <p className="text-ink/55">Phần này sẽ được bổ sung sau khi giải pháp được áp dụng.</p>}
          <div className="mt-8 flex justify-between">
            <button className="button-secondary" disabled={!active} onClick={() => setActive((value) => value - 1)}><ArrowLeft size={17} />Trước</button>
            <button className="button-solution" disabled={active === steps.length - 1} onClick={() => setActive((value) => value + 1)}>Tiếp <ArrowRight size={17} /></button>
          </div>
        </section>
      </article>
      {editing && <SubmitModal topics={[]} entry={entry} onClose={() => setEditing(false)} onDone={() => { setEditing(false); load() }} />}
    </>
  )
}
