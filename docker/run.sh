#!/usr/bin/env bash
# Stage 2: run the app and PostgreSQL as two containers on one network, with a volume for the data.
set -euo pipefail
cd "$(dirname "$0")/.."

docker build -f docker/Dockerfile -t course-notice-board:1.0 app

docker network create board-net 2>/dev/null || true
docker volume create pgdata >/dev/null

docker rm -f db web 2>/dev/null || true

docker run -d --name db --network board-net --restart unless-stopped \
  -e POSTGRES_USER=board -e POSTGRES_PASSWORD=board -e POSTGRES_DB=noticeboard \
  -v pgdata:/var/lib/postgresql/data postgres:16-alpine

docker run -d --name web --network board-net --restart unless-stopped -p 8080:3000 \
  -e DB_HOST=db -e DB_USER=board -e DB_PASSWORD=board -e DB_NAME=noticeboard \
  course-notice-board:1.0

echo "Open http://localhost:8080"
