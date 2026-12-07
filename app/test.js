// Smoke test against a running app: node test.js [baseUrl]
const assert = require("assert");
const base = process.argv[2] || "http://localhost:3000";

(async () => {
  assert.equal(await (await fetch(`${base}/health`)).text(), "OK");
  const title = `Test ${Date.now()}`;
  const post = await fetch(`${base}/announcements`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ course: "CET322", title, message: "Lab moved to Room 204 <b>now</b>" }),
  });
  assert.equal(post.status, 303);
  const html = await (await fetch(base)).text();
  assert.ok(html.includes(title), "new announcement is listed");
  assert.ok(html.includes("&lt;b&gt;now&lt;/b&gt;"), "HTML is escaped");
  const bad = await fetch(`${base}/announcements`, { method: "POST", body: new URLSearchParams({ course: "x" }) });
  assert.equal(bad.status, 400);
  console.log("all checks passed");
})().catch((e) => { console.error(e.message); process.exit(1); });
