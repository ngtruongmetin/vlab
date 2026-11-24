import {
  BookOpenText,
  Gear,
  House,
  Lightbulb,
  List,
  SignOut,
  X,
  Files,
  Users,
  TreeStructure,
} from "@phosphor-icons/react"
import { useState } from "react"
import { NavLink, Link } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { useFeatureFlags } from "../features/useFeatureFlags"

const items = [
  ["/giao-vien", "Tổng quan", House],
  ["/giao-vien/hoc-van", "Học Văn", BookOpenText],
  ["/giao-vien/so-do-tri-thuc", "Sơ đồ tri thức", TreeStructure],
  ["/giao-vien/hoc-lieu", "Thư viện học liệu", Files],
  ["/giao-vien/hop-giai-phap", "Hộp Giải Pháp", Lightbulb],
  ["/giao-vien/cau-hinh", "Cấu hình hệ thống", Gear],
  ["/giao-vien/hoc-sinh", "Quản lý học sinh", Users],
] as const

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const { features, loading: featuresLoading } = useFeatureFlags()
  const visibleItems = items.filter(([to]) => to !== "/giao-vien/so-do-tri-thuc" || (!featuresLoading && features.knowledgeMaps))
  return (
    <div className="teacher-shell">
      <aside className={"teacher-sidebar " + (open ? "open" : "")}>
        <div className="teacher-sidebar-brand">
          <Link to="/">
            V<span>Lab</span>
          </Link>
          <button
            className="icon-button lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>
        <nav>
          {visibleItems.map(([to, label, Icon]) => (
            <NavLink
              end={to === "/giao-vien"}
              onClick={() => setOpen(false)}
              key={to}
              to={to}
              className={({ isActive }) =>
                "teacher-nav-link " + (isActive ? "active" : "")
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="teacher-sidebar-footer">
          <span>{user?.displayName}</span>
          <button onClick={() => void logout()}>
            <SignOut size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>
      {open && (
        <button
          className="teacher-sidebar-overlay lg:hidden"
          aria-label="Đóng menu"
          onClick={() => setOpen(false)}
        />
      )}
      <main className="teacher-shell-main">
        <button
          className="teacher-mobile-toggle icon-button lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Mở menu"
        >
          <List size={22} />
        </button>
        {children}
      </main>
    </div>
  )
}
