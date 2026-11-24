import { ArrowRight, BookOpenText, ChalkboardTeacher, TreeStructure } from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { learningApi, type Lesson } from "../api/learning"
import { useFeatureFlags } from "../features/useFeatureFlags"

const spaces = [
  ["/hoc-van", BookOpenText, "Học Văn", "Đọc sâu tác phẩm, tiếng Việt và kỹ năng viết theo từng hành trình."],
  ["/so-do-tri-thuc", TreeStructure, "Sơ đồ tri thức", "Nhìn các khái niệm kết nối với nhau thay vì ghi nhớ từng mảnh rời."],
  ["/xuong-ky-nang", ChalkboardTeacher, "Xưởng kỹ năng", "Thực hành đọc, viết, lập luận và phản biện từ những tình huống cụ thể."],
] as const

export function HomePage() {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const { features, loading: featuresLoading } = useFeatureFlags()
  const visibleSpaces = spaces.filter(([path]) => {
    if (path === "/so-do-tri-thuc") return !featuresLoading && features.knowledgeMaps
    if (path === "/xuong-ky-nang") return !featuresLoading && features.writingWorkshop
    return true
  })
  useEffect(() => { void learningApi.lessons({}).then((data) => setLessons(data.lessons.slice(0, 3))).catch(() => setLessons([])) }, [])
  return <>
    <section className="hero-paper"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:py-16"><div className="self-center py-4 lg:py-8"><p className="eyebrow">Không gian học Ngữ văn THCS</p><h1 className="display-title mt-5 max-w-3xl text-5xl md:text-7xl">Học Văn,<br />hiểu đời sống.</h1><p className="mt-6 max-w-xl text-lg leading-8 text-ink/70">VLab đưa bài học ra khỏi trang vở, để học sinh đọc kỹ hơn, viết có căn cứ hơn và nhìn đời sống bằng nhiều góc độ.</p><div className="mt-8 flex flex-wrap gap-3"><Link className="button-primary" to="/hoc-van">Khám phá Học Văn <ArrowRight size={18} /></Link><Link className="button-secondary" to="/hop-giai-phap">Mở Hộp Giải Pháp</Link></div></div><div className="hero-art" role="img" aria-label="Không gian minh hoạ cho việc đọc, suy nghĩ và viết"><p className="eyebrow relative z-10 text-paper/75">VLab / 01</p><p className="hero-art-copy mt-24">Đọc.<br />Nghĩ.<br />Nói điều có lý.</p><p className="absolute bottom-7 right-7 z-10 max-w-[10rem] text-right text-sm leading-6 text-paper/85">Mỗi bài học là một điểm bắt đầu cho một cuộc đối thoại.</p></div></div></section>
    <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8 lg:py-24"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="eyebrow">Bắt đầu từ điều em muốn học</p><h2 className="display-title mt-3 text-4xl md:text-5xl">Những không gian để khám phá</h2></div><Link className="inline-flex items-center gap-2 text-sm font-semibold text-moss hover:text-terracotta" to="/hoc-van">Xem thư viện <ArrowRight size={17} /></Link></div><div className="feature-strip mt-8">{visibleSpaces.map(([to, Icon, title, text], index) => <Link key={to} to={to}><span className="text-terracotta">0{index + 1}</span><Icon className="mt-7 text-moss" size={30} /><h2>{title}</h2><p>{text}</p></Link>)}</div></section>
    <section className="border-y border-ink/15 bg-white"><div className="mx-auto max-w-7xl px-4 py-16 lg:px-8 lg:py-20"><div className="grid gap-8 lg:grid-cols-[.72fr_1.28fr]"><div><p className="eyebrow">Mới trong Học Văn</p><h2 className="display-title mt-3 text-4xl md:text-5xl">Theo dấu những bài học vừa được mở</h2><p className="mt-5 max-w-sm leading-7 text-ink/65">Bài học được sắp theo lần xuất bản và cập nhật gần nhất.</p></div><div className="grid gap-5 md:grid-cols-3">{lessons.length ? lessons.map((lesson) => <Link key={lesson.id} className="border-t-2 border-ink pt-4 transition hover:border-terracotta" to={`/hoc-van/${lesson.slug}`}><p className="text-xs font-semibold text-moss">{lesson.grade ? `Lớp ${lesson.grade}` : "Liên khối"}</p><h3 className="mt-3 font-serif text-xl font-semibold leading-tight text-ink">{lesson.title}</h3><span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-terracotta">Đọc bài <ArrowRight size={15} /></span></Link>) : <p className="md:col-span-3 text-ink/60">Bài học mới sẽ xuất hiện tại đây khi giáo viên xuất bản.</p>}</div></div></div></section>
    <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8 lg:py-24"><div className="home-solution-callout"><div><p className="eyebrow text-amber-200">Hộp Giải Pháp Học Đường</p><h2 className="display-title mt-3 text-4xl text-white md:text-5xl">Mỗi vấn đề được lắng nghe.<br />Mỗi ý tưởng có cơ hội thay đổi.</h2><p className="mt-5 max-w-2xl leading-8 text-white/80">Lắng nghe - Suy nghĩ - Hành động. Cùng tham khảo những cách làm đã được giáo viên kiểm duyệt.</p></div><div className="flex items-end md:justify-end"><Link className="button-solution" to="/hop-giai-phap">MỞ HỘP - GỬI GIẢI PHÁP <ArrowRight size={18} /></Link></div></div></section>
  </>
}
