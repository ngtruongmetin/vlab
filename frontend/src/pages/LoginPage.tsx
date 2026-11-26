import { Eye, EyeSlash } from "@phosphor-icons/react"
import { useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedReturn = searchParams.get("returnTo")
  const returnTo = requestedReturn?.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : null
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    try {
      const user = await login(username, password)
      navigate(returnTo || (user.role === "teacher" ? "/giao-vien" : "/hoc-sinh"), { replace: true })
    } catch {
      toast.error("Không thể đăng nhập. Hãy kiểm tra lại thông tin.")
    } finally {
      setPending(false)
    }
  }

  const registerTo = returnTo ? `/dang-ky?returnTo=${encodeURIComponent(returnTo)}` : "/dang-ky"
  return <section className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl place-items-center px-4 py-12">
    <form onSubmit={submit} className="w-full max-w-md rounded-[24px] border border-sky-100/80 bg-white p-7 shadow-[0_22px_54px_rgba(18,104,179,0.1)]">
      <p className="eyebrow">Chào mừng trở lại</p>
      <h1 className="mt-3 text-3xl font-bold text-ink">Đăng nhập VLab</h1>
      <label>Tên đăng nhập<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
      <label>Mật khẩu<span className="password-field"><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPassword ? <EyeSlash size={19} /> : <Eye size={19} />}</button></span></label>
      <button disabled={pending} className="button-primary mt-6 w-full justify-center" type="submit">{pending ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      <Link className="mt-5 block text-center text-sm text-slate-600 hover:text-sky" to={registerTo}>Học sinh chưa có tài khoản? Đăng ký</Link>
      <Link className="mt-3 block text-center text-sm text-slate-600 hover:text-sky" to="/">Trở về trang chủ</Link>
    </form>
  </section>
}
