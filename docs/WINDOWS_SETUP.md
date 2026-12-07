# Installation guide for Windows (VMware Workstation + Docker Desktop + minikube)

How to install the tools and run all four stages on a Windows laptop. Every stage runs the same app image and the same code; only where it runs changes.

Commands marked `powershell` run in Windows PowerShell. Commands marked `bash` run **inside the Ubuntu VM**.

## 0. What to install on Windows

| Tool | Used for | Install |
|---|---|---|
| Git | clone the repo | `winget install -e --id Git.Git` |
| Node.js 20 or newer | run the smoke test `app/test.js` | `winget install -e --id OpenJS.NodeJS.LTS` |
| VMware Workstation | Stage 1 and the Stage 4 database VM | download the installer from VMware (Workstation Pro is free for personal use) |
| Docker Desktop | Stage 2, builds the image for Stage 3 and 4 | `winget install -e --id Docker.DockerDesktop` |
| kubectl | talk to Kubernetes | `winget install -e --id Kubernetes.kubectl` |
| minikube | local Kubernetes cluster | `winget install -e --id Kubernetes.minikube` |

Close and reopen PowerShell after installing, then check:

```powershell
git --version; node --version; docker --version; kubectl version --client; minikube version
```

Docker Desktop needs WSL 2 and virtualization turned on in the BIOS. Start Docker Desktop once and wait until it says the engine is running. If Docker Desktop and VMware complain about each other, make sure Windows features **Virtual Machine Platform** and **Windows Hypervisor Platform** are on and use a current VMware Workstation (17 or newer).

Get the code:

```powershell
git clone https://github.com/ahmedelalfy20/course-notice-board.git
cd course-notice-board
```

## 1. Stage 1: Virtual machine (VMware)

1. Download the **Ubuntu Server 24.04 LTS amd64** ISO (not arm64).
2. In VMware: **Create a New Virtual Machine**, Typical, choose the ISO. Give it 2 processors, 2 GB RAM, 10 GB disk.
3. Network adapter: **NAT** (default) or **Bridged**. Both give the VM an IP your Windows host can reach.
4. Install Ubuntu Server. Choose a user name and password, and tick **Install OpenSSH server**.
5. Log in and find the VM's IP:

```bash
ip -4 addr show | grep inet
```

Write it down (for example `192.168.x.y`). It is used in Stage 4.

6. Get the code into the VM and run the installer:

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/ahmedelalfy20/course-notice-board.git
cd course-notice-board
sudo bash vm/setup.sh
```

7. In Windows, open `http://<VM-IP>/`. You should see the notice board served by Nginx. Check `http://<VM-IP>/health` shows `OK`.

Details and troubleshooting: [`vm/INSTALL.md`](../vm/INSTALL.md).

## 2. Stage 2: Containers (Docker Desktop)

Run from the repo folder in **Git Bash** (it comes with Git), because `run.sh` is a bash script:

```bash
./docker/run.sh
```

Open `http://localhost:8080`. To run the commands one by one in PowerShell, use the step-by-step list in [`docker/README.md`](../docker/README.md).

Prove persistence: post an announcement, then

```powershell
docker rm -f db
docker run -d --name db --network board-net --restart unless-stopped -e POSTGRES_USER=board -e POSTGRES_PASSWORD=board -e POSTGRES_DB=noticeboard -v pgdata:/var/lib/postgresql/data postgres:16-alpine
```

Reload the page: the announcement is still there.

## 3. Stage 3: Kubernetes (minikube)

```powershell
minikube start --driver=docker --cpus=2 --memory=3072
docker build -f docker/Dockerfile -t course-notice-board:1.0 app
minikube image load course-notice-board:1.0
kubectl apply -f k8s/secret.yaml -f k8s/postgres.yaml -f k8s/app.yaml
kubectl rollout status deployment/board
minikube service board --url
```

With the Docker driver on Windows, `minikube service ... --url` keeps a terminal open. Leave it running and open the URL it prints.

Self-healing and scaling:

```powershell
kubectl get pods -l app=board -w
kubectl delete pod <one-of-the-board-pods>
kubectl scale deployment board --replicas=4
```

More in [`k8s/README.md`](../k8s/README.md).

## 4. Stage 4: Hybrid (app on Kubernetes, database on the VM)

1. Open PostgreSQL on the VM to the network. Inside the VM, allow only your VMware network (replace with your VM's subnet, for example `192.168.x.0/24`):

```bash
sudo bash vm/hybrid-db.sh 192.168.x.0/24
```

2. Check that a Pod can reach the VM. Use your VM's IP:

```powershell
kubectl run nettest --rm -it --image=busybox --restart=Never -- nc -zv <VM-IP> 5432
```

`open` means it works. If it times out: use NAT or Bridged (not Host-only) in VMware, check the Windows firewall, and make sure the subnet you gave `hybrid-db.sh` includes the address the connection comes from. The connection leaves minikube through Docker Desktop, so it may arrive from the Docker network and not from your Windows address. For the lab you can use the default `sudo bash vm/hybrid-db.sh` (allow any address).

3. Set `DB_HOST` in `hybrid/app-hybrid.yaml` to the VM IP. The default `host.minikube.internal` only works in the Mac demo setup.

```powershell
kubectl apply -f k8s/secret.yaml -f hybrid/app-hybrid.yaml
kubectl rollout status deployment/board-hybrid
minikube service board-hybrid --url
```

4. Prove it: post an announcement, run `kubectl delete pod -l app=board-hybrid`, wait for the new Pods, reload. The announcement is still there because the database is on the VM. The page footer shows the database host.

More in [`hybrid/README.md`](../hybrid/README.md).

## 5. Smoke test any stage

```powershell
node app/test.js http://localhost:8080      # Stage 2
node app/test.js http://<VM-IP>             # Stage 1
node app/test.js <url from minikube service>
```

## 6. Clean up

```powershell
kubectl delete -f hybrid/app-hybrid.yaml -f k8s/app.yaml -f k8s/postgres.yaml -f k8s/secret.yaml
minikube stop
docker rm -f web db
```

Use `docker volume rm pgdata` and `minikube delete` only if you want to delete the data.
