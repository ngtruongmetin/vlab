# VLab Chat Handoff

## Mục tiêu sản phẩm

VLab là nền tảng học Ngữ văn THCS cho học sinh lớp 6-9 và giáo viên.
Các phân hệ chính: Học Văn, sơ đồ tri thức, Xưởng kỹ năng, Hộp Giải Pháp,
Sân chơi và Góc giáo viên. Học Văn là feature đầu tiên đã hoàn thiện ở mức MVP.

## Chạy dự án

```powershell
docker compose up --build -d
```

- Frontend: `http://localhost:58741`
- Backend API: `http://localhost:58742/api`
- PostgreSQL chạy trong Compose.
- Seed mặc định khi chạy Compose/cài mới: `admin` / `admin123` (role `teacher`).
  Đổi mật khẩu sau lần đăng nhập đầu tiên; database đã có tài khoản không bị đổi seed.

Lệnh kiểm tra:

```powershell
Set-Location frontend; npm run lint; npm run build
Set-Location ../backend; node --check server.js
```

## Kiến trúc

- Frontend: React 19, TypeScript, Vite, React Router, Tailwind, Axios,
  Tiptap WYSIWYG. `frontend/src/api/api.ts` là Axios client chung.
- Backend: Node 20, Express 5 CommonJS, PostgreSQL 16, session PostgreSQL,
  bcrypt. Không dùng JWT.
- Hai vai trò duy nhất: `student`, `teacher`. Authorization phải ở backend.
- Docker development dùng Vite proxy; production build dùng Nginx proxy `/api`.
- Uploaded learning files nằm ở `backend/assets/learning`, không được expose qua
  static route; chỉ tải qua endpoint có kiểm tra quyền.

## Học Văn MVP

Backend module: `backend/modules/learning/routes.js`.

Data chính:

- `classes`, `enrollments`: student có thể thuộc nhiều lớp.
- `learning_categories`: `group` và `topic` dùng chung toàn hệ thống.
- `lessons`: status `draft`, `published`, `archived`; visibility `public`,
  `authenticated`, `grade_or_class`, `teacher_only`.
- `lesson_class_scopes`: khi scope theo khối/lớp, teacher chọn khối trước.
  Không chọn lớp là mọi lớp trong khối; chọn lớp là chỉ các lớp đó.
- `resources`: file hoặc external link, luôn gắn với lesson.
- `system_settings`: hiện có `student_registration_requires_approval`.

API nổi bật:

- Public: `GET /api/learning/catalog`, `GET /api/learning/lessons`,
  `GET /api/learning/lessons/:slug`.
- Resource protected: `GET /api/learning/resources/:id/download`.
- Teacher: toàn bộ dưới `/api/learning/teacher/*` cho lesson, resource,
  category, class, student import, account approval và registration setting.
- Auth: `POST /api/auth/register` chỉ tạo `student`; account pending không đăng
  nhập được cho đến khi teacher duyệt.

Frontend nổi bật:

- `/hoc-van`: catalog có search/lọc.
- `/hoc-van/:slug`: chi tiết bài học và resource.
- `/giao-vien/hoc-van`: WYSIWYG, lesson/resource, category, class, import và
  duyệt tài khoản.
- `frontend/src/components/Selector.tsx`: dùng cho dropdown, đặc biệt khối/lớp.

## Quy ước và lưu ý

- HTML từ WYSIWYG được sanitize ở backend bằng `sanitize-html` trước khi lưu.
- Teacher có quyền quản lý toàn bộ nội dung Học Văn, không chỉ nội dung tự tạo.
- Import Excel cần 4 cột: `display_name`, `username`, `password`, `class_name`.
- Không triển khai snapshot/restore version; V1 chỉ audit người tạo/cập nhật và
  timestamp.
- `npm audit` backend hiện báo 4 advisory dependency. Chưa chạy `npm audit fix`
  vì không nên nâng dependency cưỡng bức khi chưa review.

## Đã xác minh

- Frontend lint và production build pass.
- Docker development stack chạy healthy.
- Docker production Nginx build pass.
- Smoke test đã kiểm tra: login teacher, registration pending, approval rule,
  tạo lesson, public catalog/detail, scope khối/lớp, import Excel enrollment,
  upload/download file qua endpoint quyền và static file path trả 404.

## Việc nên làm tiếp theo

1. Sơ đồ tri thức: model map/node/edge, viewer cho student và editor cho teacher;
   liên kết map với lesson đã có.
2. Hoàn thiện quản lý account: đổi mật khẩu, profile, khóa tài khoản, export
   template Excel.
3. Xưởng kỹ năng: assignment, submission, feedback dựa trên lesson/resource.
