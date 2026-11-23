import {
  ArrowRight,
  Trash,
  CheckCircle,
  Plus,
  ShieldWarning,
  Sparkle,
  X,
} from "@phosphor-icons/react"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { Link } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import {
  solutionsApi,
  type SolutionEntry,
  type SolutionPayload,
  type SolutionTopic,
} from "../api/solutions"
import { Selector } from "../components/Selector"

const categoryMeta = [
  { value: "listen", label: "Vấn đề cần lắng nghe" },
  { value: "perspective", label: "Góc nhìn đa chiều" },
  { value: "idea", label: "Ý tưởng giải pháp" },
  { value: "featured", label: "Giải pháp được quan tâm" },
]
export const blank: SolutionPayload = {
  title: "",
  problem: "",
  evidence: "",
  perspectives: "",
  solution: "",
  actionSteps: "",
  followUp: "",
  avoidNote: "",
  sourceNote: "",
  safetyChecked: false,
}

export function SolutionsPage() {
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  const [topics, setTopics] = useState<SolutionTopic[]>([])
  const [category, setCategory] = useState("")
  const [submitOpen, setSubmitOpen] = useState(false)
  const load = useCallback(() => {
    void solutionsApi
      .entries(category ? { category } : {})
      .then((data) => setEntries(data.entries))
    void solutionsApi.topics().then((data) => setTopics(data.topics))
  }, [category])
  useEffect(load, [load])
  useEffect(() => {
    if (!submitOpen) return
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSubmitOpen(false)
    }
    document.addEventListener("keydown", close)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", close)
      document.body.style.overflow = ""
    }
  }, [submitOpen])
  const openSubmit = () => setSubmitOpen(true)
  return (
    <section className="solutions-page">
      <header className="solutions-hero">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-[1.25fr_.75fr] lg:px-8 lg:py-16">
          <div>
            <p className="eyebrow text-amber-200">
              Hộp Giải Pháp Học Đường Online
            </p>
            <h1>
              Mỗi vấn đề được lắng nghe.
              <br />
              Mỗi ý tưởng có cơ hội thay đổi.
            </h1>
            <p>
              Lắng nghe - Suy nghĩ - Hành động. Một nơi an toàn để tra cứu cách
              làm đã được giáo viên kiểm duyệt.
            </p>
            <button className="button-solution mt-8" onClick={openSubmit}>
              MỞ HỘP - GỬI GIẢI PHÁP <ArrowRight size={18} />
            </button>
          </div>
          <aside className="solution-hero-aside">
            <span>Quy trình chung</span>
            <strong>04 bước</strong>
            <p>Không phán xét người viết. Góp ý vào vấn đề và ý tưởng.</p>
          </aside>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <div className="solution-safety-banner">
          <ShieldWarning size={24} />
          <div>
            <strong>An toàn trước tiên</strong>
            <p>
              Không chia sẻ tên, hình ảnh, tài khoản hay thông tin riêng tư. Đây
              không phải kênh báo tin khẩn cấp.
            </p>
          </div>
        </div>
        <div className="solution-steps">
          <Step
            color="red"
            index="01"
            title="Nhận diện"
            text="Mô tả trung tính, không nêu danh tính."
          />
          <Step
            color="yellow"
            index="02"
            title="Thấu hiểu"
            text="Kiểm chứng dữ kiện, nghe nhiều góc nhìn."
          />
          <Step
            color="blue"
            index="03"
            title="Đề xuất"
            text="Phản biện tôn trọng, chọn giải pháp phù hợp."
          />
          <Step
            color="green"
            index="04"
            title="Hành động"
            text="Thử nghiệm, theo dõi và điều chỉnh."
          />
        </div>
        <Discover
          entries={entries}
          category={category}
          setCategory={setCategory}
        />
        <div className="mt-10 text-center">
          <button className="button-solution" onClick={openSubmit}>Gửi giải pháp <ArrowRight size={18} /></button>
        </div>
      </div>
      {submitOpen && (
        <SubmitModal
          topics={topics}
          onClose={() => setSubmitOpen(false)}
          onDone={() => {
            setSubmitOpen(false)
            load()
          }}
        />
      )}
    </section>
  )
}

function Step({
  color,
  index,
  title,
  text,
}: {
  color: string
  index: string
  title: string
  text: string
}) {
  return (
    <div className={`solution-step ${color}`}>
      <span>{index}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  )
}
function Discover({
  entries,
  category,
  setCategory,
}: {
  entries: SolutionEntry[]
  category: string
  setCategory: (value: string) => void
}) {
  const featured = entries.find((entry) => entry.featured)
  return (
    <div className="solution-workspace">
      <aside className="solution-directory">
        <p className="eyebrow">Tra cứu đã kiểm duyệt</p>
        <button
          className={!category ? "active" : ""}
          onClick={() => setCategory("")}
        >
          Tất cả nội dung <span>{entries.length}</span>
        </button>
        {categoryMeta.map((item) => (
          <button
            key={item.value}
            className={category === item.value ? "active" : ""}
            onClick={() => setCategory(item.value)}
          >
            {item.label}
          </button>
        ))}
      </aside>
      <div>
        <div className="solution-browse-head">
          <div>
            <p className="eyebrow">Năm chuyên mục</p>
            <h2>
              {category
                ? categoryMeta.find((item) => item.value === category)?.label
                : "Những cách làm đáng tham khảo"}
            </h2>
          </div>
          {featured && (
            <Link
              className="featured-link"
              to={`/hop-giai-phap/${featured.id}`}
            >
              <Sparkle size={18} /> Giải pháp được quan tâm
            </Link>
          )}
        </div>
        <div className="solution-grid">
          {entries.length ? (
            entries.map((entry) => (
              <Link key={entry.id} to={`/hop-giai-phap/${entry.id}`}>
                <div>
                  {entry.categories.map((item) => (
                    <span key={item}>
                      {
                        categoryMeta.find(
                          (candidate) => candidate.value === item
                        )?.label
                      }
                    </span>
                  ))}
                </div>
                <small>
                  {entry.publicCode} ·{" "}
                  {entry.approvedAt &&
                    new Date(entry.approvedAt).toLocaleDateString("vi-VN")}
                </small>
                <h3>{entry.title}</h3>
                <p>{entry.problem}</p>
                <section>
                  <strong>Hướng làm</strong>
                  <p>{entry.solution}</p>
                </section>
              </Link>
            ))
          ) : (
            <div className="empty-state">
              <h2>Chưa có nội dung phù hợp</h2>
              <p>
                Giáo viên sẽ đưa những đề xuất phù hợp vào đây sau khi duyệt.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
function SubmitModal({
  topics,
  onClose,
  onDone,
}: {
  topics: SolutionTopic[]
  onClose: () => void
  onDone: () => void
}) {
  const { user } = useAuth()
  return (
    <div
      className="solution-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="solution-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-title"
      >
        <div className="solution-modal-head">
          <div>
            <p className="eyebrow">
              Tự nguyện · Ẩn danh công khai · Chờ giáo viên kiểm duyệt
            </p>
            <h2 id="submit-title">Đặt một vấn đề vào Hộp Giải Pháp</h2>
          </div>
          <button className="icon-button" aria-label="Đóng" onClick={onClose}>
            <X size={21} />
          </button>
        </div>
        {user ? (
          <Submit topics={topics} onDone={onDone} />
        ) : (
          <div className="solution-panel">
            <h3 className="font-serif text-2xl font-semibold">
              Đăng nhập để gửi đề xuất
            </h3>
            <p className="mt-3 leading-7 text-ink/70">
              Đăng nhập giúp lưu đề xuất, nhận phản hồi và xem trạng thái chỉnh
              sửa sau này.
            </p>
            <Link className="button-primary mt-5 inline-flex" to="/dang-nhap">
              Đăng nhập
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
function Submit({
  topics,
  onDone,
}: {
  topics: SolutionTopic[]
  onDone: () => void
}) {
  const [form, setForm] = useState<SolutionPayload>(blank)
  const update = <K extends keyof SolutionPayload>(
    key: K,
    value: SolutionPayload[K]
  ) => setForm((current) => ({ ...current, [key]: value }))
  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      await solutionsApi.submit({
        ...form,
        title: form.problem.trim().slice(0, 120) || "Đề xuất học đường",
      })
      toast.success("Đề xuất đã vào hàng chờ giáo viên.")
      setForm(blank)
      onDone()
    } catch (error: unknown) {
      toast.error(
        (error as { response?: { data?: { error?: string } } }).response?.data
          ?.error || "Không thể gửi đề xuất."
      )
    }
  }
  return (
    <form className="solution-form" onSubmit={submit}>
      {topics.length ? (
        <Selector
          label="Chọn chủ đề tình huống *"
          value={form.topicId || ""}
          onChange={(value) => update("topicId", value ? Number(value) : null)}
          options={topics.map((topic) => ({
            value: topic.id,
            label: topic.title,
          }))}
          placeholder="Chọn một chủ đề"
          required
        />
      ) : (
        <div className="solution-panel">
          <strong>Chưa có chủ đề để gửi</strong>
          <p className="mt-2">Giáo viên chưa mở chủ đề tình huống nào.</p>
        </div>
      )}
      <label>
        Bước 1 - Vấn đề cần giải quyết *
        <textarea
          value={form.problem}
          onChange={(event) => update("problem", event.target.value)}
          placeholder="Không ghi tên, ảnh, số điện thoại, tài khoản hoặc thông tin riêng tư."
          required
        />
      </label>
      <label>
        Bước 2 - Dữ kiện và nguyên nhân
        <textarea
          value={form.evidence}
          onChange={(event) => update("evidence", event.target.value)}
          placeholder="Phân biệt điều đã biết với suy đoán."
        />
      </label>
      <label>
        Bước 2-3 - Góc nhìn khác nhau
        <textarea
          value={form.perspectives}
          onChange={(event) => update("perspectives", event.target.value)}
        />
      </label>
      <label>
        Bước 3 - Giải pháp đề xuất *
        <textarea
          value={form.solution}
          onChange={(event) => update("solution", event.target.value)}
          required
        />
      </label>
      <label>
        Bước 4 - Việc có thể làm *
        <textarea
          value={form.actionSteps}
          onChange={(event) => update("actionSteps", event.target.value)}
          required
        />
      </label>
      <label>
        Theo dõi / điều chỉnh
        <textarea
          value={form.followUp}
          onChange={(event) => update("followUp", event.target.value)}
        />
      </label>
      <label>
        Điều cần tránh
        <textarea
          value={form.avoidNote}
          onChange={(event) => update("avoidNote", event.target.value)}
        />
      </label>
      <label>
        Nguồn tham khảo
        <input
          value={form.sourceNote}
          onChange={(event) => update("sourceNote", event.target.value)}
        />
      </label>
      <label className="safety-check">
        <input
          type="checkbox"
          checked={form.safetyChecked}
          onChange={(event) => update("safetyChecked", event.target.checked)}
        />
        Em đã tự rà soát bốn bước, không đưa dữ liệu định danh và chỉ đề xuất
        cách làm an toàn.
      </label>
      <button
        className="button-solution justify-self-end"
        disabled={!form.safetyChecked || !form.topicId || !topics.length}
      >
        Gửi chờ giáo viên kiểm duyệt
      </button>
    </form>
  )
}

export function MyEntries() {
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  useEffect(() => {
    void solutionsApi.myEntries().then((data) => setEntries(data.entries))
  }, [])
  return (
    <section className="dashboard-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Hộp Giải Pháp</p>
          <h2>Đề xuất của tôi</h2>
        </div>
        <Link className="button-secondary" to="/hop-giai-phap">
          Khám phá
        </Link>
      </div>
      <div className="my-entries">
        {entries.length ? (
          entries.map((entry) => (
            <article key={entry.id}>
              <div>
                <small className={`entry-status ${entry.status}`}>
                  {entry.status === "pending"
                    ? "Đang chờ duyệt"
                    : entry.status === "changes_requested"
                      ? "Cần chỉnh sửa"
                      : entry.status === "approved"
                        ? "Đã duyệt"
                        : entry.status}
                </small>
                <h2>{entry.title}</h2>
                {entry.teacherNote && (
                  <p className="teacher-note">
                    Phản hồi giáo viên: {entry.teacherNote}
                  </p>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="form-note">Em chưa có đề xuất nào.</p>
        )}
      </div>
    </section>
  )
}

export function TeacherWorkspace() {
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  const [topics, setTopics] = useState<Array<SolutionTopic>>([])
  const [title, setTitle] = useState("")
  const [prompt, setPrompt] = useState("")
  const load = () => {
    void solutionsApi.teacherEntries().then((data) => setEntries(data.entries))
    void solutionsApi.teacherTopics().then((data) => setTopics(data.topics))
  }
  useEffect(load, [])
  return (
    <div className="teacher-workspace">
      <section className="teacher-create-topic">
        <p className="eyebrow">Chủ đề giáo viên</p>
        <h2>Mở một cuộc thảo luận có định hướng</h2>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Tên chủ đề"
        />
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Câu hỏi định hướng"
          rows={2}
        />
        <button
          className="button-primary"
          disabled={!title.trim()}
          onClick={() =>
            void solutionsApi.createTopic({ title, prompt }).then(() => {
              setTitle("")
              setPrompt("")
              load()
            })
          }
        >
          <Plus size={17} />
          Tạo chủ đề
        </button>
        <div className="topic-list">
          {topics.map((topic) => (
            <div key={topic.id}>
              <span>{topic.title}</span>
              <button
                className="icon-button text-terracotta"
                title="Xóa chủ đề"
                onClick={() => {
                  if (window.confirm("Xóa chủ đề này?"))
                    void solutionsApi.deleteTopic(topic.id).then(load)
                }}
              >
                <Trash size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="teacher-review-board">
        <div>
          <p className="eyebrow">Hàng chờ và kho nội dung</p>
          <h2>Điều hành nội dung</h2>
        </div>
        {entries.map((entry) => (
          <article key={entry.id}>
            <div>
              <small className={`entry-status ${entry.status}`}>
                {entry.status}
              </small>
              <h3>{entry.title}</h3>
              <p>{entry.problem}</p>
            </div>
            <div className="teacher-review-actions">
              <button
                className="button-secondary"
                onClick={() =>
                  void solutionsApi
                    .review(entry.id, {
                      status: "changes_requested",
                      teacherNote:
                        "Vui lòng bổ sung dữ kiện hoặc điều chỉnh cách diễn đạt để bảo đảm an toàn.",
                      categories: [],
                      featured: false,
                    })
                    .then(load)
                }
              >
                Yêu cầu sửa
              </button>
              <button
                className="button-solution"
                onClick={() =>
                  void solutionsApi
                    .review(entry.id, {
                      status: "approved",
                      teacherNote: "",
                      categories: ["listen", "idea"],
                      featured: false,
                    })
                    .then(load)
                }
              >
                <CheckCircle size={17} />
                Duyệt
              </button>
              <button
                className="icon-button text-terracotta"
                title="Xóa đề xuất"
                onClick={() => {
                  if (window.confirm("Xóa đề xuất này?"))
                    void solutionsApi.deleteEntry(entry.id).then(load)
                }}
              >
                <Trash size={17} />
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
