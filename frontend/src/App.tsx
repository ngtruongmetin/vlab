import { Toaster } from "react-hot-toast"
import { Route, Routes } from "react-router-dom"
import { RequireRole } from "./auth/RequireRole"
import { SiteLayout } from "./components/SiteLayout"
import { DashboardPage } from "./pages/DashboardPage"
import { HomePage } from "./pages/HomePage"
import { LoginPage } from "./pages/LoginPage"
import { ModulePage } from "./pages/ModulePage"
import { NotFoundPage } from "./pages/NotFoundPage"

export default function App() { return <><Routes><Route element={<SiteLayout />}><Route index element={<HomePage />} /><Route path="dang-nhap" element={<LoginPage />} /><Route path="hoc-van" element={<ModulePage title="Học Văn" description="Một thư viện kiến thức có tổ chức cho hành trình đọc, viết và cảm thụ văn học." next="/so-do-tri-thuc" nextLabel="Xem sơ đồ tri thức" />} /><Route path="xuong-ky-nang" element={<ModulePage title="Xưởng kỹ năng" description="Nơi luyện đọc hiểu, viết, lập luận và phản biện qua các bài tập có định hướng." next="/hop-giai-phap" nextLabel="Đến Hộp Giải Pháp" />} /><Route path="hop-giai-phap" element={<ModulePage title="Hộp Giải Pháp" description="Mỗi vấn đề được lắng nghe, mỗi ý tưởng có cơ hội thay đổi." next="/san-choi" nextLabel="Khám phá Sân chơi" />} /><Route path="san-choi" element={<ModulePage title="Sân chơi" description="Các thử thách tương tác sẽ giúp việc học Ngữ văn gần gũi và chủ động hơn." next="/hoc-van" nextLabel="Quay lại Học Văn" />} /><Route path="so-do-tri-thuc" element={<ModulePage title="Sơ đồ tri thức" description="Không gian trực quan để kết nối khái niệm, tác giả, tác phẩm và kỹ năng." next="/hoc-van" nextLabel="Khám phá Học Văn" />} /><Route element={<RequireRole roles={["student"]} />}><Route path="hoc-sinh" element={<DashboardPage />} /></Route><Route element={<RequireRole roles={["teacher"]} />}><Route path="giao-vien" element={<DashboardPage />} /></Route><Route path="*" element={<NotFoundPage />} /></Route></Routes><Toaster position="top-right" /></> }
