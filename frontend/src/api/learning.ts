import api from "./api"

export type Category = { id: number; kind: "group" | "topic"; name: string }
export type ClassItem = { id: number; name: string; grade: number; student_count?: number }
export type Resource = { id: number; title: string; description: string; kind: "file" | "link"; original_filename?: string; external_url?: string; created_at: string; archived_at?: string | null; lesson?: { id: number; slug: string; title: string; grade: number | null; group: string | null } | null; lessons?: Array<{ id: number; slug: string; title: string; grade: number | null; group: string | null }> }
export type Objective = { id: number; body: string; sort_order: number; completed?: boolean }
export type Annotation = { id: number; quote: string; prefix: string; suffix: string; note: string; color: "yellow" | "green" | "blue" | "pink"; start_offset?: number | null; end_offset?: number | null; created_at: string; updated_at: string }
export type LessonComment = { id: number; parent_id: number | null; body: string; status: "visible" | "hidden" | "deleted"; account_id: number; display_name: string; created_at: string; updated_at: string }
export type LibraryResource = Resource & { lesson: { id: number; slug: string; title: string; grade: number | null; group: string | null } }
export type WritingActivity = { id: number; lesson_id: number; instructions: string; is_active: boolean }
export type WritingDraft = { id: number; before_text: string; after_text: string; revision_note: string }
export type WritingCard = { id: number; step: "red" | "yellow" | "blue" | "green"; position_note: string; issue_note: string; suggestion: string; accepted_at: string | null }
export type Lesson = {
  id: number; slug: string; title: string; summary: string; objectives: string; contentHtml?: string; grade: number | null
  status: "draft" | "published" | "archived"; visibility: "public" | "authenticated" | "grade_or_class" | "teacher_only"
  group: { id: number; name: string } | null; topic: { id: number; name: string } | null; author: string; updatedAt: string; publishedAt: string | null; resourceCount?: number; classIds?: number[]; resources?: Resource[]; objectivesList?: Objective[]
}
export type LessonPayload = { title: string; slug?: string; summary: string; objectives: string; contentHtml: string; grade: number | null; groupId: number | null; topicId: number | null; status: Lesson["status"]; visibility: Lesson["visibility"]; classIds: number[] }

export const learningApi = {
  profile: async () => (await api.get<{ profile: { displayName: string; username: string } }>("/auth/profile")).data,
  updateProfile: async (displayName: string) => (await api.put<{ profile: { displayName: string; username: string } }>("/auth/profile", { displayName })).data,
  catalog: async () => (await api.get<{ categories: Category[] }>("/learning/catalog")).data,
  lessons: async (params: Record<string, string | number | undefined>) => (await api.get<{ lessons: Lesson[] }>("/learning/lessons", { params })).data,
  lesson: async (slug: string) => (await api.get<{ lesson: Lesson }>(`/learning/lessons/${slug}`)).data,
  resources: async (params: Record<string, string | number | undefined>) => (await api.get<{ resources: LibraryResource[] }>("/learning/resources", { params })).data,
  toggleObjective: async (slug: string, objectiveId: number) => (await api.post<{ completed: boolean }>(`/learning/lessons/${slug}/objectives/${objectiveId}/toggle`)).data,
  annotations: async (slug: string) => (await api.get<{ annotations: Annotation[] }>(`/learning/lessons/${slug}/annotations`)).data,
  addAnnotation: async (slug: string, payload: Pick<Annotation, "quote" | "prefix" | "suffix" | "note" | "color"> & { startOffset?: number; endOffset?: number }) => (await api.post<{ annotation: Annotation }>(`/learning/lessons/${slug}/annotations`, payload)).data,
  deleteAnnotation: (id: number) => api.delete(`/learning/annotations/${id}`),
  comments: async (slug: string) => (await api.get<{ comments: LessonComment[] }>(`/learning/lessons/${slug}/comments`)).data,
  addComment: async (slug: string, body: string, parentId?: number) => (await api.post<{ comment: LessonComment }>(`/learning/lessons/${slug}/comments`, { body, parentId })).data,
  updateComment: async (id: number, body: string) => (await api.put<{ comment: Pick<LessonComment, "id" | "body" | "updated_at"> }>(`/learning/comments/${id}`, { body })).data,
  deleteComment: (id: number) => api.delete(`/learning/comments/${id}`),
  writingActivity: async (slug: string) => (await api.get<{ activity: WritingActivity; draft: WritingDraft | null; cards: WritingCard[] }>(`/learning/lessons/${slug}/writing-activity`)).data,
  saveWritingDraft: (slug: string, payload: { beforeText: string; afterText: string; revisionNote: string }) => api.put(`/learning/lessons/${slug}/writing-activity/draft`, payload),
  addWritingCard: async (slug: string, payload: { step: WritingCard["step"]; positionNote: string; issueNote: string; suggestion: string }) => (await api.post<{ card: WritingCard }>(`/learning/lessons/${slug}/writing-activity/cards`, payload)).data,
  acceptWritingCard: async (id: number) => (await api.put<{ card: WritingCard }>(`/learning/writing-cards/${id}/accept`)).data,
  teacherLessons: async () => (await api.get<{ lessons: Lesson[] }>("/learning/teacher/lessons")).data,
  createLesson: async (payload: LessonPayload) => (await api.post<{ lesson: Pick<Lesson, "id" | "slug"> }>("/learning/teacher/lessons", payload)).data,
  updateLesson: async (id: number, payload: LessonPayload) => (await api.put<{ lesson: Pick<Lesson, "id" | "slug"> }>(`/learning/teacher/lessons/${id}`, payload)).data,
  archiveLesson: (id: number) => api.post(`/learning/teacher/lessons/${id}/archive`),
  restoreLesson: (id: number) => api.post(`/learning/teacher/lessons/${id}/restore`),
  deleteLesson: (id: number) => api.delete(`/learning/teacher/lessons/${id}`),
  categories: async () => (await api.get<{ categories: Category[] }>("/learning/teacher/categories")).data,
  addCategory: async (kind: Category["kind"], name: string) => (await api.post<{ category: Category }>("/learning/teacher/categories", { kind, name })).data,
  deleteCategory: (id: number) => api.delete(`/learning/teacher/categories/${id}`),
  archiveCategory: (id: number) => api.post(`/learning/teacher/categories/${id}/archive`),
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
  teacherResources: async (params: Record<string, string | number | undefined> = {}) => (await api.get<{ resources: Resource[] }>("/learning/teacher/resources", { params })).data,
  createStandaloneLink: (title: string, description: string, url: string) => api.post("/learning/teacher/resources/link", { title, description, url }),
  createStandaloneFile: (title: string, description: string, file: File) => { const form = new FormData(); form.append("title", title); form.append("description", description); form.append("file", file); return api.post("/learning/teacher/resources/file", form) },
  archiveResource: (id: number) => api.post(`/learning/teacher/resources/${id}/archive`),
  attachResource: (resourceId: number, lessonId: number) => api.post(`/learning/teacher/resources/${resourceId}/lessons`, { lessonId }),
  detachResource: (resourceId: number, lessonId: number) => api.delete(`/learning/teacher/resources/${resourceId}/lessons/${lessonId}`),
  importStudents: (file: File) => { const form = new FormData(); form.append("file", file); return api.post<{ imported: number }>("/learning/teacher/students/import", form) },
  teacherProgress: async (lessonId: number) => (await api.get(`/learning/teacher/lessons/${lessonId}/progress`)).data,
  moderateComment: (id: number, status: "visible" | "hidden") => api.put(`/learning/teacher/comments/${id}/status`, { status }),
}
