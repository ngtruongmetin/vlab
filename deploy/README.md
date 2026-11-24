# Triển khai VLab trên Ubuntu

Script bootstrap chạy trên Ubuntu 22.04/24.04, bên trong một bản clone của repository. Nó cài Docker Engine/Compose nếu chưa có, tạo secret, seed tài khoản `admin/admin123` (role giáo viên), rồi build stack production. Nếu phát hiện Nginx host đang chạy, script thêm virtual host cho domain bạn nhập và dùng Nginx/Certbot hiện có; nếu không, nó dùng Caddy.

```bash
git clone <URL_REPOSITORY> vlab
cd vlab
bash deploy/vps-setup.sh
```

Nhập domain đã trỏ DNS về VPS để cấu hình HTTPS. Để trống domain nếu chỉ dùng IP; khi đó website chạy HTTP trên cổng 80 và không nên dùng đăng nhập qua mạng công cộng. Nếu UFW đang bật, script cho phép cổng 80 và 443 khi có domain. Hãy mở các cổng tương ứng trong firewall/security group của nhà cung cấp VPS.

Script không ghi đè `.env` đã tồn tại. Hãy đổi mật khẩu `admin/admin123` sau lần đăng nhập đầu tiên. Seed chỉ được tạo khi database chưa có tài khoản nào; database đang chạy không bị đổi hoặc thêm tài khoản seed. Dữ liệu PostgreSQL, chứng chỉ Caddy và cấu hình Caddy được lưu trong Docker volumes bền vững.

Sau khi script hoàn tất, mỗi lần cập nhật chạy từ thư mục repository:

```bash
git pull
docker compose up -d --build
```

`.env` chọn `docker-compose.vps.yml` làm cấu hình mặc định nên các lệnh Compose sau đó dùng stack production, không bật Vite development server hay publish trực tiếp cổng backend/PostgreSQL. Web container chỉ bind vào `127.0.0.1:8081`; Caddy chạy trong profile riêng và chỉ được bật khi không có Nginx host. Xem trạng thái và log bằng:

```bash
docker compose ps
docker compose logs -f
```
