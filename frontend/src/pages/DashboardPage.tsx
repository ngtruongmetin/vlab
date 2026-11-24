import { ArrowRight, BookOpenText, Chalkboard, ClockCounterClockwise, Files, Gear, Lightbulb, Sparkle, TreeStructure } from "@phosphor-icons/react"
import { useCallback, useEffect, useState } from "react"
import toast from "react-hot-toast"
import { Link } from "react-router-dom"
import { solutionsApi, type SolutionEntry } from "../api/solutions"
import { useAuth } from "../auth/AuthContext"
import { MyEntries } from "./SolutionsPage"
import { TeacherShell } from "../components/TeacherShell"
import { readLearningHistory, type LearningVisit } from "../utils/learningHistory"
import { useFeatureFlags } from "../features/useFeatureFlags"
import type { LearningModuleFeatures } from "../api/learning"
import { ChangePasswordForm } from "../components/ChangePasswordForm"

type TeacherFeature = { title: string; description: string; path?: string; icon: typeof BookOpenText; active: boolean; feature?: keyof LearningModuleFeatures }

const teacherFeatures: TeacherFeature[] = [
  { title: "Học Văn", description: "Xây dựng bài học, học liệu, danh mục, lớp học và tài khoản học sinh.", path: "/giao-vien/hoc-van", icon: BookOpenText, active: true },
  { title: "Hộp Giải Pháp", description: "Mở chủ đề, kiểm duyệt đề xuất và quản lý kho nội dung đã được duyệt.", path: "/giao-vien/hop-giai-phap", icon: Lightbulb, active: true },
  { title: "Thư viện học liệu", description: "Quản lý học liệu dùng chung và gắn vào các bài học phù hợp.", path: "/giao-vien/hoc-lieu", icon: Files, active: true },
  { title: "Cấu hình hệ thống", description: "Quản lý chính sách tài khoản và thiết lập chung của nền tảng.", path: "/giao-vien/cau-hinh", icon: Gear, active: true },
  { title: "Sơ đồ tri thức", description: "Tổ chức khái niệm, tác phẩm và kỹ năng thành mạng lưới trực quan.", icon: TreeStructure, active: false, feature: "knowledgeMaps" },
  { title: "Xưởng kỹ năng", description: "Thiết kế hoạt động rèn đọc hiểu, viết, lập luận và phản biện.", icon: Chalkboard, active: false, feature: "writingWorkshop" },
  { title: "Sân chơi", description: "Tạo các thử thách tương tác để việc học Ngữ văn chủ động hơn.", icon: Sparkle, active: false, feature: "playground" },
]

export function DashboardPage() {
  const { user } = useAuth()
  const { features, loading: featuresLoading } = useFeatureFlags()
  const isTeacher = user?.role === "teacher"
  if (!isTeacher) return <StudentDashboard accountId={user?.id || ""} displayName={user?.displayName || "em"} />
  const visibleTeacherFeatures = teacherFeatures.filter((feature) => !feature.feature || (!featuresLoading && features[feature.feature]))
  return <TeacherShell><section className="mx-auto max-w-7xl px-4 py-14 lg:px-8"><div className="teacher-heading"><div><p className="eyebrow">Góc giáo viên</p><h1>Chào {user?.displayName}</h1><p>Chọn một không gian để bắt đầu quản lý nội dung và hoạt động học tập.</p></div></div><div className="teacher-dashboard-grid">{visibleTeacherFeatures.map((feature) => <FeatureCard key={feature.title} {...feature} />)}</div><ChangePasswordForm /></section></TeacherShell>
}

function StudentDashboard({ accountId, displayName }: { accountId: number | string; displayName: string }) {
  const [history, setHistory] = useState<LearningVisit[]>([])
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  const [loadingEntries, setLoadingEntries] = useState(true)
  const [entryError, setEntryError] = useState(false)
  const loadEntries = useCallback(async () => {
    setLoadingEntries(true)
    setEntryError(false)
    try {
      const data = await solutionsApi.myEntries()
      setEntries(data.entries)
    } catch {
      setEntryError(true)
      toast.error("Không thể tải lịch sử đóng góp.")
    } finally {
      setLoadingEntries(false)
    }
  }, [])
  useEffect(() => {
    setHistory(readLearningHistory(accountId))
    void loadEntries()
  }, [accountId, loadEntries])
  const pendingCount = entries.filter((entry) => entry.status === "pending").length
  return <section className="student-dashboard mx-auto max-w-7xl px-4 py-10 lg:px-8 lg:py-14">
    <header className="student-welcome"><div><p className="eyebrow">Không gian học tập</p><h1>Chào, {displayName}</h1><p>Bài em đã đọc và những điều em đã đóng góp được lưu tại đây.</p></div><Link className="button-primary" to="/hoc-van"><BookOpenText size={19} />Mở Học Văn</Link></header>
    <dl className="student-summary"><div><dt>Bài đã ghé</dt><dd>{history.length}</dd></div><div><dt>Giải pháp đã gửi</dt><dd>{entries.length}</dd></div><div><dt>Đang chờ duyệt</dt><dd>{pendingCount}</dd></div></dl>
    <div className="student-home-grid"><section className="student-history"><div className="student-section-heading"><div><p className="eyebrow">Hành trình học</p><h2>Học gần đây</h2></div><ClockCounterClockwise size={24} /></div>{history.length ? <ol>{history.slice(0, 5).map((visit, index) => <li key={visit.slug}><span className="student-history-number">{String(index + 1).padStart(2, "0")}</span><div><Link to={`/hoc-van/${visit.slug}`}>{visit.title}</Link><small>{[visit.grade ? `Lớp ${visit.grade}` : "Liên khối", visit.group, new Date(visit.visitedAt).toLocaleDateString("vi-VN")].filter(Boolean).join(" · ")}</small></div><Link className="student-history-open" aria-label={`Mở bài ${visit.title}`} to={`/hoc-van/${visit.slug}`}><ArrowRight size={18} /></Link></li>)}</ol> : <div className="student-empty-history"><p>Những bài em mở sẽ hiện ở đây.</p><Link to="/hoc-van">Tìm bài học đầu tiên <ArrowRight size={16} /></Link></div>}</section>
      <aside className="student-explore"><p className="eyebrow">Khám phá</p><h2>Em muốn làm gì tiếp?</h2><Link to="/hoc-van"><BookOpenText size={20} /><span><strong>Học Văn</strong><small>Bài học và mục tiêu</small></span><ArrowRight size={18} /></Link><Link to="/hoc-lieu"><Files size={20} /><span><strong>Học liệu</strong><small>Tài liệu đọc và tham khảo</small></span><ArrowRight size={18} /></Link><Link to="/hop-giai-phap"><Lightbulb size={20} /><span><strong>Hộp Giải Pháp</strong><small>Đọc và gửi ý tưởng</small></span><ArrowRight size={18} /></Link></aside>
    </div>
    {entryError ? <section className="student-contributions"><h2>Lịch sử đóng góp</h2><p>Không tải được bài đã gửi.</p><button className="button-secondary mt-4" onClick={() => void loadEntries()}>Thử lại</button></section> : loadingEntries ? <section className="student-contributions"><h2>Lịch sử đóng góp</h2><div className="student-loading-line" /></section> : <MyEntries entries={entries} onRefresh={() => void loadEntries()} />}
    <ChangePasswordForm />
  </section>
}

function FeatureCard({ title, description, path, icon: Icon, active }: TeacherFeature) {
  const content = <><div className="teacher-feature-icon"><Icon size={27} weight="duotone" /></div><div className="mt-7 flex items-start justify-between gap-3"><h2>{title}</h2><span className={active ? "feature-status active" : "feature-status"}>{active ? "Đang hoạt động" : "Sắp ra mắt"}</span></div><p>{description}</p>{active && <span className="teacher-feature-cta">Mở không gian <span aria-hidden="true">→</span></span>}</>
  return active && path ? <Link className="teacher-feature-card active" to={path}>{content}</Link> : <div className="teacher-feature-card">{content}</div>
}
