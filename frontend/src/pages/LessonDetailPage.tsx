import {
  ArrowLeft,
  DownloadSimple,
  Highlighter,
  LinkSimple,
  NotePencil,
  PaperPlaneTilt,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Link, useParams } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import {
  learningApi,
  type Annotation,
  type Lesson,
  type LessonComment,
} from "../api/learning"

export function LessonDetailPage() {
  const { slug = "" } = useParams()
  const { user } = useAuth()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [selection, setSelection] = useState("")
  const [comments, setComments] = useState<LessonComment[]>([])
  const [commentBody, setCommentBody] = useState("")
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    void learningApi
      .lesson(slug)
      .then((data) => setLesson(data.lesson))
      .catch(() => setError("Không thể tải bài học."))
  }, [slug])
  useEffect(() => {
    if (user)
      void learningApi
        .annotations(slug)
        .then((data) => setAnnotations(data.annotations))
    else setAnnotations([])
  }, [slug, user])
  useEffect(() => {
    void learningApi
      .comments(slug)
      .then((data) => setComments(data.comments))
      .catch(() => setComments([]))
  }, [slug])
  const highlightedHtml = useMemo(
    () => (lesson ? highlightHtml(lesson.contentHtml || "", annotations) : ""),
    [lesson, annotations]
  )
  const captureSelection = () => {
    const value = window.getSelection()?.toString().trim() || ""
    if (value) setSelection(value)
  }
  const addAnnotation = async () => {
    if (!selection) return
    try {
      const result = await learningApi.addAnnotation(slug, {
        quote: selection,
        prefix: "",
        suffix: "",
        note: "",
        color: "yellow",
      })
      setAnnotations((current) => [result.annotation, ...current])
      setSelection("")
      toast.success("Đã lưu highlight.")
    } catch {
      toast.error("Không thể lưu highlight.")
    }
  }
  if (error) return <section className="page-status">{error}</section>
  if (!lesson)
    return <section className="page-status">Đang tải bài học...</section>
  return (
    <article className="mx-auto max-w-7xl px-4 py-10 lg:px-8 lg:py-16">
      <Link className="back-link" to="/hoc-van">
        <ArrowLeft size={18} /> Tất cả bài học
      </Link>
      <header className="lesson-header max-w-4xl">
        <div className="flex flex-wrap gap-2">
          <span className="lesson-tag">
            {lesson.grade ? "Lớp " + lesson.grade : "Liên khối"}
          </span>
          {lesson.group && (
            <span className="lesson-tag">{lesson.group.name}</span>
          )}
          {lesson.topic && (
            <span className="lesson-tag">{lesson.topic.name}</span>
          )}
        </div>
        <h1>{lesson.title}</h1>
        {lesson.summary && <p>{lesson.summary}</p>}
        <small>Cập nhật bởi {lesson.author}</small>
      </header>
      <div className="mt-10 grid gap-10">
        <main>
          {lesson.objectives && (
            <section className="lesson-objectives">
              <NotePencil size={22} />
              <div>
                <h2>Mục tiêu bài học</h2>
                <p>{lesson.objectives}</p>
              </div>
            </section>
          )}
          <div
            className="lesson-content reader-content"
            onMouseUp={captureSelection}
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
          {user && selection && (
            <section className="annotation-composer">
              <div>
                <Highlighter size={20} />
                <strong>Đoạn đã chọn</strong>
                <p>“{selection}”</p>
              </div>
              <div className="flex justify-end">
                <button
                  className="button-primary"
                  type="button"
                  onClick={() => void addAnnotation()}
                >
                  Tô màu
                </button>
              </div>
            </section>
          )}
          {lesson.resources?.length ? (
            <section className="resource-section">
              <div className="flex items-baseline justify-between gap-4">
                <h2>Học liệu đi kèm</h2>
                <span className="text-sm text-ink/55">
                  {lesson.resources.length} tài liệu
                </span>
              </div>
              <div className="resource-list">
                {lesson.resources.map((resource) =>
                  resource.kind === "link" ? (
                    <a
                      key={resource.id}
                      className="resource-item"
                      href={resource.external_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <LinkSimple size={20} />
                      <span>
                        <strong>{resource.title}</strong>
                        <small>{resource.description || "Mở liên kết"}</small>
                      </span>
                    </a>
                  ) : (
                    <a
                      key={resource.id}
                      className="resource-item"
                      href={
                        "/api/learning/resources/" + resource.id + "/download"
                      }
                    >
                      <DownloadSimple size={20} />
                      <span>
                        <strong>{resource.title}</strong>
                        <small>
                          {resource.description || resource.original_filename}
                        </small>
                      </span>
                    </a>
                  )
                )}
              </div>
            </section>
          ) : null}
        </main>
        <section className="discussion-section">
          <p className="eyebrow">Trao đổi</p>
          <h2>Bình luận bài học</h2>
          {user ? (
            <div className="discussion-composer">
              <textarea
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                placeholder={
                  replyTo ? "Viết phản hồi" : "Chia sẻ cách em hiểu bài học"
                }
                rows={3}
              />
              <div className="flex justify-between">
                <button className="text-sm" onClick={() => setReplyTo(null)}>
                  {replyTo ? "Hủy trả lời" : ""}
                </button>
                <button
                  className="button-primary"
                  disabled={!commentBody.trim()}
                  onClick={async () => {
                    try {
                      const result = await learningApi.addComment(
                        slug,
                        commentBody,
                        replyTo || undefined
                      )
                      setComments((current) => [...current, result.comment])
                      setCommentBody("")
                      setReplyTo(null)
                    } catch {
                      toast.error("Không thể gửi bình luận.")
                    }
                  }}
                >
                  <PaperPlaneTilt size={17} />
                  Gửi
                </button>
              </div>
            </div>
          ) : (
            <p className="login-note">
              <Link to="/dang-nhap">Đăng nhập</Link> để bình luận.
            </p>
          )}
          <div className="comment-list">
            {comments.map((comment) => (
              <article className="comment-item" key={comment.id}>
                <div>
                  <strong>
                    {comment.status === "deleted"
                      ? "Bình luận đã gỡ"
                      : comment.display_name}
                  </strong>
                  <small>
                    {new Date(comment.created_at).toLocaleDateString("vi-VN")}
                  </small>
                </div>
                <p>
                  {comment.status === "deleted"
                    ? "Nội dung đã được gỡ."
                    : comment.body}
                </p>
                {user && comment.status === "visible" && (
                  <button
                    className="text-sm font-semibold text-moss"
                    onClick={() => setReplyTo(comment.id)}
                  >
                    Trả lời
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </article>
  )
}

function highlightHtml(html: string, annotations: Annotation[]) {
  if (!annotations.length || typeof DOMParser === "undefined") return html
  const doc = new DOMParser().parseFromString(html, "text/html")
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  let node: Node | null
  while ((node = walker.nextNode())) nodes.push(node as Text)
  annotations.forEach((annotation) => {
    const target = annotation.quote.trim()
    if (!target) return
    const textNode = nodes.find((item) => item.nodeValue?.includes(target))
    if (!textNode) return
    const value = textNode.nodeValue || ""
    const start = value.indexOf(target)
    const mark = doc.createElement("mark")
    mark.className = "lesson-highlight " + annotation.color
    mark.textContent = target
    const fragment = doc.createDocumentFragment()
    fragment.append(
      value.slice(0, start),
      mark,
      value.slice(start + target.length)
    )
    textNode.parentNode?.replaceChild(fragment, textNode)
  })
  return doc.body.innerHTML
}
