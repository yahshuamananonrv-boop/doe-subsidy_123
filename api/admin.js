// Administrator actions: create / edit / activate / deactivate users, invite and reset links, sites.
// Runs on Vercel's server. The service-role key never reaches the browser.
// Every call re-checks that the caller is signed in AND is an active Administrator / HR admin.

const TABS = ["dashboard", "upload", "mapping", "recon", "disc", "recv", "reports", "settings"];
const ROLES = ["admin", "hr_admin", "site_focal"];
// HR Administrator works across all sites but only on operational tabs (no settings, no receivables).
const HR_TABS = ["dashboard", "upload", "mapping", "recon", "disc", "reports"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cfg() {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) throw httpErr(500, "Server is not configured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing in Vercel.");
  if (/[^\x21-\x7e]/.test(key)) throw httpErr(500, "SUPABASE_SERVICE_ROLE_KEY in Vercel contains hidden or invalid characters (for example the \u2022 dots of a masked key). Copy the full secret key from Supabase again.");
  return { url, key };
}
function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }

async function sb(path, opts) {
  const { url, key } = cfg();
  opts = opts || {};
  const r = await fetch(url + path, {
    method: opts.method || "GET",
    headers: Object.assign({ apikey: key, "Content-Type": "application/json" }, /^eyJ/.test(key) ? { Authorization: "Bearer " + key } : {}, opts.headers || {}),
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!r.ok) {
    const msg = (data && (data.msg || data.message || data.error_description || data.error)) || ("HTTP " + r.status);
    throw httpErr(r.status >= 500 ? 502 : 400, String(msg));
  }
  return data;
}

async function caller(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) throw httpErr(401, "Not signed in.");
  const { url, key } = cfg();
  const r = await fetch(url + "/auth/v1/user", { headers: { apikey: key, Authorization: "Bearer " + token } });
  if (!r.ok) throw httpErr(401, "Your session has expired. Please sign in again.");
  const user = await r.json();
  const rows = await sb("/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) + "&select=*");
  const p = rows && rows[0];
  if (!p || !p.active || p.role !== "admin") throw httpErr(403, "Only an active System Administrator can do this.");
  return p;
}

async function log(by, action, details, ref) {
  try {
    await sb("/rest/v1/activity_log", {
      method: "POST", headers: { Prefer: "return=minimal" },
      body: { user_id: by.id, user_email: by.email, user_name: by.full_name, role: by.role, site: by.site, action, details: String(details).slice(0, 4000), ref: ref || "" }
    });
  } catch (e) { /* logging must not block the action */ }
}

async function sitesList() { return sb("/rest/v1/sites?select=*&order=name"); }

async function cleanProfile(b, isNew) {
  const out = {};
  if (b.full_name !== undefined) { out.full_name = String(b.full_name || "").trim().slice(0, 120); if (!out.full_name) throw httpErr(400, "Name is required."); }
  if (b.role !== undefined) { if (!ROLES.includes(b.role)) throw httpErr(400, "Unknown role."); out.role = b.role; }
  if (b.site !== undefined) out.site = b.site ? String(b.site) : null;
  if (b.tabs !== undefined) {
    if (!Array.isArray(b.tabs)) throw httpErr(400, "Tabs must be a list.");
    out.tabs = Array.from(new Set(b.tabs.filter((t) => TABS.includes(t))));
  }
  const role = out.role;
  if (role && role !== "site_focal") out.site = null;
  if (role === "hr_admin" && out.tabs) out.tabs = out.tabs.filter((t) => HR_TABS.includes(t));
  if (role === "admin") out.tabs = [];
  if (role === "site_focal" || (isNew && !role)) {
    if (!out.site) throw httpErr(400, "A Site Focal must be assigned to a site.");
  }
  if (out.site) {
    const s = await sb("/rest/v1/sites?code=eq." + encodeURIComponent(out.site) + "&select=code,active");
    if (!s.length || !s[0].active) throw httpErr(400, "Unknown or inactive site: " + out.site);
  }
  return out;
}

function redirectTo(req) {
  const env = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (env) return env + "/";
  const proto = req.headers["x-forwarded-proto"] || "https";
  return proto + "://" + req.headers.host + "/";
}

/** A link to the app carrying the one-time code. Opening or previewing it uses nothing up:
    the code is only redeemed when the person clicks "Continue" on the page it opens. */
function appLink(req, link, type) {
  const th = link.hashed_token || (link.properties && link.properties.hashed_token);
  if (!th) return link.action_link || (link.properties && link.properties.action_link);
  return redirectTo(req) + "#setup=" + encodeURIComponent(th) + "&type=" + encodeURIComponent(type);
}

async function getProfile(id) {
  const rows = await sb("/rest/v1/profiles?id=eq." + encodeURIComponent(id) + "&select=*");
  if (!rows.length) throw httpErr(404, "User not found.");
  return rows[0];
}
const label = (p) => (p.full_name || p.email) + " <" + p.email + ">";

const actions = {
  async list() {
    const [profiles, sites, authUsers] = await Promise.all([
      sb("/rest/v1/profiles?select=*&order=created_at"),
      sitesList(),
      sb("/auth/v1/admin/users?per_page=1000")
    ]);
    const au = {}; for (const u of (authUsers && authUsers.users) || []) au[u.id] = u;
    return {
      sites,
      users: profiles.map((p) => {
        const u = au[p.id] || {};
        return Object.assign({}, p, { confirmed: !!(u.email_confirmed_at || u.confirmed_at), invited_at: u.invited_at || null, last_sign_in_at: u.last_sign_in_at || null, banned: !!(u.banned_until && new Date(u.banned_until) > new Date()) });
      })
    };
  },

  async create(by, b, req) {
    const email = String(b.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw httpErr(400, "Enter a valid email address.");
    const prof = await cleanProfile(Object.assign({ role: "site_focal", tabs: [] }, b), true);
    const existing = await sb("/rest/v1/profiles?email=eq." + encodeURIComponent(email) + "&select=id");
    if (existing.length) throw httpErr(400, "A user with this email already exists.");
    const link = await sb("/auth/v1/admin/generate_link", { method: "POST", body: { type: "invite", email, redirect_to: redirectTo(req) } });
    const uid = link.id || (link.user && link.user.id);
    const action_link = appLink(req, link, "invite");
    if (!uid) throw httpErr(502, "Supabase did not return the new user.");
    await sb("/rest/v1/profiles?on_conflict=id", {
      method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: Object.assign({ id: uid, email, active: true, created_by: by.id, updated_at: new Date().toISOString() }, prof)
    });
    await log(by, "USER_CREATED", "Created " + prof.role + " " + (prof.full_name || "") + " <" + email + ">" + (prof.site ? " for site " + prof.site : "") + "; tabs: " + (prof.tabs || []).join(", "), uid);
    return { id: uid, link: action_link };
  },

  async update(by, b) {
    const p = await getProfile(b.id);
    const ch = await cleanProfile({ full_name: b.full_name, role: b.role, site: b.role === "site_focal" ? b.site : (b.role ? null : b.site), tabs: b.tabs });
    if (p.id === by.id && ch.role && ch.role !== p.role) throw httpErr(400, "You cannot change your own role. Ask another Administrator.");
    const diffs = Object.keys(ch).filter((k) => JSON.stringify(ch[k]) !== JSON.stringify(p[k]));
    if (!diffs.length) return { ok: true };
    await sb("/rest/v1/profiles?id=eq." + encodeURIComponent(p.id), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: Object.assign({ updated_at: new Date().toISOString() }, ch) });
    const desc = diffs.map((k) => k + ": " + JSON.stringify(p[k]) + " → " + JSON.stringify(ch[k])).join("; ");
    const action = diffs.includes("site") ? "USER_SITE_CHANGED" : diffs.includes("role") ? "USER_ROLE_CHANGED" : diffs.includes("tabs") ? "USER_PERMISSIONS_CHANGED" : "USER_UPDATED";
    await log(by, action, label(p) + " — " + desc, p.id);
    return { ok: true };
  },

  async set_active(by, b) {
    const p = await getProfile(b.id);
    const on = !!b.active;
    if (p.id === by.id && !on) throw httpErr(400, "You cannot deactivate your own account.");
    if (on && p.role === "site_focal" && !p.site) throw httpErr(400, "Assign a site before activating this Site Focal.");
    await sb("/rest/v1/profiles?id=eq." + encodeURIComponent(p.id), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { active: on, updated_at: new Date().toISOString() } });
    // Block sign-in / token refresh too. Data access already stops at the next request via the access rules.
    await sb("/auth/v1/admin/users/" + encodeURIComponent(p.id), { method: "PUT", body: { ban_duration: on ? "none" : "876000h" } });
    await log(by, on ? "USER_ACTIVATED" : "USER_DEACTIVATED", label(p) + (b.reason ? " — " + String(b.reason).slice(0, 500) : ""), p.id);
    return { ok: true };
  },

  async invite_link(by, b, req) {
    const p = await getProfile(b.id);
    let link;
    let type = "invite";
    try { link = await sb("/auth/v1/admin/generate_link", { method: "POST", body: { type: "invite", email: p.email, redirect_to: redirectTo(req) } }); }
    catch (e) { type = "recovery"; link = await sb("/auth/v1/admin/generate_link", { method: "POST", body: { type: "recovery", email: p.email, redirect_to: redirectTo(req) } }); }
    await log(by, "INVITE_LINK", "New sign-in setup link generated for " + label(p), p.id);
    return { link: appLink(req, link, type) };
  },

  async reset_link(by, b, req) {
    const p = await getProfile(b.id);
    const link = await sb("/auth/v1/admin/generate_link", { method: "POST", body: { type: "recovery", email: p.email, redirect_to: redirectTo(req) } });
    await log(by, "PASSWORD_RESET_LINK", "Password reset link generated for " + label(p), p.id);
    return { link: appLink(req, link, "recovery") };
  },

  async save_site(by, b) {
    const code = String(b.code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) throw httpErr(400, "Site code should look like 43SH002.");
    const name = String(b.name || "").trim().slice(0, 80);
    if (!name) throw httpErr(400, "Site name is required.");
    const row = { code, name, site_number: b.site_number ? String(b.site_number).trim().slice(0, 40) : null, active: b.active !== false };
    await sb("/rest/v1/sites?on_conflict=code", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: row });
    await log(by, "SITE_SAVED", "Site " + code + " — " + name + (row.site_number ? " (site no. " + row.site_number + ")" : "") + (row.active ? "" : " [inactive]"), code);
    return { ok: true };
  }
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") throw httpErr(405, "POST only.");
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    b = b || {};
    const fn = actions[b.action];
    if (!fn) throw httpErr(400, "Unknown action.");
    const by = await caller(req);
    const out = await fn(by, b, req);
    res.status(200).json(out);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message || "Server error" });
  }
};
