import {
  Archive,
  BookOpenText,
  FileArrowUp,
  FolderSimple,
  Plus,
  Trash,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import toast from "react-hot-toast"
import {
  learningApi,
  type Category,
  type ClassItem,
  type Lesson,
  type LessonPayload,
  type Resource,
} from "../api/learning"
import { FilePicker } from "../components/FilePicker"
import { MultiSelector } from "../components/MultiSelector"
import { RichTextEditor } from "../components/RichTextEditor"
import { Selector } from "../components/Selector"
import { TeacherShell } from "../components/TeacherShell"

type Tab = "lessons" | "categories" | "classes"
const emptyLesson = (): LessonPayload => ({
  title: "",
  summary: "",
  objectives: "",
  contentHtml: "<p></p>",
  grade: null,
  groupIds: [],
  topicIds: [],
  status: "draft",
  visibility: "public",
  classIds: [],
})

function mergeCategoryOptions(categories: Category[], assigned: Category[], kind: Category["kind"]) {
  const options = categories.filter((category) => category.kind === kind)
  for (const category of assigned) {
    if (category.kind === kind && !options.some((option) => option.id === category.id)) options.push(category)
  }
  return options
}

export function TeacherLearningPage() {
  const [tab, setTab] = useState<Tab>("lessons")
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [editing, setEditing] = useState<Lesson | null>(null)
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const load = async () => {
    setLoading(true)
    try {
      const [lessonData, categoryData, classData] = await Promise.all([
        learningApi.teacherLessons(),
        learningApi.categories(),
        learningApi.classes(),
      ])
      setLessons(lessonData.lessons)
      setCategories(categoryData.categories)
      setClasses(classData.classes)
    } catch {
      toast.error("Không thể tải dữ liệu Học Văn.")
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  if (loading)
    return (
      <TeacherShell>
        <section className="page-status">Đang tải Học Văn...</section>
      </TeacherShell>
    )
  return (
    <TeacherShell>
      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="teacher-heading">
          <div>
            <p className="eyebrow">Học Văn</p>
            <h1>Quản lý nội dung</h1>
            <p>Tạo bài học, tổ chức danh mục và quản lý phạm vi lớp học.</p>
          </div>
          {tab === "lessons" && !editing && !creating && (
            <button
              className="button-primary"
              onClick={() => {
                setCreating(true)
                setEditing(null)
              }}
            >
              <Plus size={18} />
              Tạo bài học
            </button>
          )}
        </div>
        <nav className="teacher-tabs">
          <button
            className={
              tab === "lessons"
                ? "teacher-tab teacher-tab-active"
                : "teacher-tab"
            }
            onClick={() => {
              setTab("lessons")
              setEditing(null)
              setCreating(false)
            }}
          >
            <BookOpenText size={18} />
            Bài học
          </button>
          <button
            className={
              tab === "categories"
                ? "teacher-tab teacher-tab-active"
                : "teacher-tab"
            }
            onClick={() => setTab("categories")}
          >
            <FolderSimple size={18} />
            Danh mục
          </button>
        </nav>
        {tab === "lessons" &&
          (editing || creating ? (
            <LessonEditor
              lesson={editing}
              categories={categories}
              classes={classes}
              onSaved={load}
              onCancel={() => {
                setEditing(null)
                setCreating(false)
              }}
            />
          ) : (
            <SimpleLessonList
              lessons={lessons.filter((item) => item.status !== "archived")}
              onEdit={(lesson) => {
                void learningApi.teacherLesson(lesson.id).then(({ lesson: detail }) => {
                  setEditing(detail)
                  setCreating(false)
                }).catch(() => toast.error("Không thể tải nội dung bài học."))
              }}
              onDelete={async (id) => {
                await learningApi.deleteLesson(id)
                await load()
              }}
            />
          ))}
        {tab === "categories" && (
          <CategoryManager categories={categories} onChanged={load} />
        )}
      </section>
    </TeacherShell>
  )
}

function SimpleLessonList({
  lessons,
  onEdit,
  onDelete,
}: {
  lessons: Lesson[]
  onEdit: (lesson: Lesson) => void
  onDelete: (id: number) => Promise<void>
}) {
  return (
    <div className="teacher-panel">
      <div className="teacher-list">
        {lessons.length ? (
          lessons.map((lesson) => (
            <div className="teacher-row" key={lesson.id}>
              <div>
                <div className="flex flex-wrap gap-2">
                  <span className={"status status-" + lesson.status}>
                    {lesson.status === "published" ? "Đã xuất bản" : "Bản nháp"}
                  </span>
                </div>
                <h3>{lesson.title}</h3>
                <p>{lesson.summary || "Chưa có mô tả"}</p>
              </div>
              <div className="row-actions">
                <button
                  className="button-secondary"
                  onClick={() => onEdit(lesson)}
                >
                  Chỉnh sửa
                </button>
                <button
                  className="icon-button text-terracotta"
                  onClick={() => {
                    if (window.confirm("Xóa vĩnh viễn bài học này?"))
                      void onDelete(lesson.id)
                  }}
                  aria-label="Xóa bài học"
                >
                  <Trash size={18} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <BookOpenText size={30} />
            <h2>Chưa có bài học</h2>
          </div>
        )}
      </div>
    </div>
  )
}

function LessonList({
  lessons,
  archived,
  setArchived,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: {
  lessons: Lesson[]
  archived: boolean
  setArchived: (value: boolean) => void
  onEdit: (lesson: Lesson) => void
  onArchive: (id: number) => Promise<void>
  onRestore: (id: number) => Promise<void>
  onDelete: (id: number) => Promise<void>
}) {
  return (
    <div className="teacher-panel">
      <div className="archive-toolbar">
        <button
          className={!archived ? "active" : ""}
          onClick={() => setArchived(false)}
        >
          Đang sử dụng
        </button>
        <button
          className={archived ? "active" : ""}
          onClick={() => setArchived(true)}
        >
          <Archive size={16} />
          Lưu trữ
        </button>
      </div>
      {lessons.length ? (
        <div className="teacher-list">
          {lessons.map((lesson) => (
            <div className="teacher-row" key={lesson.id}>
              <div>
                <div className="flex flex-wrap gap-2">
                  <span className={"status status-" + lesson.status}>
                    {lesson.status === "published"
                      ? "Đã xuất bản"
                      : lesson.status === "draft"
                        ? "Bản nháp"
                        : "Lưu trữ"}
                  </span>
                  {lesson.grade && (
                    <span className="status">Lớp {lesson.grade}</span>
                  )}
                </div>
                <h3>{lesson.title}</h3>
                <p>{lesson.summary || "Chưa có mô tả"}</p>
              </div>
              <div className="row-actions">
                {archived ? (
                  <>
                    <button
                      className="button-secondary"
                      onClick={() => void onRestore(lesson.id)}
                    >
                      Khôi phục
                    </button>
                    <button
                      className="icon-button text-terracotta"
                      onClick={() => void onDelete(lesson.id)}
                      aria-label="Xóa vĩnh viễn"
                    >
                      <Trash size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="button-secondary"
                      onClick={() => onEdit(lesson)}
                    >
                      Chỉnh sửa
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => void onArchive(lesson.id)}
                      aria-label="Lưu trữ"
                    >
                      <Archive size={19} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <BookOpenText size={30} />
          <h2>{archived ? "Kho lưu trữ trống" : "Chưa có bài học"}</h2>
        </div>
      )}
    </div>
  )
}

function LessonEditor({
  lesson,
  categories,
  classes,
  onSaved,
  onCancel,
}: {
  lesson: Lesson | null
  categories: Category[]
  classes: ClassItem[]
  onSaved: () => Promise<void>
  onCancel: () => void
}) {
  const [form, setForm] = useState<LessonPayload>(() =>
    lesson
      ? {
          title: lesson.title,
          slug: lesson.slug,
          summary: lesson.summary,
          objectives: lesson.objectives,
          contentHtml: lesson.contentHtml || "<p></p>",
          grade: lesson.grade,
          groupIds: lesson.groups?.map((item) => item.id) || (lesson.group ? [lesson.group.id] : []),
          topicIds: lesson.topics?.map((item) => item.id) || (lesson.topic ? [lesson.topic.id] : []),
          status: lesson.status,
          visibility: lesson.visibility,
          classIds: lesson.classIds || [],
        }
      : emptyLesson()
  )
  const [savedId, setSavedId] = useState(lesson?.id || 0)
  const [saving, setSaving] = useState(false)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverUrl, setCoverUrl] = useState(lesson?.coverUrl || null)
  const [removeCover, setRemoveCover] = useState(false)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [resourceTitle, setResourceTitle] = useState("")
  const [resources, setResources] = useState<Resource[]>(
    lesson?.resources || []
  )
  const [library, setLibrary] = useState<Resource[]>([])
  const [attachId, setAttachId] = useState("")
  useEffect(() => {
    if (!coverFile) { setCoverPreview(null); return }
    const url = URL.createObjectURL(coverFile)
    setCoverPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [coverFile])
  useEffect(() => {
    void learningApi
      .teacherResources()
      .then((data) => setLibrary(data.resources))
  }, [])
  const update = <K extends keyof LessonPayload>(
    key: K,
    value: LessonPayload[K]
  ) => setForm((current) => ({ ...current, [key]: value }))
  const scopedClasses = useMemo(
    () => classes.filter((item) => item.grade === form.grade),
    [classes, form.grade]
  )
  const groupOptions = useMemo(() => mergeCategoryOptions(categories, lesson?.groups || (lesson?.group ? [lesson.group] : []), "group"), [categories, lesson])
  const topicOptions = useMemo(() => mergeCategoryOptions(categories, lesson?.topics || (lesson?.topic ? [lesson.topic] : []), "topic"), [categories, lesson])
  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      const result = savedId
        ? await learningApi.updateLesson(savedId, form)
        : await learningApi.createLesson(form)
      setSavedId(result.lesson.id)
      setForm((current) => ({ ...current, slug: result.lesson.slug }))
      try {
        if (coverFile) {
          const cover = await learningApi.uploadLessonCover(result.lesson.id, coverFile)
          setCoverUrl(cover.coverUrl)
          setCoverFile(null)
          setRemoveCover(false)
        } else if (removeCover && coverUrl) {
          await learningApi.deleteLessonCover(result.lesson.id)
          setCoverUrl(null)
          setRemoveCover(false)
        }
      } catch {
        toast.error("Bài học đã lưu nhưng chưa cập nhật được ảnh bìa.")
        return
      }
      await onSaved()
      toast.success("Đã lưu bài học.")
    } catch {
      toast.error("Không thể lưu bài học.")
    } finally {
      setSaving(false)
    }
  }
  const upload = async () => {
    if (!savedId || !file) return
    try {
      const response = await learningApi.uploadResource(
        savedId,
        resourceTitle || file.name,
        "",
        file
      )
      setResources((current) => [
        ...current,
        {
          ...response.data.resource,
          kind: "file",
          description: "",
          original_filename: file.name,
          created_at: new Date().toISOString(),
        },
      ])
      setFile(null)
      setResourceTitle("")
      toast.success("Đã thêm học liệu.")
    } catch {
      toast.error("Không thể tải học liệu lên.")
    }
  }
  const attach = async () => {
    if (!savedId || !attachId) return
    try {
      await learningApi.attachResource(Number(attachId), savedId)
      const resource = library.find((item) => item.id === Number(attachId))
      if (resource)
        setResources((current) =>
          current.some((item) => item.id === resource.id)
            ? current
            : [...current, resource]
        )
      setAttachId("")
      toast.success("Đã gắn học liệu.")
    } catch {
      toast.error("Không thể gắn học liệu.")
    }
  }
  return (
    <form className="editor-form" onSubmit={save}>
      <div className="editor-form-head">
        <div>
          <h2>{savedId ? "Chỉnh sửa bài học" : "Tạo bài học"}</h2>
          <p>Chỉ lưu các thông tin cần thiết cho nội dung bài học.</p>
        </div>
        <div className="row-actions">
          <button type="button" className="button-secondary" onClick={onCancel}>
            Hủy
          </button>
          <button disabled={saving} className="button-primary" type="submit">
            {saving ? "Đang lưu..." : "Lưu bài học"}
          </button>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Tiêu đề bài học
          <input
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            required
          />
        </label>
        <Selector
          label="Trạng thái"
          value={form.status}
          onChange={(value) => update("status", value as Lesson["status"])}
          options={[
            { value: "draft", label: "Bản nháp" },
            { value: "published", label: "Xuất bản" },
          ]}
        />
        <label className="form-span-2">
          Mô tả ngắn
          <textarea
            value={form.summary}
            onChange={(event) => update("summary", event.target.value)}
            rows={2}
          />
        </label>
        <label className="form-span-2">
          Mục tiêu
          <textarea
            value={form.objectives}
            onChange={(event) => update("objectives", event.target.value)}
            rows={3}
          />
        </label>
        <MultiSelector label="Nhóm kiến thức" values={form.groupIds} onChange={(value) => update("groupIds", value)} options={groupOptions.map((item) => ({ value: item.id, label: item.name }))} placeholder="Chọn một hoặc nhiều nhóm" />
        <MultiSelector label="Chủ đề" values={form.topicIds} onChange={(value) => update("topicIds", value)} options={topicOptions.map((item) => ({ value: item.id, label: item.name }))} placeholder="Chọn một hoặc nhiều chủ đề" />
      </div>
      <section className="cover-editor" aria-labelledby="cover-editor-title">
        <div><h3 id="cover-editor-title">Ảnh bìa bài học</h3><p>Ảnh sẽ tự căn và cắt vừa khung. JPG, PNG hoặc WebP, tối đa 8 MB.</p></div>
        {(coverPreview || (coverUrl && !removeCover)) && <img className="cover-editor-preview" src={coverPreview || coverUrl || undefined} alt="Xem trước ảnh bìa bài học" />}
        <div className="cover-editor-actions">
          <label className="button-secondary w-fit cursor-pointer">
            <FileArrowUp size={18} />{coverFile ? "Đổi ảnh bìa" : "Chọn ảnh bìa"}
            <input key={coverFile?.name || "empty-cover"} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              if (file.size > 8 * 1024 * 1024) { toast.error("Ảnh bìa phải nhỏ hơn 8 MB."); return }
              setCoverFile(file)
              setRemoveCover(false)
            }} />
          </label>
          {(coverUrl || coverFile) && <button type="button" className="button-secondary" onClick={() => { setCoverFile(null); setRemoveCover(true) }}>Gỡ ảnh bìa</button>}
          {!savedId && <span className="form-note">Ảnh sẽ được tải lên khi lưu bài học lần đầu.</span>}
        </div>
      </section>
      <div className="editor-field">
        <span>Nội dung bài học</span>
        <RichTextEditor
          value={form.contentHtml}
          onChange={(value) => update("contentHtml", value)}
        />
      </div>
      <div className="scope-box">
        <h3>Phạm vi truy cập</h3>
        <div className="form-grid">
          <Selector
            label="Quyền xem"
            value={form.visibility}
            onChange={(value) =>
              update("visibility", value as Lesson["visibility"])
            }
            options={[
              { value: "public", label: "Công khai" },
              { value: "authenticated", label: "Phải đăng nhập" },
              { value: "grade_or_class", label: "Theo khối hoặc lớp" },
              { value: "teacher_only", label: "Riêng tư giáo viên" },
            ]}
          />
          {form.visibility === "grade_or_class" && (
            <Selector
              label="Khối"
              value={form.grade || ""}
              onChange={(value) => {
                update("grade", value ? Number(value) : null)
                update("classIds", [])
              }}
              options={[6, 7, 8, 9].map((item) => ({
                value: item,
                label: "Khối " + item,
              }))}
            />
          )}
        </div>
        {form.visibility === "grade_or_class" && (
          <div className="class-scope">
            {scopedClasses.map((item) => (
              <label className="checkbox-row" key={item.id}>
                <input
                  type="checkbox"
                  checked={form.classIds.includes(item.id)}
                  onChange={(event) =>
                    update(
                      "classIds",
                      event.target.checked
                        ? [...form.classIds, item.id]
                        : form.classIds.filter((id) => id !== item.id)
                    )
                  }
                />
                {item.name}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="resource-upload" aria-disabled={!savedId}>
        {!savedId ? <div><h3>Học liệu đính kèm</h3><p className="form-note">Lưu nháp bài học lần đầu để mở phần gắn và tải học liệu.</p></div> : (
        <>
          <div className="resource-attach-row">
            <Selector
              label="Gắn học liệu có sẵn"
              value={attachId}
              onChange={setAttachId}
              options={library
                .filter(
                  (item) =>
                    !resources.some((resource) => resource.id === item.id)
                )
                .map((item) => ({ value: item.id, label: item.title }))}
              placeholder="Chọn từ thư viện"
            />
            <button
              type="button"
              className="button-secondary self-end"
              disabled={!attachId}
              onClick={() => void attach()}
            >
              Gắn vào bài
            </button>
          </div>
          <h3>Học liệu đính kèm</h3>
          <input
            value={resourceTitle}
            onChange={(event) => setResourceTitle(event.target.value)}
            placeholder="Tên hiển thị tùy chọn"
          />
          <FilePicker
            accept=".pdf,.docx,.pptx,image/jpeg,image/png,image/webp"
            file={file}
            onChange={setFile}
            label="Chọn file học liệu"
            hint="Tối đa 512 MB."
          />
          <button
            type="button"
            className="button-secondary w-fit"
            disabled={!file}
            onClick={() => void upload()}
          >
            <FileArrowUp size={18} />
            Tải lên và gắn vào bài
          </button>
          {resources.length > 0 && (
            <div className="resource-admin-list">
              {resources.map((resource) => (
                <div key={resource.id}>
                  <span>{resource.title}</span>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => {
                      if (!savedId) return
                      void learningApi.detachResource(resource.id, savedId).then(() =>
                        setResources((current) => current.filter((item) => item.id !== resource.id))
                      )
                    }}
                    aria-label="Gỡ khỏi bài học"
                  >
                    <Trash size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
        )}
      </div>
    </form>
  )
}

function CategoryManager({
  categories,
  onChanged,
}: {
  categories: Category[]
  onChanged: () => Promise<void>
}) {
  const [kind, setKind] = useState<Category["kind"]>("topic")
  const [name, setName] = useState("")
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    try {
      await learningApi.addCategory(kind, name)
      setName("")
      await onChanged()
    } catch {
      toast.error("Không thể thêm danh mục.")
    }
  }
  return (
    <div className="management-grid">
      <form className="teacher-panel" onSubmit={submit}>
        <h2>Thêm danh mục</h2>
        <Selector
          label="Loại"
          value={kind}
          onChange={(value) => setKind(value as Category["kind"])}
          options={[
            { value: "group", label: "Nhóm kiến thức" },
            { value: "topic", label: "Chủ đề" },
          ]}
        />
        <label>
          Tên danh mục
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </label>
        <button className="button-primary mt-5">
          <Plus size={18} />
          Thêm
        </button>
      </form>
      <div className="teacher-panel">
        <h2>Danh mục hiện có</h2>
        {categories.map((item) => (
          <div className="compact-row" key={item.id}>
            <span><strong>{item.name}</strong><small>{item.kind === "group" ? "Nhóm kiến thức" : "Chủ đề"}</small></span>
            <button
              className="icon-button"
              onClick={async () => {
                if (!window.confirm("Xóa danh mục này?")) return
                await learningApi.deleteCategory(item.id)
                await onChanged()
              }}
              aria-label="Xóa danh mục"
            >
              <Trash size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
function ClassManager({
  classes,
  onChanged,
}: {
  classes: ClassItem[]
  onChanged: () => Promise<void>
}) {
  const [name, setName] = useState("")
  const [grade, setGrade] = useState("6")
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await learningApi.addClass(name, Number(grade))
      setName("")
      await onChanged()
    } catch {
      toast.error("Không thể tạo lớp.")
    }
  }
  return (
    <div className="management-grid">
      <form className="teacher-panel" onSubmit={submit}>
        <h2>Tạo lớp học</h2>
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
        <button className="button-primary mt-5">
          <Plus size={18} />
          Tạo lớp
        </button>
      </form>
      <div className="teacher-panel">
        <h2>Lớp hiện có</h2>
        {classes.map((item) => (
          <div className="compact-row" key={item.id}>
            <span>
              <strong>{item.name}</strong>
              <small>
                Khối {item.grade} · {item.student_count || 0} học sinh
              </small>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

void LessonList
void ClassManager
