/* ================= Floater Edit SFX website =================
   Client-side demo backend: users, posts, chat, private messages and the
   sample-export log are stored in localStorage (shared with the embedded studio). */
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = p => p + Math.random().toString(36).slice(2, 10);
const fmtWhen = t => new Date(t).toLocaleString();
const fmtAgo = t => { const s = Math.max(1, Math.floor((Date.now() - t) / 1000)); return s < 60 ? s + "s ago" : s < 3600 ? Math.floor(s / 60) + "m ago" : s < 86400 ? Math.floor(s / 3600) + "h ago" : Math.floor(s / 86400) + "d ago"; };

/* ---------- database ---------- */
const DB_KEY = "fes-db", SESSION_KEY = "fes-session";
const FREE_EFFECTS = ["reverb", "reverse", "pitch", "normalize", "fade", "chorus", "flanger", "radio", "delayslap"];
const PREMIUM_LIMIT = 10;
/* plans from the pricing section: choosing one sets the account badge/rank.
   Project file rules: guests can't save or open; the weekly/monthly plans can save only;
   the yearly plan and lifetime/bundle can save AND open project files. */
const PLANS = [
  { id: "week", name: "1-Week Pass", tag: "Try It Out", price: "₱49", per: "/ week", badge: "WEEK PASS", rank: "Week Pass", save: "",
    desc: ["Full access for 7 days to the 12-channel playlist, live recording (mic & system loopback) and tempo-synced FX (Stutter, DJ Scratch, Intense Intro, Chorus, Flanger, Radio & Telephone Slapbacks).", "Export to WAV, MP3 or OGG + save packed .flsfx project files.", "Access to the web studio, community feed, chat & private messages.", "Perfect for a single gig, weekend remix, or testing the studio."] },
  { id: "monthly", name: "Monthly Plan", tag: "Monthly", price: "₱129", per: "/ month", badge: "MEMBER", rank: "Member", save: "Save 34% vs. weekly!",
    desc: ["Everything in the 1-Week Pass for a full 30 days.", "Unlimited projects and cloud community access.", "Only ~₱32 per week."] },
  { id: "yearly", name: "Yearly Plan", tag: "Yearly", price: "₱499", per: "/ year", badge: "PRO MEMBER", rank: "Pro", save: "Save 68% vs. monthly - only ~₱42/month!",
    desc: ["Full year of uninterrupted access to both the Windows app and web studio.", "Priority access to new sound-effects updates and features.", "Member badge on your community profile.", "Save and open .flsfx project files."] },
  { id: "lifetime", name: "Lifetime License", tag: "One-Time Payment", price: "₱699", per: "one-time", badge: "LIFETIME", rank: "Lifetime", save: "Launch Discount: ₱1,200 - Save 42%!",
    desc: ["Pay once, own Floater Edit SFX forever.", "Lifetime free updates for both the Windows app and browser studio.", "Full access to all community features, chat, private messages and future FX modules.", "No monthly renewals. No hidden fees."] },
  { id: "bundle", name: "All-Access Studio Bundle", tag: "Best Value", price: "₱899", per: "one-time", badge: "VIP", rank: "VIP", save: "₱1,800 - Save 50%!", best: true,
    desc: ["Floater Edit SFX Lifetime License (Windows + Web Studio + Lifetime Updates).", "Bonus exclusive SFX starter pack & ready-to-use .flsfx project templates.", "VIP Supporter role on the community feed & priority feature requests."] },
];
const planOf = u => (u && u.plan ? PLANS.find(p => p.id === u.plan) : null) || null;
/* .flsfx project file permissions */
const SAVE_PLANS = ["week", "monthly", "yearly", "lifetime", "bundle"];
const OPEN_PLANS = ["yearly", "lifetime", "bundle"];
function canSaveProject(u) { if (!u) return false; return u.role === "admin" || SAVE_PLANS.includes(u.plan || ""); }
function canOpenProject(u) { if (!u) return false; return u.role === "admin" || OPEN_PLANS.includes(u.plan || ""); }
const EFFECT_CATALOG = [
  { kind: "reverb", name: "Reverb", desc: "Vast hall ambience that wraps your sound." },
  { kind: "reverse", name: "Reverse", desc: "Flips the waveform backwards - the classic rewinding sound." },
  { kind: "pitch", name: "Pitch Shift", desc: "Lifts the pitch while keeping the tempo." },
  { kind: "normalize", name: "Normalize", desc: "Boosts loudness cleanly to full level." },
  { kind: "fade", name: "Fade", desc: "Smooth fade in and out with silky edges." },
  { kind: "chorus", name: "Chorus", desc: "Shimmering doubled voices." },
  { kind: "flanger", name: "Flanger", desc: "Jet-whoosh comb sweep." },
  { kind: "radio", name: "Radio Slapback", desc: "AM-radio tone at 50%, inserted after the mark." },
  { kind: "delayslap", name: "Delay Slapback", desc: "Short slapback echo at 50%, after the mark." },
  { kind: "stutter", name: "Stutter", desc: "Repeats the marked slice - premium effect." },
  { kind: "scratch", name: "Scratch", desc: "DJ scratch of the marked area - premium effect." },
  { kind: "speed", name: "Speed", desc: "Fast / slow playback - premium effect." },
  { kind: "introrvb", name: "Intense Intro", desc: "Reverse-reverb swell before the mark - premium effect." },
  { kind: "flangerslap", name: "Flanger Slapback", desc: "Flanger preset at 50%, after the mark - premium effect." },
  { kind: "telephone", name: "Telephone Slapback", desc: "Phone-line honk at 50%, after the mark - premium effect." },
];
function seedDB() {
  const now = Date.now();
  return {
    users: [
      { id: "u-rotbart", username: "rotbart", password: "rotbart2001", role: "user", avatar: "", badge: "", rank: "", bio: "", createdAt: now, premiumUses: 0 },
      { id: "u-admin", username: "admin", password: "rotbart2001", role: "admin", avatar: "", badge: "", rank: "", bio: "", createdAt: now, premiumUses: 0 },
    ],
    posts: [],
    chat: [],
    pms: [],
    exports: [],
    effects: EFFECT_CATALOG.map(e => ({ ...e, free: FREE_EFFECTS.includes(e.kind) })),
  };
}
function loadDB() {
  try { const raw = localStorage.getItem(DB_KEY); if (raw) { const d = JSON.parse(raw); if (d && d.users && d.users.length) return d; } } catch (e) { }
  const d = seedDB(); try { localStorage.setItem(DB_KEY, JSON.stringify(d)); } catch (e) { }
  return d;
}
let db = loadDB();
function saveDB() { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { toast("Storage is full - remove some posts or attachments."); } }
const userById = id => db.users.find(u => u.id === id) || null;
const userByName = n => db.users.find(u => u.username.toLowerCase() === String(n || "").toLowerCase()) || null;

/* ---------- avatars ---------- */
function defaultAvatar(u) {
  const name = (u && u.username) || "?";
  const initials = name.slice(0, 2).toUpperCase();
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},80%,62%)"/><stop offset="1" stop-color="hsl(${(h + 70) % 360},80%,36%)"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="48" y="61" font-family="Segoe UI,Arial" font-size="34" font-weight="bold" fill="#fff" text-anchor="middle">${initials}</text></svg>`;
  return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}
const avatarOf = u => (u && u.avatar) ? u.avatar : defaultAvatar(u);

/* ---------- auth ---------- */
function currentUser() {
  try { return userById(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}
function setSession(id) { if (id) localStorage.setItem(SESSION_KEY, id); else localStorage.removeItem(SESSION_KEY); }
function login(name, pass) {
  const u = userByName(name);
  if (!u || u.password !== pass) return "Wrong username or password.";
  setSession(u.id);
  try { localStorage.setItem("fes-last-user", u.username); } catch (e) { }
  return "";
}
function logout() { if (!currentUser()) { openLogin(); return; } setSession(null); location.reload(); }
function quotaLeft(u) { if (!u) return guestLeft(); if (u.role === "admin") return Infinity; return Math.max(0, PREMIUM_LIMIT - (u.premiumUses || 0)); }
function guestLeft() { try { return Math.max(0, PREMIUM_LIMIT - (parseInt(localStorage.getItem("fes-guest-uses") || "0", 10) || 0)); } catch (e) { return PREMIUM_LIMIT; } }

/* ---------- shell ---------- */
function openLogin() { $("#loginModal").classList.remove("hidden"); setTimeout(() => $("#loginUser").focus(), 30); }
function closeLogin() { $("#loginModal").classList.add("hidden"); }
function refreshChip() {
  const u = currentUser();
  $("#chipAvatar").src = avatarOf(u || { username: "guest" });
  $("#chipName").textContent = u ? u.username : "Guest";
  $("#chipBadge").textContent = u ? (u.badge || (u.role === "admin" ? "ADMIN" : "USER")) : "";
  $("#chipBadge").className = "badge" + (u && u.role === "admin" ? " admin" : "");
  $("#navAdmin").classList.toggle("hidden", !u || u.role !== "admin");
  const lo = $("#btnLogout");
  lo.title = u ? "Sign out" : "Sign in";
  lo.textContent = u ? "⎋" : "Sign in";
  lo.style.width = u ? "" : "auto";
}
function enterApp() {
  closeLogin();
  refreshChip();
  showView("home");
}
const RESTRICTED_VIEWS = ["community", "messages", "profile", "admin"];
function showView(name) {
  if (RESTRICTED_VIEWS.includes(name) && !currentUser()) { openLogin(); return; }
  $$("#mainNav button").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  $$(".page").forEach(p => p.classList.toggle("active", p.dataset.page === name));
  if (name === "home") renderHome();
  if (name === "studio") renderStudioBar();
  if (name === "community") renderCommunity(communityTab);
  if (name === "messages") renderMessages();
  if (name === "profile") renderProfile(currentUser().id);
  if (name === "admin") renderAdmin();
}

/* ---------- visit counter (per browser in this client-side build) ---------- */
function bumpVisits() {
  try {
    if (!sessionStorage.getItem("fes-visit-counted")) {
      const n = (parseInt(localStorage.getItem("fes-visits") || "0", 10) || 0) + 1;
      localStorage.setItem("fes-visits", String(n));
      sessionStorage.setItem("fes-visit-counted", "1");
    }
    return parseInt(localStorage.getItem("fes-visits") || "1", 10) || 1;
  } catch (e) { return 1; }
}

/* ---------- home ---------- */
function renderHome() {
  const u = currentUser();
  const fx = db.effects || [];
  const left = quotaLeft(u);
  $("#pageHome").innerHTML = `
    <div class="visitchip">👁 Total visits: <b>${bumpVisits()}</b></div>
    <div class="hero">
      <img src="assets/logo.png" alt="">
      <div>
        <h1>${u ? "Welcome back, " + esc(u.username) : "Welcome to Floater Edit SFX"} ${u ? `<span class="badge${u.role === "admin" ? " admin" : ""}">${esc(u.badge || u.role.toUpperCase())}</span>` : ""}</h1>
        <p>Your sound-effects studio, community and sample archive - in one place.</p>
        <p style="margin-top:6px">Premium effect uses left: <b style="color:var(--gold)">${left === Infinity ? "unlimited (admin)" : left + " / " + PREMIUM_LIMIT}</b>${u ? "" : ' <span style="color:var(--dim2)">(guest)</span>'}</p>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
          <button class="btn primary" data-goto="studio" style="font-size:15px;padding:11px 22px">🎛 Go to Studio</button>
          <button class="btn" data-goto="community">👥 Community</button>
        </div>
      </div>
    </div>
    <div class="section-h">✨ Effects <span class="line"></span></div>
    <div class="grid cards">
      ${fx.map(e => `<div class="card"><h3>${esc(e.name)} ${e.free ? '<span class="tag free">FREE</span>' : '<span class="tag prem">PREMIUM</span>'}</h3><div class="sub">${esc(e.desc || "")}</div></div>`).join("")}
    </div>
    <div class="section-h">💎 Pricing <span class="line"></span></div>
    <div class="grid pricing">
      ${PLANS.map(p => `<div class="card plan${p.best ? " best" : ""}">
        ${p.best ? '<div class="plan-best">🔥 BEST VALUE</div>' : ""}
        <div class="plan-tag">${esc(p.tag)}</div>
        <h3>${esc(p.name)}</h3>
        <div class="plan-price">${esc(p.price)} <small>${esc(p.per)}</small></div>
        ${p.save ? `<div class="plan-save">${esc(p.save)}</div>` : ""}
        <ul class="plan-list">${p.desc.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
        <button class="btn ${p.best ? "primary" : ""} plan-btn" data-plan="${p.id}">${u && u.plan === p.id ? "Current plan ✓" : "Get " + esc(p.name)}</button>
      </div>`).join("")}
    </div>
    <p class="sub" style="text-align:center;margin:14px 0 0">Floater Edit SFX - by <b>RTBRT STUDIOS</b> · Standalone Windows audio editor, sound-effects studio and browser-based companion platform.</p>`;
  $$("#pageHome [data-goto]").forEach(b => b.onclick = () => showView(b.dataset.goto));
  $$("#pageHome [data-plan]").forEach(b => b.onclick = () => choosePlan(b.dataset.plan));
}
function choosePlan(planId) {
  const plan = PLANS.find(p => p.id === planId);
  const u = currentUser();
  if (!u) { openLogin(); return; }
  if (u.plan === planId) { toast("You are already on the " + plan.name + " plan."); return; }
  openModal(`<h3>${esc(plan.name)} <span style="color:var(--gold)">${esc(plan.price)} ${esc(plan.per)}</span></h3>
    <p class="sub" style="margin:0 0 8px">${esc(plan.desc[0])}</p>
    <p class="sub">Activating gives you the <b>${esc(plan.badge)}</b> badge and <b>${esc(plan.rank)}</b> rank. This demo activates instantly - no payment is processed.</p>
    <div class="row"><button class="btn" id="planNo">Cancel</button><button class="btn primary" id="planYes">Activate ${esc(plan.name)}</button></div>`, () => {
    $("#planNo").onclick = closeModal;
    $("#planYes").onclick = () => {
      u.plan = planId;
      if (u.role !== "admin") { u.badge = plan.badge; u.rank = plan.rank; }
      saveDB(); closeModal(); refreshChip(); renderHome();
      toast("Welcome to " + plan.name + "! Badge: " + plan.badge);
    };
  });
}

/* ---------- studio ---------- */
function renderStudioBar() {
  const u = currentUser();
  const left = quotaLeft(u);
  $("#studioBar").innerHTML = `
    <button class="btn small" id="studioHomeBtn">🏠 Home</button>
    <span>${u ? "Signed in as <b>" + esc(u.username) + "</b>" : "Browsing as <b>Guest</b> <button class=\"btn small\" id=\"studioSignIn\">Sign in</button>"}</span>
    <span>·</span>
    <span class="quota" id="studioQuota">${u && u.role === "admin" ? "Admin - unlimited effects" : "Premium effect uses left: " + left + " / " + PREMIUM_LIMIT}</span>
    <span>·</span>
    <span>Project save: <b>${canSaveProject(u) ? "✓" : "✗"}</b> · Open: <b>${canOpenProject(u) ? "✓" : "✗"}</b></span>
    <span>·</span>
    <span>Free effects: Reverb, Reverse, Pitch Shift, Normalize, Fade, Chorus, Flanger, Radio Slapback, Delay Slapback</span>`;
  const si = $("#studioSignIn"); if (si) si.onclick = openLogin;
  const hb = $("#studioHomeBtn"); if (hb) hb.onclick = () => showView("home");
}
window.addEventListener("message", e => {
  const d = e.data;
  if (!d || typeof d !== "object") return;
  if (d.type === "fes-quota") { db = loadDB(); const el = $("#studioQuota"); if (el) { const u = currentUser(); el.textContent = u.role === "admin" ? "Admin - unlimited effects" : "Premium effect uses left: " + quotaLeft(u) + " / " + PREMIUM_LIMIT; } }
  if (d.type === "fes-export") { db = loadDB(); }
});

/* ---------- media helpers ---------- */
function readFile(file, maxBytes) {
  return new Promise((res, rej) => {
    if (!file) return res(null);
    if (file.size > maxBytes) return rej(new Error("File too large (max " + Math.round(maxBytes / 1024) + " KB)."));
    const r = new FileReader();
    r.onload = () => res({ name: file.name, type: file.type || "", data: r.result });
    r.onerror = () => rej(new Error("Could not read the file."));
    r.readAsDataURL(file);
  });
}
function mediaHTML(m, cls) {
  if (!m) return "";
  if ((m.type || "").startsWith("image")) return `<img src="${m.data}" alt="${esc(m.name)}" class="${cls || ''}" data-zoom="1">`;
  if ((m.type || "").startsWith("audio")) return `<audio controls src="${m.data}"></audio>`;
  return `<a href="${m.data}" download="${esc(m.name)}">📎 ${esc(m.name)}</a>`;
}
function bindZoom(root) { (root || document).querySelectorAll('img[data-zoom]').forEach(img => img.onclick = () => { $("#lightboxImg").src = img.src; $("#lightbox").classList.remove("hidden"); }); }

/* ---------- composer ---------- */
function composerHTML(id, placeholder, withAttach) {
  return `<div class="composer">
    <textarea id="${id}-text" placeholder="${esc(placeholder)}"></textarea>
    <div class="row">
      ${withAttach ? `<label class="btn small filebtn">📷 Image<input type="file" id="${id}-img" accept="image/*"></label>
      <label class="btn small filebtn">🎵 Audio<input type="file" id="${id}-aud" accept="audio/*"></label>` : ""}
      <span class="attach-preview grow" id="${id}-att"></span>
      <button class="btn primary small" id="${id}-send">Send</button>
    </div>
  </div>`;
}
function bindComposer(id, onSend, withAttach) {
  let att = null;
  const attEl = $(`#${id}-att`);
  const showAtt = () => { attEl.innerHTML = att ? (att.type.startsWith("image") ? `<img src="${att.data}"> ${esc(att.name)}` : `🎵 ${esc(att.name)}`) : ""; };
  if (withAttach) {
    const onPick = async input => {
      try { att = input.files[0] ? await readFile(input.files[0], input.accept === "image/*" ? 900 * 1024 : 1500 * 1024) : null; showAtt(); }
      catch (e) { toast(e.message); input.value = ""; }
    };
    $(`#${id}-img`).onchange = e => onPick(e.target);
    $(`#${id}-aud`).onchange = e => onPick(e.target);
  }
  const send = async () => {
    const text = $(`#${id}-text`).value.trim();
    if (!text && !att) return;
    await onSend(text, att);
    $(`#${id}-text`).value = ""; att = null; showAtt();
  };
  $(`#${id}-send`).onclick = send;
  $(`#${id}-text`).addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(); });
}

/* ---------- community ---------- */
let communityTab = "feed";
function renderCommunity(tab) {
  communityTab = tab || communityTab;
  const u = currentUser();
  const users = db.users;
  let body = "";
  if (communityTab === "feed") {
    body = composerHTML("newpost", "Share something with the community…", true) +
      `<div id="feedList">${db.posts.slice().reverse().map(postHTML).join("") || '<p class="sub">No posts yet - be the first!</p>'}</div>`;
  } else if (communityTab === "chat") {
    body = `<div class="chatbox"><div class="chatlog" id="chatLog">${db.chat.slice(-100).map(m => chatHTML(m, u)).join("")}</div>
      <div class="chatinput">
        <input type="text" id="chatText" placeholder="Message everyone…">
        <label class="btn small filebtn">📎<input type="file" id="chatFile" accept="image/*,audio/*"></label>
        <button class="btn primary small" id="chatSend">Send</button>
      </div></div>`;
  } else {
    body = `<div class="grid cards">${users.map(x => userCardHTML(x)).join("")}</div>`;
  }
  $("#pageCommunity").innerHTML = `
    <div class="section-h">👥 Community <span class="line"></span></div>
    <div class="tabs">
      <button data-ctab="feed" class="${communityTab === "feed" ? "active" : ""}">📝 Feed</button>
      <button data-ctab="chat" class="${communityTab === "chat" ? "active" : ""}">💬 Public chat</button>
      <button data-ctab="users" class="${communityTab === "users" ? "active" : ""}">👤 Users (${users.length})</button>
    </div>
    ${body}`;
  $$("#pageCommunity [data-ctab]").forEach(b => b.onclick = () => renderCommunity(b.dataset.ctab));
  if (communityTab === "feed") {
    bindComposer("newpost", async (text, media) => {
      db.posts.push({ id: uid("p"), userId: u.id, text, media, at: Date.now() });
      saveDB(); renderCommunity("feed");
    }, true);
    bindZoom($("#feedList"));
  }
  if (communityTab === "chat") {
    let att = null;
    $("#chatFile").onchange = async e => { try { att = e.target.files[0] ? await readFile(e.target.files[0], 1500 * 1024) : null; } catch (err) { toast(err.message); } };
    const send = () => {
      const text = $("#chatText").value.trim(); if (!text && !att) return;
      db.chat.push({ id: uid("c"), userId: u.id, text, media: att, at: Date.now() });
      saveDB(); renderCommunity("chat");
    };
    $("#chatSend").onclick = send;
    $("#chatText").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    const log = $("#chatLog"); if (log) log.scrollTop = log.scrollHeight;
    bindZoom($("#chatLog"));
  }
  if (communityTab === "users") {
    $("#pageCommunity .grid").querySelectorAll("[data-pm]").forEach(b => b.onclick = () => openPM(b.dataset.pm));
    $("#pageCommunity .grid").querySelectorAll("[data-profile]").forEach(b => b.onclick = () => { showView("profile"); setProfileUser(b.dataset.profile); });
  }
}
function postHTML(p) {
  const u = userById(p.userId) || { username: "(deleted)" };
  const mine = currentUser() && currentUser().id === p.userId;
  return `<div class="post">
    <img class="avatar" src="${avatarOf(u)}" data-profile="${u.id || ''}" alt="">
    <div class="body">
      <div class="who"><b>${esc(u.username)}</b><span class="badge">${esc(u.badge || (u.role || "user").toUpperCase())}</span><span class="when">${fmtAgo(p.at)}</span>
        ${mine ? `<button class="btn small danger" data-delpost="${p.id}" style="margin-left:auto">✕</button>` : ""}</div>
      ${p.text ? `<div class="text">${esc(p.text)}</div>` : ""}
      ${p.media ? `<div class="media">${mediaHTML(p.media)}</div>` : ""}
    </div></div>`;
}
function chatHTML(m, me) {
  const u = userById(m.userId) || { username: "(deleted)" };
  const mine = me && me.id === m.userId;
  return `<div class="msg${mine ? " me" : ""}"><div class="mwho">${esc(u.username)}</div>
    ${m.text ? `<div class="mtext">${esc(m.text)}</div>` : ""}${mediaHTML(m.media)}
    <div class="mwhen">${fmtWhen(m.at)}</div></div>`;
}
function userCardHTML(x) {
  return `<div class="card"><h3>${esc(x.username)} <span class="badge${x.role === "admin" ? " admin" : ""}">${esc(x.badge || x.role.toUpperCase())}</span></h3>
    <div class="sub">${esc(x.bio || "")}</div>
    <div class="sub" style="margin-top:6px">Rank: <b>${esc(x.rank || "Rookie")}</b> · Joined ${new Date(x.createdAt || Date.now()).toLocaleDateString()}</div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn small" data-profile="${x.id}">Profile</button>
      ${currentUser().id !== x.id ? `<button class="btn small primary" data-pm="${x.id}">Message</button>` : ""}
    </div></div>`;
}

/* ---------- messages ---------- */
let pmWith = null;
function pmPartners() {
  const me = currentUser();
  const ids = new Map();
  db.pms.filter(m => m.from === me.id || m.to === me.id).forEach(m => {
    const other = m.from === me.id ? m.to : m.from;
    const last = m.at, cur = ids.get(other);
    if (!cur || last > cur.at) ids.set(other, { id: other, at: last, last: m.text || (m.media ? "📎 attachment" : "") });
  });
  return [...ids.values()].sort((a, b) => b.at - a.at);
}
function renderMessages() {
  const me = currentUser();
  const partners = pmPartners();
  const thread = pmWith ? db.pms.filter(m => (m.from === me.id && m.to === pmWith) || (m.from === pmWith && m.to === me.id)) : [];
  const other = userById(pmWith);
  $("#pageMessages").innerHTML = `
    <div class="section-h">✉️ Messages <span class="line"></span></div>
    <div class="pm-layout">
      <div class="card">
        <div class="searchrow"><input id="pmSearch" placeholder="🔎 Search users…"></div>
        <div id="pmSearchRes"></div>
        <div class="pm-convo" id="pmConvo">
          ${partners.length ? partners.map(p => { const u = userById(p.id) || { username: "?" }; return `<div class="pm-item${p.id === pmWith ? " active" : ""}" data-open="${p.id}"><div class="nm">${esc(u.username)}</div><div class="pv">${esc(p.last)}</div></div>`; }).join("") : '<p class="sub">No conversations yet - search a user above.</p>'}
        </div>
      </div>
      <div class="chatbox" id="pmBox">
        ${other ? `<div class="pm-head"><img src="${avatarOf(other)}" style="width:26px;height:26px;border-radius:50%"> ${esc(other.username)} <span class="badge" style="margin-left:auto">${esc(other.badge || other.role.toUpperCase())}</span></div>` : ""}
        <div class="chatlog" id="pmLog">${other ? thread.map(m => pmHTML(m, me)).join("") : '<p class="sub" style="padding:10px">Select a conversation or search for a user.</p>'}</div>
        ${other ? `<div class="chatinput"><input type="text" id="pmText" placeholder="Private message ${esc(other.username)}…"><label class="btn small filebtn">📎<input type="file" id="pmFile" accept="image/*,audio/*"></label><button class="btn primary small" id="pmSend">Send</button></div>` : ""}
      </div>
    </div>`;
  $("#pmSearch").oninput = e => {
    const q = e.target.value.toLowerCase().trim();
    const res = q ? db.users.filter(x => x.username.toLowerCase().includes(q) && x.id !== me.id) : [];
    $("#pmSearchRes").innerHTML = res.map(x => `<div class="userrow" data-open="${x.id}"><img src="${avatarOf(x)}"><div><div class="nm">${esc(x.username)}</div><div class="rl">${esc(x.badge || x.role)}</div></div></div>`).join("");
    $$("#pmSearchRes [data-open]").forEach(el => el.onclick = () => openPM(el.dataset.open));
  };
  $$("#pmConvo [data-open]").forEach(el => el.onclick = () => openPM(el.dataset.open));
  if (other) {
    let att = null;
    $("#pmFile").onchange = async e => { try { att = e.target.files[0] ? await readFile(e.target.files[0], 1500 * 1024) : null; } catch (err) { toast(err.message); } };
    const send = () => {
      const text = $("#pmText").value.trim(); if (!text && !att) return;
      db.pms.push({ id: uid("m"), from: me.id, to: other.id, text, media: att, at: Date.now(), read: false });
      saveDB(); renderMessages();
    };
    $("#pmSend").onclick = send;
    $("#pmText").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    const log = $("#pmLog"); if (log) log.scrollTop = log.scrollHeight;
    bindZoom($("#pmLog"));
  }
}
function pmHTML(m, me) {
  return `<div class="msg${m.from === me.id ? " me" : ""}"><div class="mwho">${m.from === me.id ? "You" : esc((userById(m.from) || {}).username || "?")}</div>
    ${m.text ? `<div class="mtext">${esc(m.text)}</div>` : ""}${mediaHTML(m.media)}<div class="mwhen">${fmtWhen(m.at)}</div></div>`;
}
function openPM(id) { pmWith = id; showView("messages"); }

/* ---------- profile ---------- */
let profileUserId = null;
function setProfileUser(id) { profileUserId = id; renderProfile(id); }
function renderProfile(id) {
  const me = currentUser();
  const u = userById(id || profileUserId || me.id) || me;
  profileUserId = u.id;
  const mine = u.id === me.id;
  const posts = db.posts.filter(p => p.userId === u.id).slice().reverse();
  $("#pageProfile").innerHTML = `
    <div class="section-h">👤 Profile <span class="line"></span></div>
    <div class="card">
      <div class="profile-head">
        <img id="profAvatar" src="${avatarOf(u)}" alt="">
        <div>
          <h2>${esc(u.username)} <span class="badge${u.role === "admin" ? " admin" : ""}">${esc(u.badge || u.role.toUpperCase())}</span> ${planOf(u) ? `<span class="tag prem">${esc(planOf(u).name)}</span>` : '<span class="tag">Free</span>'}</h2>
          <div class="meta">Rank: <b>${esc(u.rank || "Rookie")}</b> · Role: ${esc(u.role)} · Joined ${new Date(u.createdAt || Date.now()).toLocaleDateString()}</div>
          <div class="meta">${esc(u.bio || "")}</div>
          ${mine ? `<div class="avatar-edit"><label class="btn small filebtn">🖼 Change photo<input type="file" id="avatarFile" accept="image/*"></label><button class="btn small" id="saveBioBtn">Edit bio</button></div>` : ""}
        </div>
        ${!mine ? `<button class="btn small primary" data-pm2="${u.id}">Message</button>` : ""}
      </div>
    </div>
    ${mine ? `<div class="section-h">📝 Your posts <span class="line"></span></div>` + composerHTML("myPost", "Post on your profile…", true) : ""}
    <div class="section-h">📝 ${mine ? "" : esc(u.username) + "'s"} posts <span class="line"></span></div>
    <div id="profFeed">${posts.map(postHTML).join("") || '<p class="sub">No posts yet.</p>'}</div>`;
  if (!mine) { const b = $("#pageProfile [data-pm2]"); if (b) b.onclick = () => openPM(u.id); }
  if (mine) {
    $("#avatarFile").onchange = async e => {
      try { const f = await readFile(e.target.files[0], 900 * 1024); if (f) { u.avatar = f.data; saveDB(); renderProfile(u.id); enterApp(); } } catch (err) { toast(err.message); }
    };
    $("#saveBioBtn").onclick = () => {
      const v = promptModal("Your bio", "About you…", u.bio || "").then(t => { if (t !== null) { u.bio = t; saveDB(); renderProfile(u.id); } });
    };
    bindComposer("myPost", async (text, media) => {
      db.posts.push({ id: uid("p"), userId: u.id, text, media, at: Date.now() });
      saveDB(); renderProfile(u.id);
    }, true);
  }
  bindZoom($("#profFeed"));
}

/* ---------- admin ---------- */
function renderAdmin() {
  const me = currentUser();
  if (!me || me.role !== "admin") { $("#pageAdmin").innerHTML = '<p class="sub">Admins only.</p>'; return; }
  const exportsList = db.exports.slice().reverse();
  $("#pageAdmin").innerHTML = `
    <div class="section-h">🛡 Admin Panel <span class="line"></span></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:12px">
      <div class="card stat"><span class="n">${db.users.length}</span><span class="l">Users</span></div>
      <div class="card stat"><span class="n">${db.posts.length}</span><span class="l">Posts</span></div>
      <div class="card stat"><span class="n">${db.chat.length}</span><span class="l">Chat messages</span></div>
      <div class="card stat"><span class="n">${db.pms.length}</span><span class="l">Private messages</span></div>
      <div class="card stat"><span class="n">${exportsList.length}</span><span class="l">Sample exports</span></div>
    </div>
    <div class="tabs">
      <button data-atab="users" class="active">👥 Users</button>
      <button data-atab="exports">📦 Sample exports</button>
      <button data-atab="effects">🎛 Effects</button>
      <button data-atab="posts">📝 Posts &amp; chat</button>
    </div>
    <div id="adminBody"></div>`;
  $$("#pageAdmin [data-atab]").forEach(b => b.onclick = () => { $$("#pageAdmin [data-atab]").forEach(x => x.classList.toggle("active", x === b)); renderAdminTab(b.dataset.atab); });
  renderAdminTab("users");
}
function renderAdminTab(tab) {
  const body = $("#adminBody");
  if (tab === "users") {
    body.innerHTML = `
      <div class="card">
        <h3>Create account</h3>
        <div class="inline-form">
          <input id="nuName" placeholder="username">
          <input id="nuEmail" placeholder="email">
          <input id="nuPass" placeholder="password">
          <select id="nuRole"><option value="user">user</option><option value="admin">admin</option></select>
          <input id="nuBadge" placeholder="badge (e.g. VIP)">
          <input id="nuRank" placeholder="rank">
          <select id="nuPlan"><option value="">No plan</option>${PLANS.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select>
          <button class="btn primary" id="nuAdd">Create user</button>
        </div>
      </div>
      <div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>User</th><th>Role</th><th>Badge</th><th>Rank</th><th>Premium uses</th><th>Actions</th></tr></thead><tbody>
      ${db.users.map(u => `<tr>
        <td><img src="${avatarOf(u)}">${esc(u.username)}${u.email ? `<div style="font-size:10.5px;color:var(--dim2);margin-left:30px">${esc(u.email)}</div>` : ""}</td>
        <td>${esc(u.role)}</td><td>${esc(u.badge || "")}</td><td>${esc(u.rank || "")}</td>
        <td>${u.premiumUses || 0} / ${u.role === "admin" ? "∞" : PREMIUM_LIMIT}</td>
        <td>
          <button class="btn small" data-aedit="${u.id}">Edit</button>
          <button class="btn small" data-areset="${u.id}">Reset uses</button>
          ${u.id !== currentUser().id ? `<button class="btn small danger" data-adel="${u.id}">Delete</button>` : ""}
        </td></tr>`).join("")}
      </tbody></table></div>`;
    $("#nuAdd").onclick = () => {
      const name = $("#nuName").value.trim(), pass = $("#nuPass").value.trim();
      if (!name || !pass) return toast("Username and password are required.");
      if (userByName(name)) return toast("That username already exists.");
      const planId = $("#nuPlan").value;
      const plan = PLANS.find(p => p.id === planId) || null;
      db.users.push({ id: uid("u-"), username: name, email: $("#nuEmail").value.trim(), password: pass, role: $("#nuRole").value, avatar: "", badge: $("#nuBadge").value.trim().toUpperCase() || (plan ? plan.badge : ""), rank: $("#nuRank").value.trim() || (plan ? plan.rank : ""), plan: planId, bio: "", createdAt: Date.now(), premiumUses: 0 });
      saveDB(); renderAdmin(); renderAdminTab("users");
    };
    $$("#adminBody [data-adel]").forEach(b => b.onclick = () => { if (confirmModal("Delete this user and all their posts?")) { const id = b.dataset.adel; db.users = db.users.filter(u => u.id !== id); db.posts = db.posts.filter(p => p.userId !== id); db.pms = db.pms.filter(m => m.from !== id && m.to !== id); saveDB(); renderAdmin(); renderAdminTab("users"); } });
    $$("#adminBody [data-areset]").forEach(b => b.onclick = () => { const u = userById(b.dataset.areset); u.premiumUses = 0; saveDB(); renderAdminTab("users"); });
    $$("#adminBody [data-aedit]").forEach(b => b.onclick = () => editUser(userById(b.dataset.aedit)));
  }
  if (tab === "exports") {
    body.innerHTML = `<div class="table-wrap"><table class="tbl"><thead><tr><th>When</th><th>User</th><th>File</th><th>Format</th></tr></thead><tbody>
      ${db.exports.slice().reverse().map(x => `<tr><td>${fmtWhen(x.at)}</td><td>${esc((userById(x.userId) || {}).username || "?")}</td><td>${esc(x.name)}</td><td>${esc(x.fmt || "")}</td></tr>`).join("") || '<tr><td colspan="4">No exports logged yet - export a sample from the Studio.</td></tr>'}
    </tbody></table></div>`;
  }
  if (tab === "effects") {
    body.innerHTML = `<div class="grid cards">${db.effects.map((e, i) => `<div class="card"><h3>${esc(e.name)} ${e.free ? '<span class="tag free">FREE</span>' : '<span class="tag prem">PREMIUM</span>'}</h3>
      <div class="sub" style="margin-bottom:8px">${esc(e.desc || "")}</div>
      <input data-fxname="${i}" value="${esc(e.name)}" style="width:100%;margin-bottom:6px">
      <input data-fxdesc="${i}" value="${esc(e.desc || "")}" style="width:100%;margin-bottom:6px">
      <label class="sub"><input type="checkbox" data-fxfree="${i}" ${e.free ? "checked" : ""}> Free to use</label>
      <button class="btn small primary" data-fxsave="${i}" style="margin-top:6px">Save</button></div>`).join("")}</div>`;
    $$("#adminBody [data-fxsave]").forEach(b => b.onclick = () => {
      const i = +b.dataset.fxsave;
      db.effects[i].name = $(`[data-fxname="${i}"]`).value.trim() || db.effects[i].name;
      db.effects[i].desc = $(`[data-fxdesc="${i}"]`).value.trim();
      db.effects[i].free = $(`[data-fxfree="${i}"]`).checked;
      saveDB(); renderAdminTab("effects");
    });
  }
  if (tab === "posts") {
    body.innerHTML = `<div class="card"><h3>Public chat</h3><div style="max-height:300px;overflow:auto">${db.chat.map(m => `<div class="post"><img class="avatar" src="${avatarOf(userById(m.userId) || {})}"><div class="body"><div class="who"><b>${esc((userById(m.userId) || {}).username || "?")}</b><span class="when">${fmtWhen(m.at)}</span></div><div class="text">${esc(m.text)}</div></div></div>`).join("")}</div></div>`;
  }
}
function editUser(u) {
  if (!u) return;
  openModal(`<h3>Edit ${esc(u.username)}</h3>
    <label>Badge<input id="euBadge" value="${esc(u.badge || "")}"></label>
    <label>Rank<input id="euRank" value="${esc(u.rank || "")}"></label>
    <label>Role<select id="euRole"><option value="user" ${u.role === "user" ? "selected" : ""}>user</option><option value="admin" ${u.role === "admin" ? "selected" : ""}>admin</option></select></label>
    <label>New password (leave empty to keep)<input id="euPass" type="password"></label>
    <label>Plan<select id="euPlan"><option value="">No plan</option>${PLANS.map(p => `<option value="${p.id}" ${u.plan === p.id ? "selected" : ""}>${esc(p.name)} - ${esc(p.badge)}</option>`).join("")}</select></label>
    <div class="row"><button class="btn" id="euCancel">Cancel</button><button class="btn primary" id="euSave">Save</button></div>`,
    () => {
      $("#euCancel").onclick = closeModal;
      $("#euSave").onclick = () => {
        u.badge = $("#euBadge").value.trim().toUpperCase();
        u.rank = $("#euRank").value.trim();
        u.role = $("#euRole").value;
        u.plan = $("#euPlan").value;
        const p = $("#euPass").value.trim(); if (p) u.password = p;
        saveDB(); closeModal(); renderAdmin(); renderAdminTab("users");
      };
    });
}

/* ---------- in-app dialogs (never the browser's own prompt) ---------- */
function openModal(html, after) {
  $("#modalRoot").innerHTML = `<div class="modal-bg" id="modalBg"><div class="modal"><button class="modal-x" id="modalX" title="Close">✕</button>${html}</div></div>`;
  $("#modalBg").addEventListener("pointerdown", e => { if (e.target.id === "modalBg") closeModal(); });
  $("#modalX").onclick = closeModal;
  if (after) after();
}
function closeModal() { $("#modalRoot").innerHTML = ""; }
function confirmModal(msg, okText) {
  return new Promise(res => {
    openModal(`<h3>Are you sure?</h3><p class="sub" style="white-space:pre-line">${esc(msg)}</p>
      <div class="row"><button class="btn" id="cmNo">Cancel</button><button class="btn primary" id="cmYes">${esc(okText || "OK")}</button></div>`,
      () => { $("#cmNo").onclick = () => { closeModal(); res(false); }; $("#cmYes").onclick = () => { closeModal(); res(true); }; });
  });
}
function promptModal(title, placeholder, value) {
  return new Promise(res => {
    openModal(`<h3>${esc(title)}</h3><input id="pmInput" placeholder="${esc(placeholder || "")}" value="${esc(value || "")}" style="width:100%">
      <div class="row"><button class="btn" id="pmNo">Cancel</button><button class="btn primary" id="pmYes">OK</button></div>`,
      () => {
        const inp = $("#pmInput"); inp.focus(); inp.select();
        const done = ok => { const v = ok ? inp.value : null; closeModal(); res(v); };
        $("#pmNo").onclick = () => done(false); $("#pmYes").onclick = () => done(true);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") done(true); });
      });
  });
}
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3400);
}
/* error message shakes every time (re-triggered on repeated errors) */
function showErr(msg) {
  const el = $("#loginMsg");
  if (!el) return;
  el.textContent = msg || "";
  el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
}
function shakeModal() {
  const m = document.querySelector(".modal") || document.querySelector(".login-card");
  if (!m) return;
  m.classList.remove("shake"); void m.offsetWidth; m.classList.add("shake");
}

/* ---------- sign-up with email verification code ---------- */
const MAIL_WEBHOOK = "https://script.google.com/macros/s/AKfycbwcDZuyb0A7VxgI2rYKGOxImZ8ejdOKOqhQ6PzqZsZJV8BKs-9HZbcx_mKm_Hu4bGb1Bg/exec";
let pendingSignup = null;
function openSignup() {
  openModal(`<h3>Create account</h3>
    <label>Username<input id="suName" autocomplete="off"></label>
    <label>Email address<input id="suEmail" type="email" autocomplete="off"></label>
    <label>Password<span class="pwrow"><input id="suPass" type="password"><button type="button" class="pwshow" data-pw="suPass" title="Show / hide password">👁</button></span></label>
    <div id="suStep1" class="row"><button class="btn" id="suCancel">Cancel</button><button class="btn primary" id="suSend">Send verification code</button></div>
    <div id="suStep2" style="display:none">
      <label>Verification code (6 digits)<input id="suCode" maxlength="6" inputmode="numeric" autocomplete="one-time-code"></label>
      <p class="sub" id="suCodeNote"></p>
      <div class="row" style="justify-content:space-between"><button class="btn small" id="suResend">Resend code</button><button class="btn primary" id="suCreate">Verify &amp; create account</button></div>
    </div>`);
  $("#suCancel").onclick = closeModal;
  /* send (or resend) the 6-digit code by email */
  const sendCode = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (pendingSignup) { pendingSignup.code = code; pendingSignup.at = Date.now(); }
    try { fetch(MAIL_WEBHOOK + "?action=signup_code&email=" + encodeURIComponent(pendingSignup.email) + "&code=" + code, { mode: "no-cors" }); } catch (e) { }
    return code;
  };
  { /* Enter submits each step */
    ["suName", "suEmail", "suPass"].forEach(id => $("#" + id).addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#suSend").click(); } }));
    $("#suCode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#suCreate").click(); } });
  }
  { /* resend with a 30s cooldown so nobody spams the mailbox */
    let resendCD = 0, resendIv = null;
    const startCD = () => {
      const btn = $("#suResend"); if (!btn) return;
      resendCD = 30;
      clearInterval(resendIv);
      resendIv = setInterval(() => {
        if (!document.body.contains(btn)) { clearInterval(resendIv); return; }
        resendCD--;
        if (resendCD <= 0) { clearInterval(resendIv); btn.textContent = "Resend code"; btn.disabled = false; }
        else { btn.textContent = "Resend in " + resendCD + "s"; btn.disabled = true; }
      }, 1000);
      btn.textContent = "Resend in 30s"; btn.disabled = true;
    };
    $("#suSend").onclick = () => {
      const name = $("#suName").value.trim(), email = $("#suEmail").value.trim(), pass = $("#suPass").value;
      if (!name || !email || !pass) { toast("Fill username, email and password first."); shakeModal(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("Enter a valid email address."); shakeModal(); return; }
      if (userByName(name)) { toast("That username already exists."); shakeModal(); return; }
      pendingSignup = { name, email, pass, code: "", at: Date.now() };
      sendCode();
      $("#suStep1").style.display = "none";
      $("#suStep2").style.display = "";
      $("#suCodeNote").innerHTML = "A 6-digit code was sent to <b>" + esc(email) + "</b> (check spam too).";
      $("#suCode").focus();
      startCD();
    };
    $("#suResend").onclick = () => {
      if (!pendingSignup) { toast("Request a code first."); return; }
      if (resendCD > 0) { toast("Please wait " + resendCD + "s before resending."); return; }
      sendCode();
      toast("New verification code sent to " + pendingSignup.email);
      startCD();
    };
  }
  $("#suCreate").onclick = () => {
    if (!pendingSignup) { toast("Request a code first."); return; }
    if ($("#suCode").value.trim() !== pendingSignup.code) { toast("Wrong code - check your email and try again."); shakeModal(); return; }
    const u = { id: uid("u-"), username: pendingSignup.name, email: pendingSignup.email, password: pendingSignup.pass, role: "user", avatar: "", badge: "", rank: "", bio: "", createdAt: Date.now(), premiumUses: 0 };
    db.users.push(u); saveDB();
    pendingSignup = null; closeModal();
    setSession(u.id); enterApp();
    toast("Welcome, " + u.username + "! Your account is ready.");
  };
}

/* ---------- boot ---------- */
function boot() {
  $("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const err = login($("#loginUser").value, $("#loginPass").value);
    if (err) { showErr(err); return; }
    $("#loginMsg").textContent = ""; $("#loginPass").value = "";
    enterApp();
    const active = $(".page.active");
    if (active && active.dataset.page === "studio") renderStudioBar();
  });
  $("#loginCancel").onclick = closeLogin;
  $("#loginClose").onclick = closeLogin;
  $("#loginSignup").onclick = () => { closeLogin(); openSignup(); };
  { const lu = $("#loginUser"); if (lu && !lu.value) { try { lu.value = localStorage.getItem("fes-last-user") || ""; } catch (e) { } } }
  $("#btnLogout").onclick = logout;
  $$("#mainNav button").forEach(b => b.onclick = () => showView(b.dataset.view));
  $("#lightboxClose").onclick = () => $("#lightbox").classList.add("hidden");
  /* show / hide password toggles (any .pwshow button) */
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".pwshow");
    if (!b) return;
    const inp = $("#" + b.dataset.pw);
    if (!inp) return;
    inp.type = inp.type === "password" ? "text" : "password";
    b.textContent = inp.type === "password" ? "👁" : "🙈";
  });
  $("#lightbox").onclick = e => { if (e.target.id === "lightbox") $("#lightbox").classList.add("hidden"); };
  refreshChip();
  showView("studio"); /* the workspace opens instantly - the landing page is one click away */
  { /* portrait prompt: try to lock landscape, or let the user continue */
    const rot = $("#rotateOverlay");
    if (rot) {
      $("#rotSkip").onclick = () => rot.classList.add("dismissed");
      $("#rotLock").onclick = async () => {
        try {
          if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
          if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape");
        } catch (e) { toast("This browser can't lock the orientation - rotate your device manually."); }
        rot.classList.add("dismissed");
      };
    }
  }
  // keep the open pages fresh when another tab (or the studio) writes to the shared DB
  window.addEventListener("storage", e => {
    if (e.key !== DB_KEY) return;
    db = loadDB();
    const active = $(".page.active");
    if (active) showView(active.dataset.page);
  });
}
document.addEventListener("DOMContentLoaded", boot);
