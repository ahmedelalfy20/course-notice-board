# Stage 2 – Containers

App image built from the `Dockerfile`, running with a PostgreSQL container on a shared Docker network. Data is kept in the `pgdata` volume so it survives a container restart.
