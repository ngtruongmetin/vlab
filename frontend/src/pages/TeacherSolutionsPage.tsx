import { TeacherWorkspace } from "./SolutionsPage"
import { TeacherShell } from "../components/TeacherShell"

export function TeacherSolutionsPage() {
  return (
    <TeacherShell>
      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="teacher-heading">
          <div>
            <p className="eyebrow">Hộp Giải Pháp</p>
            <h1>Kiểm duyệt nội dung</h1>
            <p>Kiểm duyệt đề xuất, mở chủ đề và quản lý kho nội dung.</p>
          </div>
        </div>
        <TeacherWorkspace />
      </section>
    </TeacherShell>
  )
}
