import { Gear, GraduationCap } from "@phosphor-icons/react"
import { useEffect, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { learningApi, type ClassItem } from "../api/learning"
import { TeacherShell } from "../components/TeacherShell"
import { useAuth } from "../auth/AuthContext"
import { Selector } from "../components/Selector"

export function TeacherSettingsPage() {
  const { user, refresh } = useAuth()
  const [requiresApproval, setRequiresApproval] = useState(true)
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [name, setName] = useState("")
  const [grade, setGrade] = useState("6")
  const [displayName, setDisplayName] = useState(user?.displayName || "")
  useEffect(() => {
    void learningApi
      .registrationSetting()
      .then((data) => setRequiresApproval(data.requiresApproval))
    void learningApi.classes().then((data) => setClasses(data.classes))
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
  const addClass = async (event: FormEvent) => {
    event.preventDefault()
    try {
      const result = await learningApi.addClass(name, Number(grade))
      setClasses((current) => [...current, result.class])
      setName("")
      toast.success("Đã tạo lớp.")
    } catch {
      toast.error("Không thể tạo lớp.")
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
          <form className="settings-card" onSubmit={addClass}>
            <h2>Lớp học</h2>
            <label>
              Tên lớp
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <Selector
              label="Khối"
              value={grade}
              onChange={setGrade}
              options={[6, 7, 8, 9].map((item) => ({
                value: item,
                label: "Khối " + item,
              }))}
            />
            <button className="button-primary mt-4">
              <GraduationCap size={18} />
              Tạo lớp
            </button>
            <div className="settings-list">
              {classes.map((item) => (
                <div key={item.id}>
                  <span>{item.name}</span>
                  <small>
                    Khối {item.grade} · {item.student_count || 0} học sinh
                  </small>
                </div>
              ))}
            </div>
          </form>
        </div>
      </section>
    </TeacherShell>
  )
}
