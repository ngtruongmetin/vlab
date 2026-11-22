import { Link } from "react-router-dom"

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-4 py-7 lg:px-8">
        <div>
          <Link className="font-serif text-xl font-semibold text-moss" to="/">
            V<span className="text-ink">Lab</span>
          </Link>
          <p className="mt-1 text-sm text-ink/55">Nền tảng học Ngữ văn THCS.</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink/65">
          <Link to="/hoc-van">Học Văn</Link>
          <Link to="/hoc-lieu">Học liệu</Link>
          <Link to="/hop-giai-phap">Hộp Giải Pháp</Link>
          <Link to="/giao-vien">Góc giáo viên</Link>
        </nav>
        <small className="text-ink/45">© {new Date().getFullYear()} VLab</small>
      </div>
    </footer>
  )
}
