export type LearningVisit = {
  slug: string
  title: string
  grade: number | null
  group: string | null
  visitedAt: string
}

const historyLimit = 8

function storageKey(accountId: number | string) {
  return `vlab:learning-history:${accountId}`
}

export function readLearningHistory(accountId: number | string): LearningVisit[] {
  try {
    const stored = localStorage.getItem(storageKey(accountId))
    const visits: unknown = stored ? JSON.parse(stored) : []
    if (!Array.isArray(visits)) return []
    return visits.filter((visit): visit is LearningVisit =>
      Boolean(visit && typeof visit.slug === "string" && typeof visit.title === "string" && typeof visit.visitedAt === "string")
    ).slice(0, historyLimit)
  } catch {
    return []
  }
}

export function recordLearningVisit(accountId: number | string, visit: Omit<LearningVisit, "visitedAt">) {
  const history = readLearningHistory(accountId).filter((item) => item.slug !== visit.slug)
  history.unshift({ ...visit, visitedAt: new Date().toISOString() })
  localStorage.setItem(storageKey(accountId), JSON.stringify(history.slice(0, historyLimit)))
}
