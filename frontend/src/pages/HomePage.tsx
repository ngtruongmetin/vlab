import { ArrowRight, BookOpenText, LockKey } from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { learningApi, type Lesson } from "../api/learning"
import type { LessonTeaser } from "../api/learning"
import { useAuth } from "../auth/AuthContext"
import { fallbackLessonCover } from "../utils/lessonCover"

type HomeLesson = { lesson: Lesson; locked: false } | { lesson: LessonTeaser; locked: true }

export function HomePage() {
  const [lessons, setLessons] = useState<HomeLesson[]>([])
  const { user, loading: authLoading } = useAuth()
  useEffect(() => {
    if (authLoading) return
    void Promise.all([
      learningApi.lessons({}).then((data) => data.lessons).catch(() => [] as Lesson[]),
      user ? Promise.resolve([] as LessonTeaser[]) : learningApi.lessonTeasers().then((data) => data.lessons).catch(() => [] as LessonTeaser[]),
    ]).then(([available, teasers]) => {
      const combined: HomeLesson[] = [
        ...available.map((lesson) => ({ lesson, locked: false as const })),
        ...teasers.map((lesson) => ({ lesson, locked: true as const })),
      ]
      combined.sort((a, b) => new Date(b.lesson.publishedAt || 0).getTime() - new Date(a.lesson.publishedAt || 0).getTime())
      setLessons(combined.slice(0, 3))
    })
  }, [authLoading, user])

  return <>
    <section className="home-hero">
      <div className="home-hero-inner mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:py-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-12 lg:px-8 lg:py-12">
        <div className="home-hero-copy">
          <p className="eyebrow">Một trang văn, nhiều cách nhìn</p>
          <h1 className="display-title mt-5">Học Văn để<br /><em>hiểu mình,</em><br />hiểu người.</h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-ink/70 sm:text-lg sm:leading-8">Cùng đọc những câu chuyện hay, tìm điều ẩn sau con chữ và viết nên suy nghĩ của riêng em.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="button-primary" to="/hoc-van">Bắt đầu khám phá <ArrowRight size={18} /></Link>
            <Link className="home-text-link" to="/hop-giai-phap">Gửi một ý tưởng <ArrowRight size={17} /></Link>
          </div>
        </div>

        <div className="home-hero-art"><img src="/images/hero.png" alt="Ảnh cô gái đọc sách" /></div>
      </div>
    </section>

    <section className="home-lessons">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:py-16 lg:px-8 lg:py-20">
        <div className="home-section-heading"><div><p className="eyebrow">Không gian học Ngữ văn</p><h2 className="display-title mt-3">Học Văn</h2><p className="mt-3 max-w-xl leading-7 text-ink/65">Đọc tác phẩm, khám phá tiếng Việt và tìm cách diễn đạt suy nghĩ của riêng em.</p></div><Link className="home-text-link" to="/hoc-van">Xem thư viện bài học <ArrowRight size={17} /></Link></div>
        <div className="home-lesson-grid">{lessons.length ? lessons.map(({ lesson, locked }, index) => {
          const destination = locked
            ? `/dang-nhap?returnTo=${encodeURIComponent(`/hoc-van/${lesson.slug}`)}`
            : `/hoc-van/${lesson.slug}`
          const cover = lesson.coverUrl || (locked ? "/images/book1.png" : fallbackLessonCover(lesson))
          return <Link key={lesson.slug} className="home-lesson" to={destination}>
            <img className="home-lesson-cover" src={cover} alt={`Ảnh bìa bài ${lesson.title}`} />
            <div className="home-lesson-copy"><span className="home-lesson-index">0{index + 1}</span><p className="home-lesson-grade">{lesson.grade ? `Lớp ${lesson.grade}` : "Liên khối"}</p><h3>{lesson.title}</h3>{lesson.summary && <p className="home-lesson-summary">{lesson.summary}</p>}<span className="home-lesson-action">{locked ? <><LockKey size={16} /> Đăng nhập để đọc</> : <>Đọc bài <ArrowRight size={16} /></>}</span></div>
          </Link>
        }) : <div className="home-lessons-empty"><BookOpenText size={25} /><p>Bài học mới sẽ xuất hiện ở đây khi được xuất bản.</p></div>}</div>
      </div>
    </section>

    <section className="home-ideas-wrap mx-auto max-w-7xl px-4 py-14 sm:py-16 lg:px-8 lg:py-20">
      <div className="home-ideas">
        <div className="home-ideas-art"><img src="/images/discuss.png" alt="Học sinh cùng tham gia giờ học trên lớp" /></div>
        <div className="home-ideas-copy"><p className="eyebrow">Chức năng nổi bật</p><h2 className="display-title mt-3">Hộp Giải Pháp</h2><p className="mt-4 max-w-lg leading-7 text-white/75">Một nơi để học sinh chia sẻ điều cần thay đổi, lắng nghe góc nhìn khác và cùng đề xuất giải pháp thiết thực.</p><Link className="home-ideas-link" to="/hop-giai-phap">Mở Hộp Giải Pháp <ArrowRight size={18} /></Link></div>
      </div>
    </section>
  </>
}
