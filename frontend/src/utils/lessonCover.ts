import type { Lesson } from "../api/learning"

const fallbackCovers = ["/images/book1.png", "/images/book2.png"]
const assignedCovers = new Map<number, string>()

export function fallbackLessonCover(lesson: Pick<Lesson, "id" | "group" | "topic">) {
  let cover = assignedCovers.get(lesson.id)
  if (!cover) {
    cover = fallbackCovers[Math.floor(Math.random() * fallbackCovers.length)]
    assignedCovers.set(lesson.id, cover)
  }
  return cover
}
