# CET 322 — Project Proposal (D1)

**University:** Elsewedy University of Technology — Polytechnic of Egypt  
**Faculty:** Faculty of Engineering Technology  
**Course:** CET 322 — Introduction to Cloud Computing (Academic Year 2026/2027)  
**Project Name:** Course Notice Board  
**Track:** Track B — Education  
**GitHub Repository:** https://github.com/laila2005/Notice-Board.git

---

## 1. Team Members and Role Assignment

| # | Student Name | Student ID | Official Role | Primary Responsibilities |
| :---: | :--- | :---: | :--- | :--- |
| 1 | **Mahmoud Ehab** | `240102397` | Team Lead | Project plan, meetings, repository management, TA contact, and **Stage 4 (Hybrid)** coordination |
| 2 | **Laila Mohamed** | `250103991` | Application Developer | Node.js + Express web application and PostgreSQL schema shared across all four stages |
| 3 | **Judy Adham** | `240100541` | Container Engineer | **Stage 2 (Containers):** `Dockerfile`, app image, Docker network, persistent volume, and backup video |
| 4 | **Khaled Ahmed** | `240101436` | VM Engineer | **Stage 1 (Virtual Machine):** Ubuntu VM with Nginx reverse proxy, and Stage 4 database VM |
| 5 | **Mostafa Ehab** | `240103300` | Kubernetes Engineer | **Stage 3 (Kubernetes):** `minikube` Deployment (2 replicas), Service, scaling/self-healing, and Stage 4 YAML |

---

## 2. Problem Statement, Users, and Scope

- **Problem:** Course announcements are frequently scattered across WhatsApp groups and social media, causing students to miss important updates such as lecture changes, assignment deadlines, and exam dates.
- **Solution & Scope:** **Course Notice Board** is a minimal web service that centralizes all course announcements in one page, ordered newest first, with a form to post new updates (`title`, `course`, and `message`). To suit the five-week schedule, the application is intentionally minimal and uses synthetic sample data only, allowing the team to focus on deployment, persistence, scaling, self-healing, and four-way measurements.
- **Target Users:** Instructors and Teaching Assistants (post announcements) and Students (view all announcements in one place, newest first).

---

## 3. System Components

1. **Web Application (Node.js + Express):** Listens on port `3000`, serves the announcement feed (`GET /`), and saves new notices (`POST /announcements`). Reads database settings via environment variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) so all four deployment models run identical code with zero modifications.
2. **Data Store (PostgreSQL):** Stores announcements persistently in an `announcements` table (`id`, `title`, `course`, `message`, `created_at`) automatically initialized on startup. Demonstrates data persistence across container restarts and Kubernetes Pod deletions.

---

## 4. System Architecture Sketch and Four-Way Deployment Plan

```text
[ Users (Browser): Instructors/TAs & Students ]
                     |  HTTP (Nginx / K8s Service)
                     v
[ Web Application: Node.js + Express (Port 3000) ]
                     |  SQL / TCP 5432 (via DB_HOST env)
                     v
[ Data Store: PostgreSQL (announcements table) ]
```

- **Stage 1 — Virtual Machine (Week 10):** Ubuntu Server VM on VirtualBox running Node.js and PostgreSQL behind an Nginx reverse proxy, accessible from the host browser.
- **Stage 2 — Containers (Week 10):** Application and PostgreSQL deployed as two Docker containers on a shared Docker network with a named volume for persistent storage.
- **Stage 3 — Kubernetes (Week 11):** Local `minikube` cluster running a `Deployment` with 2 replicas behind a `Service`, demonstrating self-healing (Pod deletion) and scaling (2 to 4 replicas).
- **Stage 4 — Hybrid (Week 12):** PostgreSQL runs on the Stage 1 VM while the containerized app runs on the Stage 3 Kubernetes cluster via the VM IP address; announcements persist after Pod deletion.
