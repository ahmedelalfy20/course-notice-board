# Stage 3: Kubernetes (minikube)

| File | What it creates |
|---|---|
| `secret.yaml` | Secret `db-credentials` with the database user, password and name |
| `postgres.yaml` | PVC `pgdata` (1 Gi), Deployment `db` (PostgreSQL 16) and Service `db` |
| `app.yaml` | Deployment `board` with **2 replicas**, readiness probe on `/health`, liveness probe on TCP port 3000, and a NodePort Service on port `30090` |

## Deploy

```bash
minikube start --driver=docker
docker build -f docker/Dockerfile -t course-notice-board:1.0 app
minikube image load course-notice-board:1.0      # put the local image inside the cluster

kubectl apply -f k8s/secret.yaml -f k8s/postgres.yaml -f k8s/app.yaml
kubectl rollout status deployment/board
kubectl get pods -o wide
minikube service board --url                     # open this URL in the browser
```

The page footer shows the name of the Pod that answered, so you can see the two replicas take turns.

## Demo: self-healing

```bash
kubectl get pods -l app=board -w                 # keep this running in one terminal
kubectl delete pod <one-of-the-board-pods>       # in another terminal
```

The Deployment sees 1 of 2 replicas and starts a new Pod within seconds. The page keeps working because the Service sends traffic to the Pod that is still running.

## Demo: scaling

```bash
kubectl scale deployment board --replicas=4
kubectl get pods -l app=board
kubectl scale deployment board --replicas=2
```

## Demo: data survives

Post an announcement, then `kubectl delete pod -l app=db`. The new database Pod mounts the same PVC, so the announcement is still there.

## Measurements

```bash
minikube addons enable metrics-server
kubectl top pods                                 # memory and CPU per Pod
time kubectl rollout restart deployment/board && kubectl rollout status deployment/board
```

## Clean up

```bash
kubectl delete -f k8s/app.yaml -f k8s/postgres.yaml -f k8s/secret.yaml
```
