import { Key } from "@phosphor-icons/react"
import { useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { authApi } from "../api/auth"

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [saving, setSaving] = useState(false)
  const confirmationMatches = confirmation === newPassword

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!confirmationMatches) {
      toast.error("Mật khẩu xác nhận chưa khớp.")
      return
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      toast.error("Mật khẩu mới không được vượt quá 72 byte UTF-8.")
      return
    }

    setSaving(true)
    try {
      await authApi.changePassword(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmation("")
      toast.success("Đã đổi mật khẩu.")
    } catch (error) {
      const message = typeof error === "object" && error && "response" in error
        ? (error as { response?: { data?: { error?: string } } }).response?.data?.error
        : undefined
      toast.error(message || "Không thể đổi mật khẩu.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="change-password-form" onSubmit={submit}>
      <div className="change-password-heading">
        <span className="change-password-icon"><Key size={20} /></span>
        <div>
          <h2>Đổi mật khẩu</h2>
          <p>Nhập mật khẩu hiện tại để xác nhận. Mật khẩu mới cần ít nhất 8 ký tự.</p>
        </div>
      </div>
      <div className="change-password-fields">
        <label>
          Mật khẩu hiện tại
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
        </label>
        <label>
          Mật khẩu mới
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        <label>
          Nhập lại mật khẩu mới
          <input
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            minLength={8}
            maxLength={72}
            required
            aria-invalid={Boolean(confirmation) && !confirmationMatches}
          />
          {confirmation && !confirmationMatches && <small className="change-password-error">Mật khẩu xác nhận chưa khớp.</small>}
        </label>
      </div>
      <button className="button-primary" type="submit" disabled={saving || newPassword.length < 8 || !confirmationMatches}>
        <Key size={17} /> {saving ? "Đang lưu..." : "Cập nhật mật khẩu"}
      </button>
    </form>
  )
}
