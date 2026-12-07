# Stage 1: Virtual machine

The whole service on one Ubuntu Server VM: PostgreSQL, the Node.js app as a systemd service, and Nginx in front on port 80.

```
Browser ──► VM:80 Nginx ──► 127.0.0.1:3000 Node.js app ──► 127.0.0.1:5432 PostgreSQL
```

## 1. Create the VM

Any hypervisor works. Use the one that runs on your laptop:

| Laptop | Hypervisor | Notes |
|---|---|---|
| Windows / Intel Mac | VirtualBox | Ubuntu Server 24.04 ISO, 2 vCPU, 2 GB RAM, 10 GB disk. Adapter 1: NAT. Adapter 2: Host-only (gives the VM an IP like `192.168.56.10` that the host can reach) |
| Windows | VMware Workstation (used by Laila Mohamed) | Ubuntu Server 24.04 **amd64** ISO, 2 vCPU, 2 GB RAM, 10 GB disk. Network adapter: **NAT** (VMnet8) or **Bridged**. Find the VM's IP with `ip -4 addr` and open `http://<VM-IP>/` from Windows. Tick "Install OpenSSH server" in the installer so you can paste commands over SSH |
| Apple Silicon Mac | Lima (used for our demo) | `brew install lima` then `limactl start --name=board-vm --cpus=2 --memory=2 --disk=10 template://ubuntu-lts`. Lima forwards the VM's ports to `localhost` on the Mac |

For Stage 4 the cluster must reach this VM's IP on port 5432. With VMware NAT or bridged networking, use the VM's address from `ip -4 addr` as `DB_HOST` in `hybrid/app-hybrid.yaml` (the default `host.minikube.internal` is for the Mac/Lima setup). Check it from a Pod before the checkpoint: `kubectl run nettest --rm -it --image=busybox --restart=Never -- nc -zv <VM-IP> 5432`.

## 2. Get the code into the VM

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/ahmedelalfy20/course-notice-board.git
cd course-notice-board
```

With Lima the Mac's home folder is already mounted inside the VM, so you can also `cd` to the repo there.

## 3. Install everything with one script

```bash
sudo bash vm/setup.sh
```

The script is idempotent (safe to run twice). It does these steps, which you can also run by hand:

```bash
# 3.1 packages
sudo apt-get install -y nodejs npm postgresql nginx curl

# 3.2 database and user
sudo -u postgres psql -c "CREATE USER board WITH PASSWORD 'board';"
sudo -u postgres psql -c "CREATE DATABASE noticeboard OWNER board;"

# 3.3 app as a systemd service
sudo mkdir -p /opt/course-notice-board
sudo cp app/server.js app/package.json app/package-lock.json /opt/course-notice-board/
cd /opt/course-notice-board && sudo npm ci --omit=dev && cd -
sudo cp vm/course-notice-board.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now course-notice-board

# 3.4 Nginx reverse proxy on port 80
sudo cp vm/nginx.conf /etc/nginx/sites-available/course-notice-board
sudo ln -sf /etc/nginx/sites-available/course-notice-board /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

## 4. Check it

```bash
curl http://localhost/health                     # inside the VM: OK
systemctl status course-notice-board --no-pager  # active (running)
```

From the host browser:

- VirtualBox host-only: `http://192.168.56.10/` (`ip -4 addr` in the VM shows the address)
- Lima: `http://localhost/`

Post an announcement, then `sudo systemctl restart course-notice-board` and reload: it is still there, because it is stored in PostgreSQL.

## 5. Measure it (Table 7)

```bash
time sudo systemctl restart course-notice-board   # app start time
df -h / && du -sh /opt/course-notice-board        # disk
free -m                                           # memory with the app idle
sudo systemctl kill course-notice-board           # crash it: Restart=on-failure brings it back
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `502 Bad Gateway` from Nginx | The app is not running: `journalctl -u course-notice-board -n 50` |
| `Database unavailable` on the page | `systemctl status postgresql`, and check the user and database from step 3.2 |
| Host cannot open the VM IP | VirtualBox: make sure Adapter 2 is Host-only and the VM has an IP on it |
