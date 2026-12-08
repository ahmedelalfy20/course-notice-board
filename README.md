# Course Notice Board

**CET 322 – Introduction to Cloud Computing | Course Project "One Service, Four Ways"**
Track B: Education · Elsewedy University of Technology

A notice board for university courses. Instructors and TAs post announcements (course, title, message), and students read them all in one place, newest first. One web app and one PostgreSQL database, deployed four ways: on a VM, in containers, on Kubernetes, and as a hybrid of the two.

## Stack

| Layer | Technology |
|---|---|
| Backend | Node.js 20 + Express (`app/server.js`): `GET /`, `POST /announcements`, `GET /health` |
| Frontend | Plain HTML and CSS rendered on the server by Express. No frontend framework and no browser JavaScript; all user input is HTML-escaped |
| Database | PostgreSQL, one table `announcements(id, course, title, message, created_at)`, created on startup |
| Configuration | Environment variables only (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT`), so the same code runs in all four stages |

The page footer shows which host served the request and which database it used. On Kubernetes the host is the Pod name, which makes load balancing and self-healing visible.

## The four stages

| Stage | Model | What runs | Guide |
|---|---|---|---|
| 1 | Virtual machine | Ubuntu Server VM: app as a systemd service, Nginx reverse proxy on port 80, PostgreSQL | [`vm/INSTALL.md`](vm/INSTALL.md) |
| 2 | Containers | `web` and `db` containers on the `board-net` network, data in the `pgdata` volume | [`docker/README.md`](docker/README.md) |
| 3 | Kubernetes | Deployment `board` with **2 replicas**, Service (NodePort 30090), Secret, PostgreSQL Pod with a PVC | [`k8s/README.md`](k8s/README.md) |
| 4 | Hybrid | Deployment `board-hybrid` with **2 replicas** on Kubernetes (NodePort 30091), database on the Stage 1 VM | [`hybrid/README.md`](hybrid/README.md) |

All four stages are deployed, tested with `app/test.js` and measured on two laptops: a Mac (Apple Silicon, VM on Lima) and a Windows laptop (VM on VMware Workstation).

## At a glance

| | Count | Details |
|---|---|---|
| Images | **2** | `course-notice-board:1.0` (built from `docker/Dockerfile`, used in Stages 2, 3 and 4) and `postgres:16-alpine` (official) |
| Pods | **5** | 2 `board` + 1 `db` (Stage 3), 2 `board-hybrid` (Stage 4) |
| Containers | **7** | 5 in the Pods (one each) + `web` and `db` in Docker |
| App replicas | **2** per Deployment | The database runs 1 replica on purpose: one PostgreSQL instance owns its data |

## Quick start

```bash
git clone https://github.com/ahmedelalfy20/course-notice-board.git
cd course-notice-board

# Stage 2: the fastest way to see it
./docker/run.sh                          # then open http://localhost:8080

# Stage 3
minikube start
minikube image load course-notice-board:1.0
kubectl apply -f k8s/
kubectl port-forward svc/board 9090:80   # then open http://localhost:9090
```

Run the app on its own:

```bash
cd app && npm ci && DB_HOST=localhost npm start
```

Smoke test against any stage:

```bash
node app/test.js http://localhost:8080
```

On Windows, follow [`docs/WINDOWS_SETUP.md`](docs/WINDOWS_SETUP.md).

## Repository layout

```
app/      Node.js app, package.json, package-lock.json, smoke test
vm/       Stage 1: INSTALL.md, setup.sh, systemd unit, Nginx config, hybrid-db.sh
docker/   Stage 2: Dockerfile, run.sh
k8s/      Stage 3: secret.yaml, postgres.yaml, app.yaml
hybrid/   Stage 4: app-hybrid.yaml, design and diagram
docs/     Proposal, report, measurements, demo runbook, Q&A, Windows guide, screenshots
```

## Documents

| Document | What it is |
|---|---|
| [D1 project proposal](docs/D1_Project_Proposal.docx) | One-page proposal (Word) |
| [Technical report](docs/report/Course-Notice-Board-Report.pdf) | 8-page report (PDF) |
| [Measurements (Table 7)](docs/MEASUREMENTS.md) | Four-way comparison, measured on the Mac and on Windows |
| [Demo runbook](docs/DEMO.md) | The 15-minute demo, step by step |
| [Discussion questions](docs/VIVA.md) | Questions every member should be able to answer |
| [Windows setup](docs/WINDOWS_SETUP.md) | Installing and running all four stages on Windows with VMware |

## Team

| Member | ID | Role | Owns |
|---|---|---|---|
| Ahmed Elalfy ([@ahmedelalfy20](https://github.com/ahmedelalfy20)) | 240101434 | Team Lead | Plan, repository, integration, report |
| Laila Mohamed ([@laila2005](https://github.com/laila2005)) | 250103991 | Application Developer | App and database schema (`app/`) |
| Khaled Ahmed ([@KhaledAhmed11111](https://github.com/KhaledAhmed11111)) | 240101436 | VM Engineer | Stage 1 and the Stage 4 database VM |
| Judy Adham ([@Judy-adham](https://github.com/Judy-adham)) | 240100541 | Container Engineer | Stage 2 and the backup video |
| Mostafa Ehab ([@Moustafa-H1](https://github.com/Moustafa-H1)) | 240103300 | Kubernetes Engineer | Stage 3 and the Stage 4 YAML |
| Mahmoud Ehab ([@MahmoudEhabSaber](https://github.com/MahmoudEhabSaber)) | 240102397 | Integration and Measurement Lead | Stage 4 and the comparison table |

## Notes

- Demo credentials (`board` / `board`) are for the lab only. For a real deployment, create the Kubernetes Secret from the command line and do not commit it.
- Stage 1 runs on Lima on the Apple Silicon Mac and on VMware Workstation on Windows; the steps inside the VM are the same. See `vm/INSTALL.md`.
