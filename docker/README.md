# Stage 2: Containers

Two containers on a user-defined network, and a named volume so the data outlives the database container.

| Piece | What it is |
|---|---|
| `Dockerfile` | App image on `node:20-alpine`, runs as the non-root `node` user, with a health check on `/health` |
| `board-net` | Bridge network. The app finds PostgreSQL by the container name `db` |
| `pgdata` | Named volume mounted at `/var/lib/postgresql/data` |
| `db` | `postgres:16-alpine` |
| `web` | `course-notice-board:1.0`, published on `localhost:8080` |

## Run

```bash
./docker/run.sh
```

Or step by step:

```bash
docker build -f docker/Dockerfile -t course-notice-board:1.0 app
docker network create board-net
docker volume create pgdata
docker run -d --name db  --network board-net --restart unless-stopped \
  -e POSTGRES_USER=board -e POSTGRES_PASSWORD=board -e POSTGRES_DB=noticeboard \
  -v pgdata:/var/lib/postgresql/data postgres:16-alpine
docker run -d --name web --network board-net --restart unless-stopped -p 8080:3000 \
  -e DB_HOST=db -e DB_USER=board -e DB_PASSWORD=board -e DB_NAME=noticeboard \
  course-notice-board:1.0
```

## Persistence test

```bash
# 1. post an announcement at http://localhost:8080
docker restart db          # restart the database container
docker rm -f db            # or remove it completely, then run the db command again
# 2. reload the page: the announcement is still there, because it lives in the pgdata volume
```

## Useful commands

```bash
docker ps
docker logs web
docker stats --no-stream
docker images course-notice-board
docker volume inspect pgdata
```

## Clean up

```bash
docker rm -f web db && docker network rm board-net
docker volume rm pgdata     # deletes the data
```
