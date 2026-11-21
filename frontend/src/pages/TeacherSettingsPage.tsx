import { Gear, GraduationCap } from "@phosphor-icons/react"
import { useEffect, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import { learningApi, type ClassItem } from "../api/learning"
import { TeacherShell } from "../components/TeacherShell"

export function TeacherSettingsPage() {
  const [requiresApproval, setRequiresApproval] = useState(true)
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [name, setName] = useState("")
  const [grade, setGrade] = useState("6")
  useEffect(() => {
    void learningApi
      .registrationSetting()
      .then((data) => setRequiresApproval(data.requiresApproval))
    void learningApi.classes().then((data) => setClasses(data.classes))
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
            <label>
              Khối
              <select
                value={grade}
                onChange={(event) => setGrade(event.target.value)}
              >
                {[6, 7, 8, 9].map((item) => (
                  <option key={item} value={item}>
                    Khối {item}
                  </option>
                ))}
              </select>
            </label>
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
