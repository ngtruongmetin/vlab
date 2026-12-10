import {
  ArrowLeft,
  DownloadSimple,
  LinkSimple,
  NotePencil,
  PaperPlaneTilt,
  TreeStructure,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Link, useParams } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import {
  learningApi,
  type Lesson,
  type LessonComment,
} from "../api/learning"
import { recordLearningVisit } from "../utils/learningHistory"
import { useFeatureFlags } from "../features/useFeatureFlags"
import { fallbackLessonCover } from "../utils/lessonCover"

export function LessonDetailPage() {
  const { slug = "" } = useParams()
  const { user } = useAuth()
  const { features, loading: featuresLoading } = useFeatureFlags()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [comments, setComments] = useState<LessonComment[]>([])
  const [commentBody, setCommentBody] = useState("")
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    void learningApi
      .lesson(slug)
      .then((data) => {
        const nextLesson = applyLocalObjectives(data.lesson, user?.id)
        setLesson(nextLesson)
        if (user?.role === "student") recordLearningVisit(user.id, {
          slug: nextLesson.slug,
          title: nextLesson.title,
          grade: nextLesson.grade,
          group: nextLesson.group?.name || null,
        })
      })
      .catch(() => setError("Không thể tải bài học."))
  }, [slug, user?.id, user?.role])
  useEffect(() => {
    void learningApi
      .comments(slug)
      .then((data) => setComments(data.comments))
      .catch(() => setComments([]))
  }, [slug])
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
    <article className="lesson-detail-page mx-auto max-w-[1600px] px-4 py-6 lg:px-8 lg:py-8">
      <Link className="back-link" to="/hoc-van">
        <ArrowLeft size={18} /> Tất cả bài học
      </Link>
      <div className="lesson-detail-layout">
        <aside className="lesson-objectives-sidebar">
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
          ) : <section className="lesson-objectives lesson-objectives-empty"><NotePencil size={22} /><div><h2>Mục tiêu bài học</h2><p>Giáo viên chưa thêm mục tiêu cho bài này.</p></div></section>}
        </aside>

        <main className="lesson-main-column">
          <figure className="lesson-detail-cover">
            <img src={lesson.coverUrl || fallbackLessonCover(lesson)} alt={`Ảnh bìa bài ${lesson.title}`} />
            <figcaption className="lesson-cover-labels">
              <span>{lesson.grade ? `Lớp ${lesson.grade}` : "Liên khối"}</span>
              {(lesson.groups || (lesson.group ? [lesson.group] : [])).map((group) => <span key={`group-${group.id}`}>{group.name}</span>)}
              {(lesson.topics || (lesson.topic ? [lesson.topic] : [])).map((topic) => <span key={`topic-${topic.id}`}>{topic.name}</span>)}
            </figcaption>
          </figure>
          <header className="lesson-header">
            <h1>{lesson.title}</h1>
            {lesson.summary && <p>{lesson.summary}</p>}
            <small>Cập nhật bởi {lesson.author}</small>
          </header>
          {!featuresLoading && features.knowledgeMaps && <div className="mt-5">
            <Link className="button-secondary" to={`/so-do-tri-thuc/${lesson.slug}`}>
              <TreeStructure size={18} /> Mở sơ đồ tri thức
            </Link>
          </div>}
          <div className="lesson-content reader-content" dangerouslySetInnerHTML={{ __html: lesson.contentHtml || "" }} />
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
                  ) : user ? (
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
                  ) : (
                    <div key={resource.id} className="resource-item resource-item-locked">
                      <DownloadSimple size={20} />
                      <span><strong>{resource.title}</strong><small>{resource.description || resource.original_filename}</small></span>
                      <Link to="/dang-nhap">Đăng nhập để tải</Link>
                    </div>
                  )
                )}
              </div>
            </section>
          ) : null}
        </main>
        <aside className="lesson-discussion-sidebar">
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
        </aside>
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
