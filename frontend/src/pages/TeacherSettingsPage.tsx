import { Gear } from "@phosphor-icons/react"
import { useEffect, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { learningApi } from "../api/learning"
import { TeacherShell } from "../components/TeacherShell"
import { useAuth } from "../auth/AuthContext"
import { useFeatureFlags } from "../features/useFeatureFlags"
import type { LearningModuleFeatures } from "../api/learning"

export function TeacherSettingsPage() {
  const { user, refresh } = useAuth()
  const { features, loading: featuresLoading, updateFeature } = useFeatureFlags()
  const [requiresApproval, setRequiresApproval] = useState(true)
  const [displayName, setDisplayName] = useState(user?.displayName || "")
  const [savingFeature, setSavingFeature] = useState<keyof LearningModuleFeatures | null>(null)
  useEffect(() => {
    void learningApi
      .registrationSetting()
      .then((data) => setRequiresApproval(data.requiresApproval))
    void learningApi
      .profile()
      .then((data) => setDisplayName(data.profile.displayName))
  }, [])
  const update = async () => {
    try {
      const value = !requiresApproval
      await learningApi.updateRegistrationSetting(value)
      setRequiresApproval(value)
      toast.success("Đã lưu cấu hình.")
    } catch {
      toast.error("Không thể lưu cấu hình.")
    }
  }
  const toggleFeature = async (key: keyof LearningModuleFeatures) => {
    setSavingFeature(key)
    try {
      await updateFeature(key, !features[key])
      toast.success("Đã cập nhật phân hệ.")
    } catch {
      toast.error("Không thể cập nhật phân hệ.")
    } finally {
      setSavingFeature(null)
    }
  }
  const updateProfile = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await learningApi.updateProfile(displayName)
      await refresh()
      toast.success("Đã cập nhật tên hiển thị.")
    } catch {
      toast.error("Không thể cập nhật hồ sơ.")
    }
  }
  return (
    <TeacherShell>
      <section className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
        <div className="teacher-heading">
          <div>
            <p className="eyebrow">Cấu hình hệ thống</p>
            <h1>Thiết lập nền tảng</h1>
            <p>Quản lý tài khoản, lớp học và chính sách chung.</p>
          </div>
          <Gear size={42} className="text-moss" />
        </div>
        <div className="settings-grid">
          <form className="settings-card" onSubmit={updateProfile}>
            <h2>Hồ sơ giáo viên</h2>
            <label>
              Tên hiển thị
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
                minLength={2}
                maxLength={160}
              />
            </label>
            <button className="button-primary mt-4">Lưu tên</button>
          </form>
          <section className="settings-card">
            <h2>Tài khoản học sinh</h2>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={requiresApproval}
                onChange={() => void update()}
              />
              Yêu cầu giáo viên duyệt tài khoản tự đăng ký
            </label>
            <p className="form-note">
              Tài khoản chờ duyệt sẽ không thể đăng nhập.
            </p>
          </section>
          <section className="settings-card settings-module-card">
            <h2>Phân hệ hiển thị</h2>
            <p className="form-note">Tắt phân hệ sẽ ẩn lối vào và chặn truy cập trên toàn hệ thống.</p>
            <label className="switch-row">
              <input type="checkbox" checked={features.writingWorkshop} disabled={featuresLoading || savingFeature !== null} onChange={() => void toggleFeature("writingWorkshop")} />
              Xưởng kỹ năng
            </label>
            <label className="switch-row">
              <input type="checkbox" checked={features.playground} disabled={featuresLoading || savingFeature !== null} onChange={() => void toggleFeature("playground")} />
              Sân chơi
            </label>
            <label className="switch-row">
              <input type="checkbox" checked={features.knowledgeMaps} disabled={featuresLoading || savingFeature !== null} onChange={() => void toggleFeature("knowledgeMaps")} />
              Sơ đồ tri thức
            </label>
          </section>
        </div>
      </section>
    </TeacherShell>
  )
}
