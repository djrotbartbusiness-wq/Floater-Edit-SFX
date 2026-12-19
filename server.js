/* Static site + email verification API (no dependencies).
   Env: RESEND_API_KEY (required to send mail), MAIL_FROM (e.g. "Floater Edit SFX <no-reply@yourdomain.com>"), PORT. */
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 8080, ROOT = __dirname;
const KEY = process.env.RESEND_API_KEY, FROM = process.env.MAIL_FROM || "Floater Edit SFX <onboarding@resend.dev>";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg" };
const pending = new Map(); // email -> { hash, exp, tries, last }
const hash = (e, c) => crypto.createHash("sha256").update(e + ":" + c).digest("hex");
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function json(res, code, obj) { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); }
function body(req) { return new Promise(r => { let d = ""; req.on("data", c => { d += c; if (d.length > 5000) req.destroy(); }); req.on("end", () => { try { r(JSON.parse(d)); } catch (e) { r({}); } }); }); }

async function sendMail(to, code) {
  if (!KEY) { if (process.env.DEV_LOG_CODE) console.log("[mail not configured] code for " + to + ": " + code); return false; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject: "Your Floater Edit SFX verification code", html: `<p>Your verification code is:</p><h2 style="letter-spacing:4px">${code}</h2><p>It expires in 10 minutes. If you didn't request it, ignore this email.</p>` })
  });
  if (!r.ok) { const t = await r.text(); console.error("Resend error", r.status, t); sendMail.lastError = r.status === 403 || r.status === 422 ? "Email delivery is limited: the sender domain is not verified yet, so mail only reaches the site owner. Add a verified domain in Resend and set MAIL_FROM." : null; }
  return r.ok;
}

async function api(req, res, url) {
  const b = await body(req); const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return json(res, 400, { error: "Enter a valid email address." });
  if (url === "/api/signup/send") {
    const p = pending.get(email);
    if (p && Date.now() - p.last < 30000) return json(res, 429, { error: "Wait 30 seconds before requesting another code." });
    const code = String(crypto.randomInt(100000, 1000000));
    if (!KEY && !process.env.DEV_LOG_CODE) return json(res, 503, { error: "Email sending is not configured on the server." }), sendMail(email, code);
    if (!(await sendMail(email, code)) && KEY) return json(res, 502, { error: sendMail.lastError || "Could not send the email. Check the address and try again." });
    pending.set(email, { hash: hash(email, code), exp: Date.now() + 600000, tries: 0, last: Date.now() });
    return json(res, 200, { ok: true });
  }
  if (url === "/api/signup/verify") {
    const p = pending.get(email);
    if (!p || p.exp < Date.now()) return json(res, 400, { error: "Code expired - request a new one." });
    if (++p.tries > 5) { pending.delete(email); return json(res, 429, { error: "Too many attempts - request a new code." }); }
    if (hash(email, String(b.code || "").trim()) !== p.hash) return json(res, 400, { error: "Wrong code - check your email and try again." });
    pending.delete(email); return json(res, 200, { ok: true });
  }
  json(res, 404, { error: "Not found" });
}

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (req.method === "POST" && url.startsWith("/api/")) return api(req, res, url).catch(e => json(res, 500, { error: "Server error" }));
  let f = path.normalize(path.join(ROOT, decodeURIComponent(url === "/" ? "/index.html" : url)));
  if (!f.startsWith(ROOT) || /(^|[\\/])(\.git|server\.js|package\.json)/.test(path.relative(ROOT, f))) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end("Not found"); } res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); res.end(d); });
}).listen(PORT, "0.0.0.0", () => console.log("Listening on " + PORT + (KEY ? "" : " (RESEND_API_KEY not set: emails disabled)")));
