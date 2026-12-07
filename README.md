# Course Notice Board

**CET 322 – Introduction to Cloud Computing | Course Project**
Track B: Education. *One Service, Four Ways*

A notice board for university courses. Instructors and TAs post announcements (course, title, message), and students read them all in one place, newest first. One web app and one PostgreSQL database, deployed four ways.

## Architecture

```mermaid
flowchart LR
    subgraph S1[Stage 1: VM]
      N[Nginx :80] --> A1[Node.js app] --> D1[(PostgreSQL)]
    end
    subgraph S2[Stage 2: Docker]
      A2[web container] --> D2[(db container + pgdata volume)]
    end
    subgraph S3[Stage 3: Kubernetes]
      SV3[Service] --> P3[2 app Pods] --> D3[(db Pod + PVC)]
    end
    subgraph S4[Stage 4: Hybrid]
      SV4[Service] --> P4[2 app Pods on Kubernetes] --> D4[(PostgreSQL on the VM)]
    end
```

| Component | Technology |
|---|---|
| Web app | Node.js 20 + Express: one page with the list and a form, `/health` for probes |
| Data store | PostgreSQL 16, table `announcements` |
| Configuration | Environment variables only (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT`), so the same code runs everywhere |

The page footer shows the hostname that served the request. On Kubernetes that is the Pod name, which makes load balancing and self-healing visible.

## The four stages

| Stage | Model | How to run it | Status |
|---|---|---|---|
| 1 | VM: Ubuntu Server, systemd, Nginx | [`vm/INSTALL.md`](vm/INSTALL.md) | ✅ running and measured |
| 2 | Containers: Dockerfile, network, volume | [`docker/README.md`](docker/README.md) | ✅ running and measured |
| 3 | Kubernetes: Deployment ×2, Service, Secret, PVC | [`k8s/README.md`](k8s/README.md) | ✅ running and measured |
| 4 | Hybrid: app on Kubernetes, database on the VM | [`hybrid/README.md`](hybrid/README.md) | ✅ running and measured |

Comparison of the four models: [`docs/MEASUREMENTS.md`](docs/MEASUREMENTS.md)

## Quick start

```bash
git clone https://github.com/ahmedelalfy20/course-notice-board.git && cd course-notice-board

# Stage 2, the fastest way to see it
./docker/run.sh                       # then open http://localhost:8080

# Stage 3
minikube start
minikube image load course-notice-board:1.0
kubectl apply -f k8s/
minikube service board --url
```

Run the app on its own: `cd app && npm install && DB_HOST=localhost npm start`
Smoke test against any stage: `node app/test.js http://localhost:8080`

## Repository layout

```
app/      Node.js app, package.json and a smoke test
vm/       Stage 1: INSTALL.md, setup.sh, systemd unit, Nginx config, hybrid-db.sh
docker/   Stage 2: Dockerfile, run.sh
k8s/      Stage 3: secret.yaml, postgres.yaml, app.yaml
hybrid/   Stage 4: app-hybrid.yaml, design and diagram
docs/     Measurements, demo runbook, discussion Q&A
```

## Documents

- [Technical report (PDF, 8 pages)](docs/report/Course-Notice-Board-Report.pdf)
- [Measurements (Table 7)](docs/MEASUREMENTS.md)
- [Demo runbook](docs/DEMO.md)
- [Discussion questions](docs/VIVA.md)

## Team

| Member | GitHub | Role | Owns |
|---|---|---|---|
| Ahmed Elalfy | @ahmedelalfy20 | Team Lead | Plan, repository, integration |
| Laila Mohamed | @laila2005 | Application Developer | App and database schema (`app/`) |
| Khaled Ahmed | @KhaledAhmed11111 | VM Engineer | Stage 1 |
| Judy Adham | @Judy-adham | Container Engineer | Stage 2 |
| Mostafa Ehab | @Moustafa-H1 | Kubernetes Engineer | Stage 3 |
| Mahmoud Ehab | @MahmoudEhabSaber | Integration and Measurement Lead | Stage 4 |

## Notes

- Demo credentials (`board` / `board`) are for the lab only. For a real deployment, create the Kubernetes Secret from the command line and do not commit it.
- The demo laptop is an Apple Silicon Mac, so Stage 1 runs on Lima instead of VirtualBox. `vm/INSTALL.md` covers both.
