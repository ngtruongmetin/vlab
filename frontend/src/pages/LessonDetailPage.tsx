import {
  ArrowLeft,
  DownloadSimple,
  LinkSimple,
  NotePencil,
  PaperPlaneTilt,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"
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
  const [comments, setComments] = useState<LessonComment[]>([])
  const [commentBody, setCommentBody] = useState("")
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [error, setError] = useState("")
  const contentRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    void learningApi
      .lesson(slug)
      .then((data) => setLesson(applyLocalObjectives(data.lesson, user?.id)))
      .catch(() => setError("Không thể tải bài học."))
  }, [slug, user?.id])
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
  const completedObjectives =
    lesson?.objectivesList?.filter((item) => item.completed).length || 0
  const commentRoots = useMemo(
    () =>
      comments
        .filter((item) => !item.parent_id)
        .map((item) => ({
          ...item,
          replies: comments.filter((reply) => reply.parent_id === item.id),
        })),
    [comments]
  )
  const saveHighlight = async (
    quote: string,
    prefix: string,
    suffix: string,
    startOffset?: number,
    endOffset?: number
  ) => {
    if (!user || !quote) return
    try {
      const result = await learningApi.addAnnotation(slug, {
        quote,
        prefix,
        suffix,
        note: "",
        color: "yellow",
        startOffset,
        endOffset,
      })
      setAnnotations((current) => [result.annotation, ...current])
    } catch {
      toast.error("Không thể lưu highlight.")
    }
  }
  const captureSelection = () => {
    const range = window.getSelection()?.getRangeAt(0)
    const quote = window.getSelection()?.toString().trim() || ""
    if (!range || !quote || !user) return
    const source = range.startContainer.textContent || ""
    const start = Math.max(0, range.startOffset)
    const end = Math.min(source.length, range.endOffset)
    const startOffset = contentRef.current
      ? textOffset(contentRef.current, range.startContainer, range.startOffset)
      : undefined
    const endOffset = contentRef.current
      ? textOffset(contentRef.current, range.endContainer, range.endOffset)
      : undefined
    void saveHighlight(
      quote,
      source.slice(Math.max(0, start - 48), start),
      source.slice(end, end + 48),
      startOffset,
      endOffset
    )
    window.getSelection()?.removeAllRanges()
  }
  const toggleObjective = async (id: number) => {
    if (!user) return
    setLesson((current) => {
      if (!current) return current
      const objectivesList = current.objectivesList?.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
      if (objectivesList)
        localStorage.setItem(
          objectiveStorageKey(user.id, slug),
          JSON.stringify(
            objectivesList
              .filter((item) => item.completed)
              .map((item) => item.id)
          )
        )
      return { ...current, objectivesList }
    })
  }
  if (error) return <section className="page-status">{error}</section>
  if (!lesson)
    return <section className="page-status">Đang tải bài học...</section>
  return (
    <article className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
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
      <div className="mt-6 grid gap-10">
        <main>
          {lesson.objectivesList?.length ? (
            <section className="lesson-objectives">
              <NotePencil size={22} />
              <div>
                <h2>
                  Mục tiêu bài học{" "}
                  <small className="ml-2 text-sm font-sans font-semibold text-moss">
                    {completedObjectives}/{lesson.objectivesList.length}
                  </small>
                </h2>
                <div className="objective-list">
                  {lesson.objectivesList.map((item) => (
                    <label key={item.id}>
                      <input
                        type="checkbox"
                        checked={Boolean(item.completed)}
                        disabled={!user}
                        onChange={() => void toggleObjective(item.id)}
                      />
                      <span>{item.body}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          ) : lesson.objectives ? (
            <section className="lesson-objectives">
              <NotePencil size={22} />
              <div>
                <h2>Mục tiêu bài học</h2>
                <p>{lesson.objectives}</p>
              </div>
            </section>
          ) : null}
          <div
            ref={contentRef}
            className="lesson-content reader-content"
            onMouseUp={captureSelection}
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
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
            {commentRoots.map((comment) => (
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
                {comment.replies.map((reply) => (
                  <article className="comment-reply" key={reply.id}>
                    <strong>
                      {reply.status === "deleted"
                        ? "Bình luận đã gỡ"
                        : reply.display_name}
                    </strong>
                    <p>
                      {reply.status === "deleted"
                        ? "Nội dung đã được gỡ."
                        : reply.body}
                    </p>
                  </article>
                ))}
              </article>
            ))}
          </div>
        </section>
      </div>
    </article>
  )
}

function objectiveStorageKey(accountId: number, slug: string) {
  return "vlab:objective-progress:" + accountId + ":" + slug
}

function applyLocalObjectives(lesson: Lesson, accountId?: number) {
  if (!accountId || !lesson.objectivesList) return lesson
  try {
    const completed = new Set<number>(
      JSON.parse(
        localStorage.getItem(objectiveStorageKey(accountId, lesson.slug)) ||
          "[]"
      )
    )
    return {
      ...lesson,
      objectivesList: lesson.objectivesList.map((item) => ({
        ...item,
        completed: completed.has(item.id),
      })),
    }
  } catch {
    return lesson
  }
}

function textOffset(root: HTMLElement, target: Node, targetOffset: number) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let total = 0
  let node: Node | null
  while ((node = walker.nextNode())) {
    if (node === target) return total + targetOffset
    total += node.textContent?.length || 0
  }
  return total
}

function wrapByOffsets(doc: Document, startOffset: number, endOffset: number) {
  if (endOffset <= startOffset) return false
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
  const nodes: Array<{ node: Text; start: number; end: number }> = []
  let cursor = 0
  let node: Node | null
  while ((node = walker.nextNode())) {
    const size = node.textContent?.length || 0
    nodes.push({ node: node as Text, start: cursor, end: cursor + size })
    cursor += size
  }
  const targets = nodes.filter(
    (item) => item.end > startOffset && item.start < endOffset
  )
  if (!targets.length) return false
  targets.reverse().forEach((item) => {
    const value = item.node.nodeValue || ""
    const from = Math.max(0, startOffset - item.start)
    const to = Math.min(value.length, endOffset - item.start)
    const mark = doc.createElement("mark")
    mark.className = "lesson-highlight yellow"
    mark.textContent = value.slice(from, to)
    const fragment = doc.createDocumentFragment()
    fragment.append(value.slice(0, from), mark, value.slice(to))
    item.node.parentNode?.replaceChild(fragment, item.node)
  })
  return true
}

function highlightHtml(html: string, annotations: Annotation[]) {
  if (!annotations.length || typeof DOMParser === "undefined") return html
  const doc = new DOMParser().parseFromString(html, "text/html")
  annotations.forEach((annotation) => {
    if (
      annotation.start_offset != null &&
      annotation.end_offset != null &&
      wrapByOffsets(doc, annotation.start_offset, annotation.end_offset)
    )
      return
    const target = annotation.quote.trim()
    if (!target) return
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
    const nodes: Text[] = []
    let node: Node | null
    while ((node = walker.nextNode())) nodes.push(node as Text)
    const textNode = nodes.find((item) => {
      const value = item.nodeValue || ""
      let offset = value.indexOf(target)
      while (offset >= 0) {
        const prefix = value.slice(Math.max(0, offset - 48), offset)
        const suffix = value.slice(
          offset + target.length,
          offset + target.length + 48
        )
        if (
          (!annotation.prefix || prefix.endsWith(annotation.prefix)) &&
          (!annotation.suffix || suffix.startsWith(annotation.suffix))
        )
          return true
        offset = value.indexOf(target, offset + 1)
      }
      return false
    })
    if (!textNode) return
    const value = textNode.nodeValue || ""
    let start = value.indexOf(target)
    while (start >= 0) {
      const prefix = value.slice(Math.max(0, start - 48), start)
      const suffix = value.slice(
        start + target.length,
        start + target.length + 48
      )
      if (
        (!annotation.prefix || prefix.endsWith(annotation.prefix)) &&
        (!annotation.suffix || suffix.startsWith(annotation.suffix))
      )
        break
      start = value.indexOf(target, start + 1)
    }
    if (start < 0) return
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
