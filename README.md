# Course Notice Board

**CET 322 – Introduction to Cloud Computing | Course Project**  
Track B: Education — *One Service, Four Ways*

A simple notice board for university courses. Instructors and TAs post announcements (title, course, message); students read all announcements in one place, newest first.

## Components

| Component | Technology |
|---|---|
| Web application | Node.js + Express |
| Data store | PostgreSQL |

All configuration is read from environment variables (see `.env.example`), so the same code runs unchanged in every deployment model.

## Deployment models

| Stage | Model | Folder | Status |
|---|---|---|---|
| 1 | Virtual machine (Ubuntu on VirtualBox + Nginx) | [`vm/`](vm/) | ⬜ |
| 2 | Containers (Docker, network + volume) | [`docker/`](docker/) | ⬜ |
| 3 | Kubernetes (minikube, Deployment + Service) | [`k8s/`](k8s/) | ⬜ |
| 4 | Hybrid (DB on VM, app on Kubernetes) | [`hybrid/`](hybrid/) | ⬜ |

## Repository layout

```
app/       Application source code
vm/        Stage 1 – VM installation steps (INSTALL.md)
docker/    Stage 2 – Dockerfile and run instructions
k8s/       Stage 3 – Kubernetes YAML files
hybrid/    Stage 4 – Hybrid design, diagram and config
docs/      Report, diagrams and measurements
```

## Team

| Member | Role |
|---|---|
| Ahmed Elalfy | Team Lead |
|  | Application Developer |
|  | VM Engineer |
|  | Container Engineer |
|  | Kubernetes Engineer |

## Rules

- Commit under your own name — the repository history is part of the individual mark.
- Never commit real passwords or keys. Use `.env` (ignored) and Kubernetes Secrets.
- No extra application features until all four stages are complete.
