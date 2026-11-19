import { ArrowRight, BookOpenText, Lightbulb, TreeStructure } from "@phosphor-icons/react"
import { Link } from "react-router-dom"

export function HomePage() {
  return <>
    <section className="hero-grid"><div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-24"><div className="self-center"><p className="eyebrow">Không gian học Ngữ văn THCS</p><h1 className="mt-4 text-4xl font-bold leading-tight text-ink md:text-6xl">Học Văn, hiểu đời sống.</h1><p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">VLab kết nối bài học, kỹ năng lập luận và những vấn đề thật quanh trường học.</p><div className="mt-8 flex flex-wrap gap-3"><Link className="button-primary" to="/hoc-van">Khám phá Học Văn <ArrowRight size={18} /></Link><Link className="button-secondary" to="/hop-giai-phap">Mở Hộp Giải Pháp</Link></div></div><div className="hero-visual" aria-hidden="true"><div className="visual-note note-one">Luận điểm</div><div className="visual-note note-two">Dẫn chứng</div><div className="visual-core">Ý tưởng</div><span className="visual-line line-one" /><span className="visual-line line-two" /><span className="visual-line line-three" /></div></div></section>
    <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8"><p className="eyebrow">Bắt đầu từ điều em muốn học</p><div className="mt-6 grid gap-4 md:grid-cols-3"><Feature to="/hoc-van" icon={<BookOpenText size={28} />} title="Học Văn" text="Khám phá tác phẩm, tiếng Việt và kỹ năng viết theo từng khối lớp." /><Feature to="/so-do-tri-thuc" icon={<TreeStructure size={28} />} title="Sơ đồ tri thức" text="Nhìn thấy các ý tưởng liên kết thay vì ghi nhớ từng mảnh rời." /><Feature to="/hop-giai-phap" icon={<Lightbulb size={28} />} title="Hộp Giải Pháp" text="Lắng nghe vấn đề, phân tích nhiều chiều và đề xuất hành động." /></div></section>
  </>
}

function Feature({ to, icon, title, text }: { to: string; icon: React.ReactNode; title: string; text: string }) {
  return <Link to={to} className="feature-link"><span className="feature-icon">{icon}</span><h2>{title}</h2><p>{text}</p><span className="feature-more">Khám phá <ArrowRight size={16} /></span></Link>
}
