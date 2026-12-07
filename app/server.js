// Course Notice Board: one page to post and read course announcements.
// All settings come from environment variables, so the same code runs on the VM, in Docker and on Kubernetes.
const express = require("express");
const { Pool } = require("pg");
const os = require("os");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "board",
  password: process.env.DB_PASSWORD || "board",
  database: process.env.DB_NAME || "noticeboard",
});

// An idle pooled connection errors when PostgreSQL restarts; without a handler Node would crash.
pool.on("error", (e) => console.error("idle database client error:", e.message));

const app = express();
app.use(express.urlencoded({ extended: false }));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const page = (rows, error = "") => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Course Notice Board</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;background:#f6f7f9;color:#1a1d23}
  main{max-width:720px;margin:0 auto;padding:32px 20px}
  h1{font-size:28px;font-weight:600;margin:0 0 4px} .sub{color:#5b6472;margin:0 0 24px}
  form{background:#fff;border:1px solid #e3e6eb;border-radius:12px;padding:20px;display:grid;gap:12px;margin-bottom:24px}
  label{font-size:14px;color:#3d4450;display:grid;gap:4px}
  input,textarea{font:inherit;padding:10px 12px;border:1px solid #cfd4dc;border-radius:8px}
  textarea{min-height:80px;resize:vertical}
  button{font:inherit;padding:10px 16px;border:0;border-radius:8px;background:#1f4fd8;color:#fff;cursor:pointer;justify-self:start}
  article{background:#fff;border:1px solid #e3e6eb;border-radius:12px;padding:16px 20px;margin-bottom:12px}
  article h2{font-size:18px;margin:0 0 4px} .meta{font-size:13px;color:#6b7280;margin:0 0 8px}
  article p{margin:0;white-space:pre-wrap} .err{color:#b42318} .empty{color:#6b7280}
  footer{margin-top:32px;font-size:12px;color:#6b7280;font-family:ui-monospace,Menlo,monospace}
</style></head><body><main>
<h1>Course Notice Board</h1>
<p class="sub">Announcements from your instructors, newest first</p>
${error ? `<p class="err">${esc(error)}</p>` : ""}
<form method="post" action="/announcements">
  <label>Course <input name="course" required maxlength="80" placeholder="CET322"></label>
  <label>Title <input name="title" required maxlength="120"></label>
  <label>Message <textarea name="message" required maxlength="2000"></textarea></label>
  <button type="submit">Post announcement</button>
</form>
${rows.length ? rows.map((r) => `<article><h2>${esc(r.title)}</h2>
  <p class="meta">${esc(r.course)} · ${new Date(r.created_at).toLocaleString("en-GB")}</p>
  <p>${esc(r.message)}</p></article>`).join("") : `<p class="empty">No announcements yet</p>`}
<footer>Served by ${esc(os.hostname())} | database ${esc(process.env.DB_HOST || "localhost")}</footer>
</main></body></html>`;

app.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM announcements ORDER BY created_at DESC, id DESC");
    res.send(page(rows));
  } catch (e) {
    console.error(e.message);
    res.status(503).send(page([], "Database unavailable"));
  }
});

app.post("/announcements", async (req, res) => {
  const { course = "", title = "", message = "" } = req.body;
  if (!course.trim() || !title.trim() || !message.trim()) return res.status(400).send(page([], "All fields are required"));
  try {
    await pool.query("INSERT INTO announcements (course, title, message) VALUES ($1, $2, $3)",
      [course.trim().slice(0, 80), title.trim().slice(0, 120), message.trim().slice(0, 2000)]);
    res.redirect(303, "/");
  } catch (e) {
    console.error(e.message);
    res.status(503).send(page([], "Database unavailable"));
  }
});

// Healthy only if the database answers, so probes and the Docker health check notice a broken connection.
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.send("OK");
  } catch (e) {
    res.status(503).send("database unavailable");
  }
});

// Retry until the database is reachable: on Docker and Kubernetes the app can start before PostgreSQL.
async function init(attempt = 1) {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS announcements (
      id SERIAL PRIMARY KEY, course TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW())`);
    // Databases created by the first version used the column name "body"; rename it once.
    await pool.query(`DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='announcements' AND column_name='body') THEN
        ALTER TABLE announcements RENAME COLUMN body TO message;
      END IF; END $$;`);
    console.log("database ready");
  } catch (e) {
    console.error(`database not ready (attempt ${attempt}): ${e.message}`);
    setTimeout(() => init(attempt + 1), 3000);
  }
}

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`listening on ${port} as ${os.hostname()}`));
init();

// As PID 1 in a container Node ignores SIGTERM, so docker stop and Pod deletion would wait 10-30 s for SIGKILL.
process.on("SIGTERM", () => pool.end().finally(() => process.exit(0)));
