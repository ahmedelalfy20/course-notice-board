# Demo runbook (15 minutes)

Run everything from the repo root on the demo laptop. Open two terminals side by side.

## Before the session (10 minutes earlier)

```bash
open -a Docker                                   # wait until Docker Desktop is running
minikube start                                   # starts the existing cluster
limactl start board-vm                           # starts the VM (PostgreSQL + app + Nginx)
./docker/run.sh                                  # Stage 2 containers
kubectl get pods                                 # board x2, db, board-hybrid x2 all Running
```

Open these tabs in the browser:

| Tab | URL | Stage |
|---|---|---|
| VM | http://localhost/ | 1 |
| Docker | http://localhost:8080/ | 2 |
| Kubernetes | from `minikube service board --url` (leave that terminal open) | 3 |
| Hybrid | from `minikube service board-hybrid --url` (leave that terminal open) | 4 |

## 1. Problem and users (1 min, Lead)

Announcements are scattered across WhatsApp groups and get lost. Instructors post once, students read everything in one place.

## 2. Architecture (2 min, Integration)

Show `README.md` and the diagram in `hybrid/README.md`. The same code in all four stages, and the same image in Stages 2, 3 and 4. Only environment variables change between stages.

## 3. Hybrid live + scaling (4 min, K8s Engineer)

```bash
kubectl get pods -o wide -l app=board-hybrid
```

1. Post an announcement in the **Hybrid** tab.
2. Show the same row in the VM's database:
   ```bash
   limactl shell board-vm sudo -u postgres psql noticeboard -c "SELECT id, course, title FROM announcements ORDER BY id DESC LIMIT 3;"
   ```
3. Scale up and watch:
   ```bash
   kubectl scale deployment board-hybrid --replicas=4
   kubectl get pods -l app=board-hybrid
   ```
4. Reload the page a few times: the footer shows different Pod names.
5. `kubectl scale deployment board-hybrid --replicas=2`

## 4. Self-healing (1 min, the examiner picks the Pod)

```bash
kubectl get pods -l app=board-hybrid -w          # terminal 1
kubectl delete pod <name the examiner picks>     # terminal 2
```

A replacement is Running in about 1 second. Reload the page: the announcement is still there, because the data lives on the VM, not in the Pod.

## 5. Comparison and conclusion (2 min, Measurement)

Show `docs/MEASUREMENTS.md` (Table 7). One sentence per model: what it is good at.

## 6. Questions (5 min, everyone)

See `docs/VIVA.md`.

## If something breaks

| Symptom | Fix |
|---|---|
| `minikube service` gives no URL | Use `kubectl port-forward svc/board-hybrid 9091:80` and open http://localhost:9091 |
| Hybrid page says "Database unavailable" | `limactl list` (VM running?), then `limactl shell board-vm systemctl status postgresql` |
| Pods stuck in `ImagePullBackOff` | `minikube image load course-notice-board:1.0` |
| Port 80 busy on the Mac for the VM tab | `limactl shell board-vm curl -s localhost/health` proves the VM works |
