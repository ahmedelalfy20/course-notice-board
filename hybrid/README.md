# Stage 4 – Hybrid

- **VM:** PostgreSQL runs on the Stage 1 virtual machine.
- **Containers:** the app uses the image built in Stage 2.
- **Kubernetes:** the app runs as a Deployment on the Stage 3 cluster with `DB_HOST=<VM-IP>`.

Why: the database is stateful and belongs on a stable VM; the app is stateless and benefits from Kubernetes scaling and self-healing.

Diagram and connectivity notes go here.
