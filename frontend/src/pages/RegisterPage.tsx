import { Eye, EyeSlash } from "@phosphor-icons/react"
import { useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import api from "../api/api"
import { useAuth } from "../auth/AuthContext"

export function RegisterPage() {
  const [searchParams] = useSearchParams()
  const requestedReturn = searchParams.get("returnTo")
  const returnTo = requestedReturn?.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : null
  const [displayName, setDisplayName] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [className, setClassName] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const { refresh } = useAuth()
  const navigate = useNavigate()

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    try {
      const { data } = await api.post<{ pending: boolean }>("/auth/register", { displayName, username, password, className })
      toast.success(data.pending ? "Đăng ký đã được gửi." : "Đăng ký thành công.")
      if (data.pending) setDone(true)
      else {
        await refresh()
        navigate(returnTo || "/hoc-sinh", { replace: true })
      }
    } catch (error: unknown) {
      const message = typeof error === "object" && error && "response" in error ? (error as { response?: { data?: { error?: string } } }).response?.data?.error : undefined
      toast.error(message || "Không thể đăng ký.")
    } finally {
      setPending(false)
    }
  }

  if (done) return <section className="page-status"><div className="empty-state"><h1>Đăng ký thành công</h1><p>Tài khoản của em đang chờ giáo viên phê duyệt. Em sẽ có thể đăng nhập sau khi được duyệt.</p><Link className="button-primary mt-5" to={returnTo ? `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}` : "/dang-nhap"}>Đến trang đăng nhập</Link></div></section>

  const loginTo = returnTo ? `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}` : "/dang-nhap"
  return <section className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl place-items-center px-4 py-12">
    <form onSubmit={submit} className="w-full max-w-md rounded-[24px] border border-sky-100/80 bg-white p-7 shadow-[0_22px_54px_rgba(18,104,179,0.1)]">
      <p className="eyebrow">Dành cho học sinh</p>
      <h1 className="mt-3 text-3xl font-bold text-ink">Tạo tài khoản VLab</h1>
      <label>Họ và tên<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} required /></label>
      <label>Lớp<input value={className} onChange={(event) => setClassName(event.target.value.toUpperCase())} placeholder="Ví dụ: 7A3" pattern="[6-9][A-Z][A-Z0-9-]*" required /></label>
      <label>Tên đăng nhập<input value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} required /></label>
      <label>Mật khẩu<span className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPassword ? <EyeSlash size={19} /> : <Eye size={19} />}</button></span></label>
      <button disabled={pending} className="button-primary mt-6 w-full justify-center" type="submit">{pending ? "Đang gửi..." : "Gửi đăng ký"}</button>
      <Link className="mt-5 block text-center text-sm text-slate-600 hover:text-sky" to={loginTo}>Đã có tài khoản? Đăng nhập</Link>
    </form>
  </section>
}
