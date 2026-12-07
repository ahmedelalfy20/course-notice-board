# Stage 4: Hybrid

The database stays on the **VM** from Stage 1. The app runs on **Kubernetes** from Stage 3, using the **image** from Stage 2.

```mermaid
flowchart LR
    U[Browser] -->|NodePort 30091| S[Service board-hybrid]
    subgraph K8S[Kubernetes cluster: minikube]
      S --> P1[Pod web 1]
      S --> P2[Pod web 2]
    end
    subgraph VM[Virtual machine: Ubuntu]
      DB[(PostgreSQL 5432)]
    end
    P1 -->|DB_HOST| DB
    P2 -->|DB_HOST| DB
```

## Why each piece lives where it does

- **The database is on the VM** because it is stateful. It needs a stable disk, a fixed address and careful upgrades, and a VM gives it all three without the storage questions a Pod raises.
- **The app is on Kubernetes** because it is stateless. Any replica can answer any request, so Kubernetes can restart a failed Pod, add replicas under load and roll out a new version with no downtime.
- **The container image is the bridge.** The image built in Stage 2 runs unchanged here. Only `DB_HOST` changes, through a ConfigMap.

This is a common real-world pattern: a company keeps its existing database server and moves the application layer to a cluster first.

## Steps

### 1. Open PostgreSQL on the VM to the network

Inside the VM:

```bash
sudo bash vm/hybrid-db.sh                 # lab default: allow any address
sudo bash vm/hybrid-db.sh 192.168.56.0/24 # or only the VirtualBox host-only network
```

This sets `listen_addresses = '*'` in `postgresql.conf`, adds a `pg_hba.conf` rule for the `board` user and restarts PostgreSQL.

### 2. Check the cluster can reach the VM

This is the step most likely to fail, so test it before anything else:

```bash
kubectl run nettest --rm -it --image=busybox --restart=Never -- nc -zv host.minikube.internal 5432
# VirtualBox: replace host.minikube.internal with the VM IP, e.g. 192.168.56.10
```

`open` means the path works.

### 3. Point the app at the VM and deploy

Edit `DB_HOST` in `hybrid/app-hybrid.yaml`:

| Setup | `DB_HOST` |
|---|---|
| VirtualBox host-only network | the VM IP, e.g. `192.168.56.10` |
| Lima or UTM on a Mac (our demo) | `host.minikube.internal`: the Mac forwards port 5432 to the VM |

```bash
kubectl apply -f k8s/secret.yaml -f hybrid/app-hybrid.yaml
kubectl rollout status deployment/board-hybrid
minikube service board-hybrid --url
```

### 4. Prove it

```bash
# 1. Post an announcement through the hybrid URL
kubectl delete pod -l app=board-hybrid         # 2. delete every app Pod
kubectl get pods -l app=board-hybrid -w        # 3. Kubernetes recreates them
# 4. Reload: the announcement is still there, because it lives on the VM
```

Inside the VM you can see the same row:

```bash
sudo -u postgres psql noticeboard -c "SELECT id, course, title FROM announcements ORDER BY id DESC LIMIT 5;"
```

## Trade-offs

| Gain | Cost |
|---|---|
| App scales and heals itself | Two platforms to run and monitor |
| Database keeps a stable home | The VM is a single point of failure for data, so it needs backups |
| Gradual migration path | Network between cluster and VM must be opened and secured |
