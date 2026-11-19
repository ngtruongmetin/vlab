import api from "./api"

export type Category = { id: number; kind: "group" | "topic"; name: string }
export type ClassItem = { id: number; name: string; grade: number; student_count?: number }
export type Resource = { id: number; title: string; description: string; kind: "file" | "link"; original_filename?: string; external_url?: string; created_at: string }
export type Lesson = {
  id: number; slug: string; title: string; summary: string; objectives: string; contentHtml?: string; grade: number | null
  status: "draft" | "published" | "archived"; visibility: "public" | "authenticated" | "grade_or_class" | "teacher_only"
  group: { id: number; name: string } | null; topic: { id: number; name: string } | null; author: string; updatedAt: string; publishedAt: string | null; classIds?: number[]; resources?: Resource[]
}
export type LessonPayload = { title: string; slug?: string; summary: string; objectives: string; contentHtml: string; grade: number | null; groupId: number | null; topicId: number | null; status: Lesson["status"]; visibility: Lesson["visibility"]; classIds: number[] }

export const learningApi = {
  catalog: async () => (await api.get<{ categories: Category[] }>("/learning/catalog")).data,
  lessons: async (params: Record<string, string | number | undefined>) => (await api.get<{ lessons: Lesson[] }>("/learning/lessons", { params })).data,
  lesson: async (slug: string) => (await api.get<{ lesson: Lesson }>(`/learning/lessons/${slug}`)).data,
  teacherLessons: async () => (await api.get<{ lessons: Lesson[] }>("/learning/teacher/lessons")).data,
  createLesson: async (payload: LessonPayload) => (await api.post<{ lesson: Pick<Lesson, "id" | "slug"> }>("/learning/teacher/lessons", payload)).data,
  updateLesson: async (id: number, payload: LessonPayload) => (await api.put<{ lesson: Pick<Lesson, "id" | "slug"> }>(`/learning/teacher/lessons/${id}`, payload)).data,
  archiveLesson: (id: number) => api.post(`/learning/teacher/lessons/${id}/archive`),
  categories: async () => (await api.get<{ categories: Category[] }>("/learning/teacher/categories")).data,
  addCategory: async (kind: Category["kind"], name: string) => (await api.post<{ category: Category }>("/learning/teacher/categories", { kind, name })).data,
  deleteCategory: (id: number) => api.delete(`/learning/teacher/categories/${id}`),
  classes: async () => (await api.get<{ classes: ClassItem[] }>("/learning/teacher/classes")).data,
  addClass: async (name: string, grade: number) => (await api.post<{ class: ClassItem }>("/learning/teacher/classes", { name, grade })).data,
  accounts: async (status?: string) => (await api.get<{ accounts: Array<{ id: number; username: string; display_name: string; status: string; created_at: string }> }>("/learning/teacher/accounts", { params: { status } })).data,
  decideAccount: (id: number, status: "approved" | "rejected") => api.post(`/learning/teacher/accounts/${id}/decision`, { status }),
  registrationSetting: async () => (await api.get<{ requiresApproval: boolean }>("/learning/teacher/settings/registration")).data,
  updateRegistrationSetting: async (requiresApproval: boolean) => (await api.put<{ requiresApproval: boolean }>("/learning/teacher/settings/registration", { requiresApproval })).data,
  uploadResource: async (lessonId: number, title: string, description: string, file: File) => {
    const form = new FormData(); form.append("title", title); form.append("description", description); form.append("file", file)
    return api.post(`/learning/teacher/lessons/${lessonId}/resources/file`, form)
  },
  addLink: (lessonId: number, title: string, description: string, url: string) => api.post(`/learning/teacher/lessons/${lessonId}/resources/link`, { title, description, url }),
  deleteResource: (id: number) => api.delete(`/learning/teacher/resources/${id}`),
  importStudents: (file: File) => { const form = new FormData(); form.append("file", file); return api.post<{ imported: number }>("/learning/teacher/students/import", form) },
}
