import { BookOpenText, Chalkboard, Gear, Lightbulb, Sparkle, TreeStructure, Files } from "@phosphor-icons/react"
import { Link } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { MyEntries } from "./SolutionsPage"
import { TeacherShell } from "../components/TeacherShell"

const teacherFeatures = [
  { title: "Học Văn", description: "Xây dựng bài học, học liệu, danh mục, lớp học và tài khoản học sinh.", path: "/giao-vien/hoc-van", icon: BookOpenText, active: true },
  { title: "Hộp Giải Pháp", description: "Mở chủ đề, kiểm duyệt đề xuất và quản lý kho nội dung đã được duyệt.", path: "/giao-vien/hop-giai-phap", icon: Lightbulb, active: true },
  { title: "Thư viện học liệu", description: "Quản lý học liệu dùng chung và gắn vào các bài học phù hợp.", path: "/giao-vien/hoc-lieu", icon: Files, active: true },
  { title: "Cấu hình hệ thống", description: "Quản lý chính sách tài khoản và thiết lập chung của nền tảng.", path: "/giao-vien/cau-hinh", icon: Gear, active: true },
  { title: "Sơ đồ tri thức", description: "Tổ chức khái niệm, tác phẩm và kỹ năng thành mạng lưới trực quan.", icon: TreeStructure, active: false },
  { title: "Xưởng kỹ năng", description: "Thiết kế hoạt động rèn đọc hiểu, viết, lập luận và phản biện.", icon: Chalkboard, active: false },
  { title: "Sân chơi", description: "Tạo các thử thách tương tác để việc học Ngữ văn chủ động hơn.", icon: Sparkle, active: false },
]

export function DashboardPage() {
  const { user } = useAuth()
  const isTeacher = user?.role === "teacher"
  if (!isTeacher) return <section className="mx-auto max-w-7xl px-4 py-14 lg:px-8"><p className="eyebrow">Không gian học tập</p><h1 className="mt-3 text-4xl font-bold text-ink">Chào {user?.displayName}</h1><p className="mt-4 max-w-2xl text-lg text-slate-600">Tiến độ học tập, bài luyện và hoạt động của em sẽ xuất hiện ở đây.</p><div className="mt-10"><MyEntries /></div></section>
  return <TeacherShell><section className="mx-auto max-w-7xl px-4 py-14 lg:px-8"><div className="teacher-heading"><div><p className="eyebrow">Góc giáo viên</p><h1>Chào {user?.displayName}</h1><p>Chọn một không gian để bắt đầu quản lý nội dung và hoạt động học tập.</p></div></div><div className="teacher-dashboard-grid">{teacherFeatures.map((feature) => <FeatureCard key={feature.title} {...feature} />)}</div></section></TeacherShell>
}

function FeatureCard({ title, description, path, icon: Icon, active }: (typeof teacherFeatures)[number]) {
  const content = <><div className="teacher-feature-icon"><Icon size={27} weight="duotone" /></div><div className="mt-7 flex items-start justify-between gap-3"><h2>{title}</h2><span className={active ? "feature-status active" : "feature-status"}>{active ? "Đang hoạt động" : "Sắp ra mắt"}</span></div><p>{description}</p>{active && <span className="teacher-feature-cta">Mở không gian <span aria-hidden="true">→</span></span>}</>
  return active && path ? <Link className="teacher-feature-card active" to={path}>{content}</Link> : <div className="teacher-feature-card">{content}</div>
}
