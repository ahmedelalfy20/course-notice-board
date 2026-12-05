# Stage 3 – Kubernetes

minikube cluster with:

- `deployment.yaml` — app Deployment, 2 replicas
- `service.yaml` — NodePort Service
- `secret.yaml.example` — DB credentials template (real secret is not committed)
- `postgres.yaml` — PostgreSQL + PersistentVolumeClaim

Demo: `kubectl delete pod <name>` (self-healing) and `kubectl scale deployment board --replicas=4` (scaling).
