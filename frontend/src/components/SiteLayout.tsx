import {
  BookOpenText,
  ChalkboardTeacher,
  Lightbulb,
  List,
  SignOut,
  Student,
  TreeStructure,
  X,
} from "@phosphor-icons/react"
import { useState } from "react"
import { Link, NavLink, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { useFeatureFlags } from "../features/useFeatureFlags"
import { SiteFooter } from "./SiteFooter"

const links = [
  ["/hoc-van", "Học Văn", BookOpenText],
  ["/hoc-lieu", "Học liệu", BookOpenText],
  ["/xuong-ky-nang", "Xưởng kỹ năng", ChalkboardTeacher],
  ["/hop-giai-phap", "Hộp Giải Pháp", Lightbulb],
  ["/san-choi", "Sân chơi", Student],
  ["/so-do-tri-thuc", "Sơ đồ tri thức", TreeStructure],
] as const

export function SiteLayout() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const { features, loading: featuresLoading } = useFeatureFlags()
  const location = useLocation()
  const homePath = user?.role === "teacher" ? "/giao-vien" : "/hoc-sinh"
  const visibleLinks = links.filter(([to]) => {
    if (to === "/xuong-ky-nang") return !featuresLoading && features.writingWorkshop
    if (to === "/san-choi") return !featuresLoading && features.playground
    if (to === "/so-do-tri-thuc") return !featuresLoading && features.knowledgeMaps
    return true
  })
  if (location.pathname.startsWith("/giao-vien")) return <Outlet />
  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <header className="border-b-2 border-ink bg-paper/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Link
            className="flex items-baseline gap-1 font-serif text-2xl font-semibold text-moss"
            to="/"
          >
            V<span className="text-ink">Lab</span>
            <span className="ml-1 font-sans text-[10px] font-bold uppercase tracking-[.14em] text-terracotta">
              Ngữ văn
            </span>
          </Link>
          <nav className="hidden items-center gap-5 lg:flex">
            {visibleLinks.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `border-b-2 py-1 text-sm font-semibold ${isActive ? "border-terracotta text-ink" : "border-transparent text-ink/60 hover:border-ink/25 hover:text-ink"}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <>
                <Link className="text-sm font-semibold text-ink" to={homePath}>
                  {user.displayName}
                </Link>
                <button
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="icon-button"
                  onClick={() => void logout()}
                >
                  <SignOut size={20} />
                </button>
              </>
            ) : (
              <Link className="button-primary !px-4 !py-2.5" to="/dang-nhap">
                Đăng nhập
              </Link>
            )}
          </div>
          <button
            aria-label={open ? "Đóng menu" : "Mở menu"}
            className="icon-button lg:hidden"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <List size={22} />}
          </button>
        </div>
        {open && (
          <nav className="border-t border-ink/15 bg-white px-4 py-3 lg:hidden">
            {visibleLinks.map(([to, label, Icon]) => (
              <NavLink
                onClick={() => setOpen(false)}
                key={to}
                to={to}
                className="mobile-link"
              >
                <Icon size={20} />
                {label}
              </NavLink>
            ))}
            <Link
              onClick={() => setOpen(false)}
              className="mobile-link"
              to={user ? homePath : "/dang-nhap"}
            >
              {user ? "Không gian của tôi" : "Đăng nhập"}
            </Link>
          </nav>
        )}
      </header>
      <main>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
