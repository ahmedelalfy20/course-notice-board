#!/usr/bin/env bash
# Stage 4: let the Kubernetes cluster reach PostgreSQL on this VM.
# Run inside the VM after setup.sh:  sudo bash vm/hybrid-db.sh [allowed-network]
# allowed-network defaults to 0.0.0.0/0 for the lab; narrow it to your host-only network (e.g. 192.168.56.0/24).
set -euo pipefail
NET="${1:-0.0.0.0/0}"
CONF_DIR=$(ls -d /etc/postgresql/*/main | head -1)

sed -i "s/^#\?listen_addresses.*/listen_addresses = '*'/" "$CONF_DIR/postgresql.conf"
grep -q "noticeboard board $NET" "$CONF_DIR/pg_hba.conf" \
  || echo "host noticeboard board $NET scram-sha-256" >> "$CONF_DIR/pg_hba.conf"
systemctl restart postgresql

ss -ltn | grep 5432
echo "PostgreSQL now accepts connections from $NET on port 5432"
