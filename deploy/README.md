# Triển khai VLab trên Ubuntu

Script bootstrap chạy trên Ubuntu 22.04/24.04, bên trong một bản clone của repository. Nó cài Docker Engine/Compose nếu chưa có, tạo secret và tài khoản giáo viên ban đầu, rồi build stack production.

```bash
git clone <URL_REPOSITORY> vlab
cd vlab
bash deploy/vps-setup.sh
```

Nhập domain đã trỏ DNS về VPS để Caddy tự cấp và gia hạn HTTPS. Để trống domain nếu chỉ dùng IP; khi đó website chạy HTTP trên cổng 80 và không nên dùng đăng nhập qua mạng công cộng. Nếu UFW đang bật, script cho phép cổng 80 và 443 khi có domain. Hãy mở các cổng tương ứng trong firewall/security group của nhà cung cấp VPS.

Script không ghi đè `.env` đã tồn tại. Mật khẩu giáo viên ban đầu được in ra đúng một lần; lưu lại và đổi sau lần đăng nhập đầu tiên. Dữ liệu PostgreSQL, chứng chỉ Caddy và cấu hình Caddy được lưu trong Docker volumes bền vững.

Sau khi script hoàn tất, mỗi lần cập nhật chạy từ thư mục repository:

```bash
git pull
docker compose up -d --build
```

`.env` chọn `docker-compose.vps.yml` làm cấu hình mặc định nên các lệnh Compose sau đó dùng stack production, không bật Vite development server hay publish trực tiếp cổng backend/PostgreSQL. Xem trạng thái và log bằng:

```bash
docker compose ps
docker compose logs -f
```
