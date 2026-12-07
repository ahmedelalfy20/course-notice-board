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

## Second run: Windows laptop with VMware Workstation

Measured on 7 December 2026 by Laila Mohamed on a Windows 11 Pro laptop (20 logical processors, 16 GB RAM), to check that the four models behave the same on the second platform.

- **VM:** VMware Workstation, Ubuntu Desktop (amd64) with NAT networking, 2 vCPU, 6 GB RAM, 20 GB disk. PostgreSQL 18, Nginx 1.28, Node.js 22
- **Docker:** Docker Desktop 29.10 on WSL 2, the same images `course-notice-board:1.0` and `postgres:16-alpine`
- **Kubernetes:** minikube 1.39 (Kubernetes 1.37) with the Docker driver, 2 CPU, 3 GB RAM, metrics-server enabled
- **Hybrid:** the Kubernetes app Pods using PostgreSQL on the VMware VM (`DB_HOST` set to the VM's IP, 192.168.42.129)

| Measure | VM | Containers (Docker) | Kubernetes | Hybrid |
|---|---|---|---|---|
| **Start time** | Whole VM: 188 s from `vmrun start` to the app answering. App alone: 1.26 s (`systemctl restart`) | 2.39 s (`docker restart web` until `/health` answers) | 8.66 s rolling restart of 2 replicas | 8.78 s rolling restart. The database never restarts |
| **Disk** | 21 GB of VM files on the host (14 GB used inside). App folder: 5.4 MB | App image 200 MB, PostgreSQL image 420 MB | App image 49.2 MB and PostgreSQL 116 MB inside the cluster, plus the node itself | Cluster app image 49.2 MB + the VM's 21 GB |
| **Memory while idle** | 2,483 MB used by the whole VM (desktop OS + PostgreSQL + Nginx + app). The app service: about 25 MB | App 15 MiB, PostgreSQL 38 MiB | 13 to 15 MiB per app Pod, PostgreSQL about 40 MiB. The minikube node uses about 1.1 GiB | 13 to 14 MiB per app Pod + the VM |
| **When the app crashes** | SIGKILL with `systemctl kill`: systemd restarted it, `NRestarts=1`, active again within 2 s | SIGKILL to the app process: `RestartCount=1`, healthy again in 2.79 s | A deleted Pod is replaced: 2 of 2 ready again in 6.67 s | 2 of 2 ready again in 6.74 s, no data lost |
| **Running 4 copies** | By hand, as on the Mac | 3 extra `docker run` commands: all healthy in 4.86 s, no load balancer | `kubectl scale deployment board --replicas=4`: 4 of 4 ready in 7.43 s | 4 of 4 ready in 7.30 s |
| **Data after a restart** | Kept | Kept: we removed the `db` container and recreated it on the `pgdata` volume | Kept: we deleted the database Pod and the PVC brought the data back | Kept: we deleted every app Pod |

Kubernetes and hybrid times are the median of three runs; the others are one run.

### What is different on Windows

- **The order between the models is the same.** The container restarts in about 2 s, the whole VM takes minutes, and Kubernetes recovers and scales on its own.
- **Kubernetes is slower here (7 to 9 s against 1 to 2 s on the Mac)** mainly because of the readiness probe: it runs every 5 s (`periodSeconds: 5` in `k8s/app.yaml`), so a new Pod can wait up to 5 s for its first check although the app itself starts in under 1 s.
- **The VM is bigger and slower to boot** because this laptop's VM runs Ubuntu Desktop with 6 GB RAM, not a 2 GB server install. Most of the 188 s is the desktop and the boot waiting for the network. The app itself starts in about 1 s.
- **Docker restart takes about 2 s instead of 0.36 s.** On Windows, Docker runs inside a WSL 2 virtual machine, and requests to `localhost:8080` go through Docker Desktop's port forwarding.

## Notes and limits

- One run per measurement on the Mac; on Windows, three runs for Kubernetes and hybrid. Numbers differ between the two laptops, but the order between the models does not.
- The VM runs on Lima instead of VirtualBox because the demo laptop is an Apple Silicon Mac. The steps inside the VM are the same (`vm/INSTALL.md`).
- Image sizes: Docker Desktop reports the unpacked size of multi-platform images, and the cluster reports the compressed size. That is why the same image shows 200 MB and 49.9 MB.
