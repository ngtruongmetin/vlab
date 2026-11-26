import api from "./api"

export type Category = { id: number; kind: "group" | "topic"; name: string }
export type ClassItem = { id: number; name: string; grade: number; student_count?: number }
export type StudentAccount = { id: number; username: string; display_name: string; status: "pending" | "approved" | "rejected"; is_active: boolean; created_at: string; class_id: number | null; class_name: string | null }
export type StudentPayload = { displayName: string; username: string; password?: string; classId: number; status: StudentAccount["status"] }
export type Resource = { id: number; title: string; description: string; kind: "file" | "link"; original_filename?: string; external_url?: string; created_at: string; archived_at?: string | null; lesson?: { id: number; slug: string; title: string; grade: number | null; group: string | null } | null; lessons?: Array<{ id: number; slug: string; title: string; grade: number | null; group: string | null }> }
export type Objective = { id: number; body: string; sort_order: number; completed?: boolean }
export type LessonComment = { id: number; parent_id: number | null; body: string; status: "visible" | "hidden" | "deleted"; account_id: number; display_name: string; created_at: string; updated_at: string }
export type LibraryResource = Resource & { lesson: { id: number; slug: string; title: string; grade: number | null; group: string | null } }
export type WritingActivity = { id: number; lesson_id: number; instructions: string; is_active: boolean }
export type WritingDraft = { id: number; before_text: string; after_text: string; revision_note: string }
export type WritingCard = { id: number; step: "red" | "yellow" | "blue" | "green"; position_note: string; issue_note: string; suggestion: string; accepted_at: string | null }
export type KnowledgeNode = { id: string; label: string; kind: "lesson" | "objective" | "section" | "custom"; parentId: string | null; x: number; y: number }
export type KnowledgeEdge = { id: string; source: string; target: string }
export type KnowledgeMap = { nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; generated_at: string; updated_at: string }
export type KnowledgeLesson = { id: number; slug: string; title: string; summary: string; grade: number | null; groups?: Category[]; group?: string | null; status?: Lesson["status"]; has_map?: boolean; updatedAt?: string }
export type LearningModuleFeatures = { writingWorkshop: boolean; playground: boolean; knowledgeMaps: boolean }
export type Lesson = {
  id: number; slug: string; title: string; summary: string; objectives: string; contentHtml?: string; grade: number | null
  coverUrl?: string | null
  status: "draft" | "published" | "archived"; visibility: "public" | "authenticated" | "grade_or_class" | "teacher_only"
  groups?: Category[]; topics?: Category[]; group: Category | null; topic: Category | null; author: string; updatedAt: string; publishedAt: string | null; resourceCount?: number; classIds?: number[]; resources?: Resource[]; objectivesList?: Objective[]
}
export type LessonPayload = { title: string; slug?: string; summary: string; objectives: string; contentHtml: string; grade: number | null; groupIds: number[]; topicIds: number[]; status: Lesson["status"]; visibility: Lesson["visibility"]; classIds: number[] }
export type LessonTeaser = { id: number; slug: string; title: string; summary: string; grade: number | null; coverUrl: string | null; publishedAt: string | null }

export const learningApi = {
  moduleFeatures: async () => (await api.get<{ features: LearningModuleFeatures }>("/learning/features")).data,
  teacherModuleFeatures: async () => (await api.get<{ features: LearningModuleFeatures }>("/learning/teacher/settings/features")).data,
  updateModuleFeature: async (key: keyof LearningModuleFeatures, enabled: boolean) => (await api.put<{ features: LearningModuleFeatures }>("/learning/teacher/settings/features", { key, enabled })).data,
  profile: async () => (await api.get<{ profile: { displayName: string; username: string } }>("/auth/profile")).data,
  updateProfile: async (displayName: string) => (await api.put<{ profile: { displayName: string; username: string } }>("/auth/profile", { displayName })).data,
  catalog: async () => (await api.get<{ categories: Category[] }>("/learning/catalog")).data,
  lessons: async (params: Record<string, string | number | undefined>) => (await api.get<{ lessons: Lesson[] }>("/learning/lessons", { params })).data,
  lessonTeasers: async () => (await api.get<{ lessons: LessonTeaser[] }>("/learning/lesson-teasers")).data,
  lesson: async (slug: string) => (await api.get<{ lesson: Lesson }>(`/learning/lessons/${slug}`)).data,
  uploadLessonCover: async (id: number, file: File) => { const form = new FormData(); form.append("cover", file); return (await api.post<{ coverUrl: string }>(`/learning/teacher/lessons/${id}/cover`, form)).data },
  deleteLessonCover: (id: number) => api.delete(`/learning/teacher/lessons/${id}/cover`),
  knowledgeMaps: async () => (await api.get<{ lessons: KnowledgeLesson[] }>("/learning/knowledge-maps")).data,
  knowledgeMap: async (slug: string) => (await api.get<{ map: KnowledgeMap; lesson: { id: number; slug: string; title: string } }>(`/learning/lessons/${slug}/knowledge-map`)).data,
  teacherKnowledgeMaps: async () => (await api.get<{ lessons: KnowledgeLesson[] }>("/learning/teacher/knowledge-maps")).data,
  teacherKnowledgeMap: async (slug: string) => (await api.get<{ map: KnowledgeMap; lesson: { id: number; slug: string; title: string } }>(`/learning/teacher/lessons/${slug}/knowledge-map`)).data,
  saveKnowledgeMap: async (lessonId: number, map: Pick<KnowledgeMap, "nodes" | "edges">) => (await api.put<{ map: KnowledgeMap }>(`/learning/teacher/lessons/${lessonId}/knowledge-map`, map)).data,
  resources: async (params: Record<string, string | number | undefined>) => (await api.get<{ resources: LibraryResource[] }>("/learning/resources", { params })).data,
  toggleObjective: async (slug: string, objectiveId: number) => (await api.post<{ completed: boolean }>(`/learning/lessons/${slug}/objectives/${objectiveId}/toggle`)).data,
  comments: async (slug: string) => (await api.get<{ comments: LessonComment[] }>(`/learning/lessons/${slug}/comments`)).data,
  addComment: async (slug: string, body: string, parentId?: number) => (await api.post<{ comment: LessonComment }>(`/learning/lessons/${slug}/comments`, { body, parentId })).data,
  updateComment: async (id: number, body: string) => (await api.put<{ comment: Pick<LessonComment, "id" | "body" | "updated_at"> }>(`/learning/comments/${id}`, { body })).data,
  deleteComment: (id: number) => api.delete(`/learning/comments/${id}`),
  writingActivity: async (slug: string) => (await api.get<{ activity: WritingActivity; draft: WritingDraft | null; cards: WritingCard[] }>(`/learning/lessons/${slug}/writing-activity`)).data,
  saveWritingDraft: (slug: string, payload: { beforeText: string; afterText: string; revisionNote: string }) => api.put(`/learning/lessons/${slug}/writing-activity/draft`, payload),
  addWritingCard: async (slug: string, payload: { step: WritingCard["step"]; positionNote: string; issueNote: string; suggestion: string }) => (await api.post<{ card: WritingCard }>(`/learning/lessons/${slug}/writing-activity/cards`, payload)).data,
  acceptWritingCard: async (id: number) => (await api.put<{ card: WritingCard }>(`/learning/writing-cards/${id}/accept`)).data,
  teacherLessons: async () => (await api.get<{ lessons: Lesson[] }>("/learning/teacher/lessons")).data,
  teacherLesson: async (id: number) => (await api.get<{ lesson: Lesson }>(`/learning/teacher/lessons/${id}`)).data,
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
  updateClass: async (id: number, name: string, grade: number) => (await api.put<{ class: ClassItem }>(`/learning/teacher/classes/${id}`, { name, grade })).data,
  deleteClass: (id: number) => api.delete(`/learning/teacher/classes/${id}`),
  accounts: async (params: { status?: string; q?: string } = {}) => (await api.get<{ accounts: StudentAccount[] }>("/learning/teacher/accounts", { params })).data,
  decideAccount: (id: number, status: "approved" | "rejected") => api.post(`/learning/teacher/accounts/${id}/decision`, { status }),
  createStudent: async (payload: StudentPayload) => (await api.post<{ account: StudentAccount }>("/learning/teacher/students", payload)).data,
  updateStudent: async (id: number, payload: StudentPayload) => (await api.put<{ account: StudentAccount }>(`/learning/teacher/students/${id}`, payload)).data,
  deleteStudent: (id: number) => api.delete(`/learning/teacher/students/${id}`),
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
