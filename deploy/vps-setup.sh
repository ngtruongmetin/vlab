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

teacher_username="$(prompt_default 'Tên đăng nhập giáo viên đầu tiên' 'teacher')"
[[ "$teacher_username" =~ ^[a-zA-Z0-9._-]{3,64}$ ]] || fail "Tên đăng nhập cần 3-64 ký tự: chữ, số, dấu chấm, gạch dưới hoặc gạch ngang."

teacher_name="$(prompt_default 'Tên hiển thị giáo viên' 'Giáo viên VLab')"
[[ -n "$teacher_name" && "$teacher_name" != *$'\n'* && "$teacher_name" != *$'\r'* ]] || fail "Tên hiển thị không hợp lệ."

postgres_password="$(openssl rand -hex 32)"
session_secret="$(openssl rand -hex 48)"
teacher_password="$(openssl rand -hex 16)"
secure_cookie=false
domain_address=':80'
https_port=443
if [[ -n "$local_domain" ]]; then
  secure_cookie=true
  domain_address="$local_domain"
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
VLAB_HTTP_PORT=80
VLAB_HTTPS_PORT=$https_port
COMPOSE_FILE=docker-compose.vps.yml
COMPOSE_PROJECT_NAME=vlab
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
  if curl -fsS "http://127.0.0.1:80/api/health" >/dev/null 2>&1; then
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
printf 'Giáo viên: %s\nMật khẩu ban đầu: %s\n' "$teacher_username" "$teacher_password"
printf 'Hãy lưu mật khẩu này; script không hiển thị lại ở lần chạy sau.\n'
if [[ -z "$local_domain" ]]; then
  printf 'HTTP không mã hóa. Không dùng đăng nhập thật qua mạng công cộng nếu chưa cấu hình domain/HTTPS.\n'
else
  printf 'Đảm bảo DNS A/AAAA của %s trỏ về VPS và cổng TCP 80/443 được mở ở firewall VPS/cloud.\n' "$local_domain"
fi
printf '\nCác lần cập nhật sau, trong thư mục dự án:\n  git pull\n  docker compose up -d --build\n'
