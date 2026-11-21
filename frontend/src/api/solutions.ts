import api from "./api"

export type SolutionEntry = { id: number; publicCode: string; topicId: number | null; topicTitle: string | null; title: string; problem: string; evidence: string; perspectives: string; solution: string; actionSteps: string; followUp: string; avoidNote: string; sourceNote: string; categories: string[]; status: string; featured: boolean; approvedAt: string | null; createdAt: string; updatedAt: string; teacherNote?: string }
export type SolutionTopic = { id: number; title: string; prompt: string; grade: number | null }
export type SolutionPayload = { topicId?: number | null; title: string; problem: string; evidence: string; perspectives: string; solution: string; actionSteps: string; followUp: string; avoidNote: string; sourceNote: string; safetyChecked: boolean }
export type SolutionComment = { id: number; parent_id: number | null; body: string; status: "visible" | "hidden" | "deleted"; account_id: number; display_name: string; created_at: string }

export const solutionsApi = {
  topics: async () => (await api.get<{ topics: SolutionTopic[] }>("/solutions/topics")).data,
  entries: async (params: Record<string, string | boolean | undefined> = {}) => (await api.get<{ entries: SolutionEntry[] }>("/solutions/entries", { params })).data,
  entry: async (id: number) => (await api.get<{ entry: SolutionEntry }>(`/solutions/entries/${id}`)).data,
  submit: async (payload: SolutionPayload) => (await api.post<{ entry: SolutionEntry }>("/solutions/entries", payload)).data,
  myEntries: async () => (await api.get<{ entries: SolutionEntry[] }>("/solutions/my-entries")).data,
  updateEntry: async (id: number, payload: SolutionPayload) => (await api.put<{ entry: SolutionEntry }>(`/solutions/entries/${id}`, payload)).data,
  report: (id: number, reason: string) => api.post(`/solutions/entries/${id}/reports`, { reason }),
  comments: async (id: number) => (await api.get<{ comments: SolutionComment[] }>(`/solutions/entries/${id}/comments`)).data,
  addComment: async (id: number, body: string, parentId?: number) => (await api.post<{ comment: SolutionComment }>(`/solutions/entries/${id}/comments`, { body, parentId })).data,
  updateComment: (id: number, body: string) => api.put(`/solutions/comments/${id}`, { body }),
  deleteComment: (id: number) => api.delete(`/solutions/comments/${id}`),
  teacherEntries: async () => (await api.get<{ entries: SolutionEntry[] }>("/solutions/teacher/entries")).data,
  teacherTopics: async () => (await api.get<{ topics: Array<SolutionTopic & { archived_at: string | null }> }>("/solutions/teacher/topics")).data,
  createTopic: (payload: { title: string; prompt: string; grade?: number | null; classIds?: number[] }) => api.post("/solutions/teacher/topics", payload),
  review: (id: number, payload: { status: string; teacherNote: string; categories: string[]; featured: boolean }) => api.put(`/solutions/teacher/entries/${id}/review`, payload),
  archiveEntry: (id: number, archived = true) => api.put(`/solutions/teacher/entries/${id}/archive`, { archived }),
  archiveTopic: (id: number, archived = true) => api.put(`/solutions/teacher/topics/${id}/archive`, { archived }),
}
