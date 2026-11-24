#!/usr/bin/env bash
set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly REPO_ROOT="$(git -C "$SCRIPT_DIR/.." rev-parse --show-toplevel 2>/dev/null || true)"

fail() {
  printf 'Lỗi: %s\n' "$*" >&2
  exit 1
}

prompt_default() {
  local prompt="$1" default="$2" answer
  read -r -p "$prompt [$default]: " answer
  printf '%s' "${answer:-$default}"
}

[[ -n "$REPO_ROOT" ]] || fail "Không tìm thấy Git repository chứa script. Hãy clone VLab trước rồi chạy script trong thư mục deploy."
[[ "$(. /etc/os-release && printf '%s' "${ID:-}")" == "ubuntu" ]] || fail "Script này chỉ hỗ trợ Ubuntu."
[[ -f "$REPO_ROOT/docker-compose.vps.yml" ]] || fail "Không tìm thấy docker-compose.vps.yml ở thư mục dự án."
[[ ! -e "$REPO_ROOT/.env" ]] || fail "Đã có .env; script không ghi đè cấu hình hiện hữu. Hãy kiểm tra/backup file rồi chạy lại nếu đây là lần cài đầu."

if [[ "$EUID" -ne 0 ]] && ! command -v sudo >/dev/null 2>&1; then
  fail "Cần chạy bằng root hoặc tài khoản có sudo."
fi

if [[ "$EUID" -eq 0 ]]; then
  SUDO=()
else
  SUDO=(sudo)
fi

install_docker() {
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    "${SUDO[@]}" systemctl enable --now docker
    return
  fi

  printf 'Đang cài Docker Engine và Docker Compose plugin...\n'
  "${SUDO[@]}" apt-get update
  "${SUDO[@]}" apt-get install -y ca-certificates curl openssl
  "${SUDO[@]}" install -m 0755 -d /etc/apt/keyrings
  "${SUDO[@]}" curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  "${SUDO[@]}" chmod a+r /etc/apt/keyrings/docker.asc

  local codename arch
  codename="$(. /etc/os-release && printf '%s' "$VERSION_CODENAME")"
  arch="$(dpkg --print-architecture)"
  printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu %s stable\n' "$arch" "$codename" \
    | "${SUDO[@]}" tee /etc/apt/sources.list.d/docker.list >/dev/null

  "${SUDO[@]}" apt-get update
  "${SUDO[@]}" apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  "${SUDO[@]}" systemctl enable --now docker

}

install_docker

if [[ "$EUID" -ne 0 ]] && ! id -nG "$USER" | tr ' ' '\n' | grep -qx docker; then
  "${SUDO[@]}" usermod -aG docker "$USER"
  printf 'Đã thêm %s vào nhóm docker; đăng xuất/đăng nhập lại để dùng docker không cần sudo.\n' "$USER"
fi

local_domain=""
read -r -p "Domain trỏ về VPS (để trống nếu dùng IP/HTTP): " local_domain
if [[ -n "$local_domain" && ! "$local_domain" =~ ^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$ ]]; then
  fail "Domain không hợp lệ. Nhập hostname như vlab.example.com, không nhập scheme hoặc đường dẫn."
fi

host_nginx=false
if systemctl is-active --quiet nginx; then
  host_nginx=true
  [[ -n "$local_domain" ]] || fail "Nginx host đang chạy; cần nhập domain để cấu hình reverse proxy và HTTPS."
  [[ ! -e /etc/nginx/sites-available/vlab ]] || fail "Đã có /etc/nginx/sites-available/vlab; script không ghi đè cấu hình này."
fi

teacher_name="$(prompt_default 'Tên hiển thị giáo viên' 'Giáo viên VLab')"
[[ -n "$teacher_name" && "$teacher_name" != *$'\n'* && "$teacher_name" != *$'\r'* ]] || fail "Tên hiển thị không hợp lệ."

postgres_password="$(openssl rand -hex 32)"
session_secret="$(openssl rand -hex 48)"
teacher_username=admin
teacher_password=admin123
secure_cookie=false
domain_address=':80'
http_port=80
https_port=443
compose_profiles=caddy
if [[ "$host_nginx" == true ]]; then
  secure_cookie=true
  http_port=127.0.0.1:8081
  https_port=127.0.0.1:8443
  compose_profiles=""
elif [[ -n "$local_domain" ]]; then
  secure_cookie=true
  domain_address="$local_domain"
fi

if [[ "$host_nginx" == true ]]; then
  "${SUDO[@]}" tee /etc/nginx/sites-available/vlab >/dev/null <<EOF
server {
  listen 80;
  listen [::]:80;
  server_name $local_domain;
  client_max_body_size 512m;
  location / {
    proxy_pass http://127.0.0.1:8081;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }
}
EOF
  "${SUDO[@]}" ln -s /etc/nginx/sites-available/vlab /etc/nginx/sites-enabled/vlab
  "${SUDO[@]}" nginx -t
  "${SUDO[@]}" systemctl reload nginx
  if ! command -v certbot >/dev/null 2>&1; then
    "${SUDO[@]}" apt-get update
    "${SUDO[@]}" apt-get install -y certbot python3-certbot-nginx
  fi
fi

umask 077
cat > "$REPO_ROOT/.env" <<EOF
POSTGRES_DB=vlab
POSTGRES_USER=vlab
POSTGRES_PASSWORD=$postgres_password
SESSION_SECRET=$session_secret
SESSION_COOKIE_SECURE=$secure_cookie
SEED_TEACHER_USERNAME=$teacher_username
SEED_TEACHER_PASSWORD=$teacher_password
SEED_TEACHER_NAME=$teacher_name
VLAB_DOMAIN=$domain_address
VLAB_HTTP_PORT=$http_port
VLAB_HTTPS_PORT=$https_port
COMPOSE_FILE=docker-compose.vps.yml
COMPOSE_PROJECT_NAME=vlab
COMPOSE_PROFILES=$compose_profiles
EOF
chmod 600 "$REPO_ROOT/.env"

if command -v ufw >/dev/null 2>&1 && "${SUDO[@]}" ufw status 2>/dev/null | grep -q 'Status: active'; then
  "${SUDO[@]}" ufw allow 80/tcp >/dev/null
  if [[ -n "$local_domain" ]]; then
    "${SUDO[@]}" ufw allow 443/tcp >/dev/null
  fi
fi

cd "$REPO_ROOT"
compose() {
  "${SUDO[@]}" docker compose "$@"
}

printf 'Đang kiểm tra cấu hình Compose...\n'
compose config --quiet
printf 'Đang build và khởi chạy VLab...\n'
compose up -d --build

if [[ "$host_nginx" == true ]]; then
  "${SUDO[@]}" certbot --nginx --redirect -d "$local_domain"
fi

app_url="http://<IP-VPS>"
if [[ -n "$local_domain" ]]; then
  app_url="https://$local_domain"
else
  public_ip="$(curl -4fsS --max-time 5 https://api.ipify.org 2>/dev/null || true)"
  if [[ -n "$public_ip" ]]; then
    app_url="http://$public_ip"
  fi
fi

ready=false
for _ in $(seq 1 60); do
  if [[ "$host_nginx" == true ]]; then
    health_url="https://$local_domain/api/health"
    health_args=(-k -H "Host: $local_domain")
  else
    health_url="http://127.0.0.1:80/api/health"
    health_args=()
  fi
  if curl -fsS "${health_args[@]}" "$health_url" >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 5
done

if [[ "$ready" != true ]]; then
  compose ps
  fail "VLab chưa phản hồi health check. Xem log bằng: docker compose logs -f"
fi

printf '\nVLab đã khởi chạy: %s\n' "$app_url"
printf 'Tài khoản seed: %s / %s\n' "$teacher_username" "$teacher_password"
printf 'Hãy đổi mật khẩu ngay sau lần đăng nhập đầu tiên.\n'
if [[ -z "$local_domain" ]]; then
  printf 'HTTP không mã hóa. Không dùng đăng nhập thật qua mạng công cộng nếu chưa cấu hình domain/HTTPS.\n'
elif [[ "$host_nginx" == true ]]; then
  printf 'Nginx host đang proxy HTTPS tới web container tại 127.0.0.1:8081.\n'
else
  printf 'Đảm bảo DNS A/AAAA của %s trỏ về VPS và cổng TCP 80/443 được mở ở firewall VPS/cloud.\n' "$local_domain"
fi
printf '\nCác lần cập nhật sau, trong thư mục dự án:\n  git pull\n  docker compose up -d --build\n'
