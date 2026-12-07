# Table 7: Comparing the four deployment models

Measured on 7 December 2026 on the demo laptop: MacBook Air, Apple Silicon (10 cores, 16 GB RAM), macOS.

- **VM:** Lima 2.3 with Apple's Virtualization framework, Ubuntu 26.04 Server (arm64), 2 vCPU, 2 GB RAM, 10 GB disk
- **Docker:** Docker Desktop 29.9 (Engine), images `course-notice-board:1.0` and `postgres:16-alpine`
- **Kubernetes:** minikube with the Docker driver, 2 CPU, 3 GB RAM, metrics-server enabled
- **Hybrid:** the Kubernetes app Pods using PostgreSQL on the VM

| Measure | VM | Containers (Docker) | Kubernetes | Hybrid |
|---|---|---|---|---|
| **Start time** | Whole VM: 11.3 s from stop to the app answering. App alone: 0.25 s (`systemctl restart`) | 0.36 s (`docker restart web` until `/health` answers) | 1.9 s rolling restart of 2 replicas, with no downtime | Same as Kubernetes for the app. The database never restarts |
| **Disk** | 4.4 GB VM image on the host (4.0 GB used inside: OS, Node.js, PostgreSQL, Nginx). App folder: 5.4 MB | App image 200 MB, PostgreSQL image 412 MB (sizes as Docker Desktop shows them) | App image 49.9 MB and PostgreSQL 114 MB inside the cluster, plus the node itself | Cluster app image 49.9 MB + the VM's 4.4 GB |
| **Memory while idle** | 494 MB used by the whole VM (OS + PostgreSQL + Nginx + app). The app service: about 41 MB (systemd cgroup) | App 15 to 19 MiB, PostgreSQL about 19 MiB | 13 to 15 MiB per app Pod, PostgreSQL about 19 MiB. The minikube node itself uses about 2 GiB | App Pods as in Kubernetes + the VM's 494 MB |
| **When the app crashes** | systemd restarts it (`Restart=on-failure`). We killed it with SIGKILL: `NRestarts=1`, back in under 1 s. Without systemd it would stay down | Restarted by the restart policy (`--restart unless-stopped`). We killed PID 1: `RestartCount=1`, healthy in under 3 s | A deleted Pod is replaced automatically: 2 of 2 ready again in 1.0 to 1.5 s, and the other replica keeps serving meanwhile | Same as Kubernetes, and no data is lost because it lives on the VM |
| **Running 4 copies** | 4 VMs to create and configure, or 4 services by hand on different ports with an Nginx upstream | 4 `docker run` commands: 3 extra containers started in 0.33 s, but no load balancer between them | One command, `kubectl scale deployment board --replicas=4`: 4 of 4 ready in 1.2 s, load-balanced by the Service | One command, the same as Kubernetes |
| **Data after a restart** | Kept: PostgreSQL on the VM disk | Kept: we removed the `db` container completely and the `pgdata` volume brought the data back | Kept: we deleted the database Pod and the PVC brought the data back | Kept: we deleted every app Pod. The data is on the VM |

## What the numbers say

- **Containers start about 30 times faster than the VM** (0.36 s against 11.3 s), because they share the host's kernel instead of booting an operating system.
- **Containers are lighter.** The app used about 15 MiB in a container and in a Pod, against about 41 MB as a service on the VM, and the VM needs about 490 MB before the app does anything.
- **Kubernetes costs memory up front** (about 2 GiB for the minikube node) **and pays it back in operations.** Recovery and scaling are automatic and take one command or none.
- **The hybrid model keeps the strengths of both.** The stateless app gets Kubernetes' scaling and self-healing, and the stateful database stays on a stable VM.

## How we measured

All commands are in the stage READMEs. Times are wall-clock from the command until `GET /health` returned `OK`, measured with a polling loop. Memory comes from `free -m` and `ps` in the VM, `docker stats` and `kubectl top pods`.

## Notes and limits

- One run per measurement, on one laptop. Numbers will differ on other machines, but the order between the models will not.
- The VM runs on Lima instead of VirtualBox because the demo laptop is an Apple Silicon Mac. The steps inside the VM are the same (`vm/INSTALL.md`).
- Image sizes: Docker Desktop reports the unpacked size of multi-platform images, and the cluster reports the compressed size. That is why the same image shows 200 MB and 49.9 MB.
