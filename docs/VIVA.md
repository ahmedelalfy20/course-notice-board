# Discussion questions and answers

Every team member should be able to answer all of these. Short answers first, then one line of detail.

## The app

**Why PostgreSQL and not SQLite?**
SQLite is a file inside the app. In Stage 4 the database must run on a different machine (the VM) and be reached over the network, so we need a database server.

**How does the same code run in four places?**
Every setting is an environment variable (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT`). The VM sets them in the systemd unit, Docker with `-e`, Kubernetes with a Secret and a ConfigMap.

**What happens if the app starts before the database?**
`init()` retries every 3 seconds until the table can be created. Readiness probes keep traffic away until `/health` answers.

## Stage 1: VM

**What does Nginx do here?**
It is a reverse proxy: it listens on port 80 and forwards to the app on 127.0.0.1:3000, so users never need the app port. The app itself listens on all interfaces, so fully closing port 3000 needs a firewall rule or binding to 127.0.0.1.

**What does systemd give you?**
The app starts on boot and restarts when it crashes (`Restart=on-failure`). Without it the app dies when you close the terminal.

**Why Lima and not VirtualBox on the demo laptop?**
The demo laptop is an Apple Silicon Mac, where VirtualBox support is limited. Lima runs a real Ubuntu VM on Apple's Virtualization framework. The install steps inside the VM are the same, and on Windows we used VMware Workstation (`docs/WINDOWS_SETUP.md`).

## Stage 2: Containers

**Image vs container?**
An image is the read-only template (our app plus Node.js plus Alpine). A container is a running instance of it. We started 3 extra containers from the same image in 0.33 seconds.

**Why a user-defined network?**
Containers on it find each other by name, so the app uses `DB_HOST=db` instead of an IP that changes.

**Why a volume?**
A container's own filesystem is deleted with the container. The `pgdata` volume lives outside it, so we removed the `db` container completely and the data was still there.

**Why does the Dockerfile copy `package.json` before `server.js`?**
Layer caching: `npm install` only reruns when the dependencies change, not on every code change.

## Stage 3: Kubernetes

**Pod, Deployment, Service?**
A Pod runs our container. A Deployment keeps 2 Pods running and replaces any that die. A Service gives them one stable address and load-balances between them.

**What happens when you delete a Pod?**
The ReplicaSet sees 1 of 2 and creates a new Pod. We measured about 1 second until 2 of 2 were ready again.

**Liveness vs readiness probe?**
Readiness decides if a Pod gets traffic. Liveness decides if Kubernetes should restart it. Readiness calls `/health`, which also checks the database. Liveness only checks that TCP port 3000 is open, so a database outage does not restart every Pod.

**Why is the database a Deployment with `Recreate` and not 2 replicas?**
A single PostgreSQL instance owns its data directory. Two Pods writing the same volume would corrupt it. For real replication you would use a StatefulSet or an operator.

**Why a Secret?**
Passwords stay out of the Pod spec and can be managed and rotated separately. Note that a Secret is only base64-encoded, not encrypted, unless encryption at rest is turned on.

**What is a PVC?**
A request for storage. minikube's storage provisioner creates the volume, and the database Pod mounts it, so deleting the Pod does not delete the data.

**Why does the footer show the Pod name?**
`os.hostname()` in a Pod is the Pod name. It proves which replica answered.

**Why does the app handle SIGTERM?**
As PID 1 in a container, Node.js ignores SIGTERM unless it has a handler, so Kubernetes waited 30 seconds and then killed the Pod. With the handler, a Pod shuts down in about 1 second.

## Stage 4: Hybrid

**Why the database on the VM and the app on Kubernetes?**
The database is stateful and wants a stable home. The app is stateless and benefits from scaling and self-healing. This is a common first step when a company moves to Kubernetes.

**How do the Pods reach the VM?**
Through `DB_HOST` in a ConfigMap. On the demo Mac it is `host.minikube.internal` (the Mac), which forwards port 5432 to the VM. On Windows with VMware it is the VM's IP.

**What did you change on the VM for this?**
`listen_addresses = '*'` in `postgresql.conf` and a `pg_hba.conf` rule for the `board` user (`vm/hybrid-db.sh`).

**What is the weak point?**
The VM is a single point of failure for the data. In production it needs backups and ideally a replica.

## Comparison

**Which model starts fastest?**
Containers: 0.36 seconds, against 11.3 seconds for the VM to boot.

**Which uses the least resources?**
A container shares the host kernel, so our app used about 15 MiB in Docker and per Pod, against about 490 MB for the VM before the app does anything.

**When would you still choose a VM?**
For stateful, long-lived services, legacy software, or when you need full OS control or strong isolation.
