# VLab Technical Context

VLab là nền tảng học Ngữ văn THCS, phục vụ học sinh và giáo viên. Hai vai trò
canonical là `student` và `teacher`; kiểm tra quyền luôn được thực hiện ở API.

## Stack

- Frontend: React 19, TypeScript, Vite, React Router, Tailwind CSS, Axios.
- Backend: Node.js 20, Express 5, CommonJS, PostgreSQL 16 (`pg`).
- Xác thực: session HTTP-only lưu bằng `connect-pg-simple`; mật khẩu được hash
  bằng bcrypt. Không dùng JWT trừ khi có kế hoạch migration rõ ràng.
- Hạ tầng: Docker Compose; development dùng Vite proxy, production dùng Nginx
  proxy `/api`, phục vụ bundle frontend từ filesystem và dùng SPA fallback.
- Database và app mặc định dùng `Asia/Ho_Chi_Minh`.

## Cấu trúc

```text
frontend/  React SPA: api, auth, components, pages, styles
backend/   Express: config, middleware, modules, sql, utils, assets
deploy/    Nginx production image/configuration
docs/      Tài liệu kiến trúc và sản phẩm
```

Hai ứng dụng là package độc lập. Chạy lệnh npm bên trong thư mục tương ứng.

## Quy ước

- Dùng `src/api/api.ts` cho request đã xác thực; base URL là `/api` và luôn có
  `withCredentials`.
- Dữ liệu ngoài phải được validate ở backend trước khi thay đổi state.
- API lỗi trả về `{ "error": "..." }`; không để lộ secrets hoặc password hash.
- Schema được khởi tạo idempotent tại startup. Chỉ áp dụng thay đổi additive cho
  đến khi có quy trình migration cụ thể.
- Không thêm đăng ký công khai. Teacher khởi tạo qua biến môi trường và sau này
  sẽ quản lý tài khoản học sinh.
- Không cache response API đã xác thực ở service worker. PWA/offline chỉ được
  thêm khi feature có protocol đồng bộ, idempotency và reconciliation riêng.

## Học Văn MVP

- `backend/modules/learning/routes.js` sở hữu catalog, bài học, học liệu, lớp,
  danh mục, import học sinh và duyệt đăng ký.
- Chỉ endpoint download kiểm tra quyền mới được phục vụ tệp học liệu; không mở
  static route cho `backend/assets/learning`.
- Lesson có trạng thái `draft`, `published`, `archived`; visibility là `public`,
  `authenticated`, `grade_or_class` hoặc `teacher_only`.
- Scope khối/lớp bắt đầu bằng khối. Nếu không chọn lớp, mọi enrollment trong
  khối được xem; nếu có lớp, học sinh phải thuộc một lớp đã chọn.
- Nội dung WYSIWYG được sanitize tại backend trước khi lưu hoặc render.

## Lệnh thường dùng

```powershell
docker compose up --build
docker compose --profile production up --build

Set-Location frontend; npm run lint; npm run build
Set-Location ../backend; npm start
```

Sao chép `.env.example` thành `.env` trước khi chạy ngoài Docker và thay toàn bộ
secret/credential mẫu.
