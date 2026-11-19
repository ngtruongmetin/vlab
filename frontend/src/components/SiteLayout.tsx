import { BookOpenText, ChalkboardTeacher, Lightbulb, List, SignOut, Student, TreeStructure, X } from "@phosphor-icons/react"
import { useState } from "react"
import { Link, NavLink, Outlet } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"

const links = [
  ["/hoc-van", "Học Văn", BookOpenText],
  ["/xuong-ky-nang", "Xưởng kỹ năng", ChalkboardTeacher],
  ["/hop-giai-phap", "Hộp Giải Pháp", Lightbulb],
  ["/san-choi", "Sân chơi", Student],
  ["/so-do-tri-thuc", "Sơ đồ tri thức", TreeStructure],
] as const

export function SiteLayout() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  return <div className="min-h-[100dvh] bg-[#f8fbfd] text-ink">
    <header className="border-b border-sky-100 bg-white/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
        <Link className="flex items-center gap-2 font-bold text-sky" to="/">V<span className="text-ink">Lab</span></Link>
        <nav className="hidden items-center gap-5 lg:flex">{links.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `text-sm font-medium ${isActive ? "text-sky" : "text-slate-600 hover:text-ink"}`}>{label}</NavLink>)}</nav>
        <div className="hidden items-center gap-3 lg:flex">{user ? <><Link className="text-sm font-medium text-ink" to={user.role === "teacher" ? "/giao-vien/hoc-van" : "/hoc-sinh"}>{user.displayName}</Link><button aria-label="Đăng xuất" className="icon-button" onClick={() => void logout()}><SignOut size={20} /></button></> : <Link className="button-primary" to="/dang-nhap">Đăng nhập</Link>}</div>
        <button aria-label={open ? "Đóng menu" : "Mở menu"} className="icon-button lg:hidden" onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <List size={22} />}</button>
      </div>
      {open && <nav className="border-t border-sky-100 bg-white px-4 py-3 lg:hidden">{links.map(([to, label, Icon]) => <NavLink onClick={() => setOpen(false)} key={to} to={to} className="mobile-link"><Icon size={20} />{label}</NavLink>)}<Link onClick={() => setOpen(false)} className="mobile-link" to={user ? (user.role === "teacher" ? "/giao-vien/hoc-van" : "/hoc-sinh") : "/dang-nhap"}>{user ? "Không gian của tôi" : "Đăng nhập"}</Link></nav>}
    </header>
    <main><Outlet /></main>
  </div>
}
