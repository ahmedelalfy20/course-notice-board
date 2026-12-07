#!/usr/bin/env bash
# Stage 1: install the whole service on a fresh Ubuntu Server 22.04/24.04 VM.
# Run inside the VM from the repo root:  sudo bash vm/setup.sh
set -euo pipefail
APP_DIR=/opt/course-notice-board
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "== 1/5 packages"
apt-get update -y
apt-get install -y nodejs npm postgresql nginx curl

echo "== 2/5 database"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='board'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE USER board WITH PASSWORD 'board';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='noticeboard'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE DATABASE noticeboard OWNER board;"

echo "== 3/5 app"
mkdir -p "$APP_DIR"
cp "$REPO_DIR/app/server.js" "$REPO_DIR/app/package.json" "$REPO_DIR/app/package-lock.json" "$APP_DIR/"
(cd "$APP_DIR" && npm ci --omit=dev)
cp "$REPO_DIR/vm/course-notice-board.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now course-notice-board
systemctl restart course-notice-board

echo "== 4/5 nginx"
cp "$REPO_DIR/vm/nginx.conf" /etc/nginx/sites-available/course-notice-board
ln -sf /etc/nginx/sites-available/course-notice-board /etc/nginx/sites-enabled/course-notice-board
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "== 5/5 check"
sleep 2
curl -fsS http://localhost/health && echo
echo "Done. Open http://<VM-IP>/ from your computer."
