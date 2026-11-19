import { Navigate, Outlet } from "react-router-dom"
import type { Role } from "./AuthContext"
import { useAuth } from "./AuthContext"

export function RequireRole({ roles }: { roles: Role[] }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-status">Đang chuẩn bị không gian học tập...</div>
  if (!user) return <Navigate to="/dang-nhap" replace />
  if (!roles.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}
