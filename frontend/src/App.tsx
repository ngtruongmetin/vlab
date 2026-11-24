import { lazy, Suspense } from "react"
import { Toaster } from "react-hot-toast"
import { Route, Routes } from "react-router-dom"
import { Navigate } from "react-router-dom"
import { RequireRole } from "./auth/RequireRole"
import { SiteLayout } from "./components/SiteLayout"
import { DashboardPage } from "./pages/DashboardPage"
import { HomePage } from "./pages/HomePage"
import { LearningCatalogPage } from "./pages/LearningCatalogPage"
import { LessonDetailPage } from "./pages/LessonDetailPage"
import { LoginPage } from "./pages/LoginPage"
import { ModulePage } from "./pages/ModulePage"
import { NotFoundPage } from "./pages/NotFoundPage"
import { RegisterPage } from "./pages/RegisterPage"
import { ResourceLibraryPage } from "./pages/ResourceLibraryPage"
import { SolutionsPage } from "./pages/SolutionsPage"
import { SolutionEntryPage } from "./pages/SolutionEntryPage"
import { KnowledgeMapsPage } from "./pages/KnowledgeMapsPage"
import { TeacherSolutionsPage } from "./pages/TeacherSolutionsPage"
import { TeacherResourcesPage } from "./pages/TeacherResourcesPage"
import { TeacherSettingsPage } from "./pages/TeacherSettingsPage"
import { TeacherStudentsPage } from "./pages/TeacherStudentsPage"
import { FeatureFlagsProvider } from "./features/FeatureFlagsContext"
import { useFeatureFlags } from "./features/useFeatureFlags"
import type { LearningModuleFeatures } from "./api/learning"

const TeacherLearningPage = lazy(() => import("./pages/TeacherLearningPage").then((module) => ({ default: module.TeacherLearningPage })))

export default function App() {
  return <FeatureFlagsProvider><Routes><Route element={<SiteLayout />}>
    <Route index element={<HomePage />} />
    <Route path="dang-nhap" element={<LoginPage />} />
    <Route path="dang-ky" element={<RegisterPage />} />
    <Route path="hoc-van" element={<LearningCatalogPage />} />
    <Route path="hoc-lieu" element={<ResourceLibraryPage />} />
    <Route path="hoc-van/:slug" element={<LessonDetailPage />} />
    <Route path="so-do-tri-thuc" element={<FeatureGate feature="knowledgeMaps"><KnowledgeMapsPage /></FeatureGate>} />
    <Route path="so-do-tri-thuc/:slug" element={<FeatureGate feature="knowledgeMaps"><KnowledgeMapsPage /></FeatureGate>} />
    <Route path="xuong-ky-nang" element={<FeatureGate feature="writingWorkshop"><ModulePage title="Xưởng kỹ năng" description="Nơi luyện đọc hiểu, viết, lập luận và phản biện qua các bài tập có định hướng." next="/hop-giai-phap" nextLabel="Đến Hộp Giải Pháp" /></FeatureGate>} />
    <Route path="hop-giai-phap" element={<SolutionsPage />} />
    <Route path="hop-giai-phap/:id" element={<SolutionEntryPage />} />
    <Route path="san-choi" element={<FeatureGate feature="playground"><ModulePage title="Sân chơi" description="Các thử thách tương tác sẽ giúp việc học Ngữ văn gần gũi và chủ động hơn." next="/hoc-van" nextLabel="Quay lại Học Văn" /></FeatureGate>} />
    <Route element={<RequireRole roles={["student"]} />}><Route path="hoc-sinh" element={<DashboardPage />} /></Route>
    <Route element={<RequireRole roles={["teacher"]} />}><Route path="giao-vien" element={<DashboardPage />} /><Route path="giao-vien/hoc-van" element={<Suspense fallback={<div className="page-status">Đang tải góc Học Văn...</div>}><TeacherLearningPage /></Suspense>} /><Route path="giao-vien/so-do-tri-thuc" element={<FeatureGate feature="knowledgeMaps"><KnowledgeMapsPage /></FeatureGate>} /><Route path="giao-vien/so-do-tri-thuc/:slug" element={<FeatureGate feature="knowledgeMaps"><KnowledgeMapsPage /></FeatureGate>} /></Route>
    <Route element={<RequireRole roles={["teacher"]} />}><Route path="giao-vien/hop-giai-phap" element={<TeacherSolutionsPage />} /></Route>
    <Route element={<RequireRole roles={["teacher"]} />}><Route path="giao-vien/hoc-lieu" element={<TeacherResourcesPage />} /><Route path="giao-vien/hoc-sinh" element={<TeacherStudentsPage />} /><Route path="giao-vien/cau-hinh" element={<TeacherSettingsPage />} /></Route>
    <Route path="*" element={<NotFoundPage />} />
  </Route></Routes><Toaster position="top-right" /></FeatureFlagsProvider>
}

function FeatureGate({ feature, children }: { feature: keyof LearningModuleFeatures; children: React.ReactNode }) {
  const { features, loading } = useFeatureFlags()
  if (loading) return <section className="page-status">Đang tải cấu hình...</section>
  return features[feature] ? children : <Navigate to="/" replace />
}
