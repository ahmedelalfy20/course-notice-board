# Application

Node.js + Express web app.

- `GET /` — list announcements (newest first) + add form
- `POST /announcements` — create an announcement
- `GET /health` — returns `OK`

The page footer shows the server hostname so the serving Pod is visible during scaling and self-healing demos.

## Database table

```sql
CREATE TABLE IF NOT EXISTS announcements (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  course     TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```
