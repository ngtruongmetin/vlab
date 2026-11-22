import { LinkSimple, Trash, UploadSimple } from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { learningApi, type Lesson, type Resource } from "../api/learning"
import { FilePicker } from "../components/FilePicker"
import { Selector } from "../components/Selector"
import { TeacherShell } from "../components/TeacherShell"

export function TeacherResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([])
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [attachLesson, setAttachLesson] = useState<Record<number, string>>({})
  const load = () =>
    void learningApi
      .teacherResources()
      .then((data) => setResources(data.resources))
      .catch(() => toast.error("Không thể tải thư viện học liệu."))
  useEffect(() => {
    load()
    void learningApi.teacherLessons().then((data) => setLessons(data.lessons))
  }, [])
  const createLink = async () => {
    try {
      await learningApi.createStandaloneLink(title, "", url)
      setTitle("")
      setUrl("")
      toast.success("Đã thêm liên kết.")
      load()
    } catch {
      toast.error("Không thể thêm liên kết.")
    }
  }
  const upload = async () => {
    if (!file) return
    try {
      await learningApi.createStandaloneFile(title || file.name, "", file)
      setTitle("")
      setFile(null)
      toast.success("Đã tải học liệu lên.")
      load()
    } catch {
      toast.error("Không thể tải học liệu lên.")
    }
  }
  const remove = async (id: number) => {
    if (!window.confirm("Xóa vĩnh viễn học liệu này?")) return
    try {
      await learningApi.deleteResource(id)
    } catch {
      toast.error("Không thể xóa học liệu.")
    }
    load()
  }
  const attach = async (resourceId: number) => {
    const lessonId = attachLesson[resourceId]
    if (!lessonId) return
    try {
      await learningApi.attachResource(resourceId, Number(lessonId))
      toast.success("Đã gắn học liệu vào bài học.")
      load()
    } catch {
      toast.error("Không thể gắn học liệu.")
    }
  }
  return (
    <TeacherShell>
      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="teacher-heading">
          <div>
            <p className="eyebrow">Thư viện học liệu</p>
            <h1>Học liệu dùng chung</h1>
            <p>
              Quản lý file và liên kết; chọn chúng từ editor để gắn vào bài học.
            </p>
          </div>
        </div>
        <section className="resource-admin-create">
          <div>
            <label>
              Tên học liệu
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            <div className="mt-4">
              <FilePicker
                accept=".pdf,.docx,.pptx,image/jpeg,image/png,image/webp"
                file={file}
                onChange={setFile}
                label="Tải file mới"
                hint="Tối đa 512 MB."
              />
            </div>
            <button
              className="button-primary mt-4"
              disabled={!file}
              onClick={() => void upload()}
            >
              <UploadSimple size={18} />
              Tải lên thư viện
            </button>
          </div>
          <div>
            <label>
              Liên kết ngoài
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://..."
              />
            </label>
            <button
              className="button-secondary mt-4"
              disabled={!title.trim() || !url.trim()}
              onClick={() => void createLink()}
            >
              <LinkSimple size={18} />
              Thêm liên kết
            </button>
          </div>
        </section>
        <div className="resource-admin-list">
          {resources.length ? (
            resources.map((resource) => (
              <article className="resource-admin-item" key={resource.id}>
                <div>
                  <strong>{resource.title}</strong>
                  <p>
                    {resource.external_url ||
                      resource.original_filename ||
                      "File học liệu"}
                  </p>
                  <small>Đã gắn: {resource.lessons?.length || 0} bài học</small>
                  <div className="resource-link-picker">
                    <Selector
                      label="Gắn vào bài học"
                      value={attachLesson[resource.id] || ""}
                      onChange={(value) =>
                        setAttachLesson((current) => ({
                          ...current,
                          [resource.id]: value,
                        }))
                      }
                      options={lessons.map((lesson) => ({
                        value: lesson.id,
                        label: lesson.title,
                      }))}
                      placeholder="Chọn bài học"
                    />
                    <button
                      className="button-secondary self-end"
                      disabled={!attachLesson[resource.id]}
                      onClick={() => void attach(resource.id)}
                    >
                      Gắn
                    </button>
                  </div>
                </div>
                <button
                  className="icon-button text-terracotta"
                  onClick={() => void remove(resource.id)}
                  aria-label="Xóa học liệu"
                >
                  <Trash size={18} />
                </button>
              </article>
            ))
          ) : (
            <div className="empty-state">
              <UploadSimple size={28} />
              <h2>Chưa có học liệu</h2>
            </div>
          )}
        </div>
      </section>
    </TeacherShell>
  )
}
