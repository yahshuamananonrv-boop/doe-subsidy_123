/* Sign-in and secure cloud connection (Supabase Auth + database REST API).
   No third-party library: talks to Supabase's documented HTTP endpoints.
   If the server has no Supabase settings yet, the app keeps working in this-browser mode. */
(function (root) {
  "use strict";
  const LS_KEY = "doeRecon.session";
  let C = null;          // { url, anonKey }
  let session = null;    // { access_token, refresh_token, expires_at, user }
  let refreshing = null;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  async function loadConfig() {
    if (root.DOE_CONFIG && root.DOE_CONFIG.url) return root.DOE_CONFIG;
    try {
      const r = await fetch("/api/config", { cache: "no-store" });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.url && j.anonKey ? j : null;
    } catch (e) { return null; }
  }

  function saveSession(s) {
    if (s && s.access_token) {
      session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (+s.expires_in || 3600)), user: s.user || (session && session.user) || null };
    } else session = null;
    lsSet(LS_KEY, session);
  }

  async function authFetch(path, body, method) {
    const r = await fetch(C.url + path, {
      method: method || "POST",
      headers: Object.assign({ apikey: C.anonKey, "Content-Type": "application/json" }, session && path.indexOf("/token") < 0 && path.indexOf("/recover") < 0 ? { Authorization: "Bearer " + session.access_token } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = { message: t }; }
    if (!r.ok) { const e = new Error((j && (j.error_description || j.msg || j.message || j.error)) || "HTTP " + r.status); e.status = r.status; e.body = j; throw e; }
    return j;
  }

  async function refresh() {
    if (!session || !session.refresh_token) throw Object.assign(new Error("Signed out"), { code: "signed_out" });
    if (!refreshing) refreshing = authFetch("/auth/v1/token?grant_type=refresh_token", { refresh_token: session.refresh_token })
      .then((s) => { saveSession(s); })
      .catch((e) => { saveSession(null); throw Object.assign(new Error("Your session has ended. Please sign in again."), { code: "signed_out" }); })
      .finally(() => { refreshing = null; });
    return refreshing;
  }
  async function token() {
    if (!session) throw Object.assign(new Error("Signed out"), { code: "signed_out" });
    if (session.expires_at - 60 < Date.now() / 1000) await refresh();
    return session.access_token;
  }

  /** Database REST call with the signed-in user's token; access rules are applied by the database. */
  async function rest(path, opts, _retried) {
    opts = opts || {};
    const tk = await token();
    const r = await fetch(C.url + "/rest/v1/" + path, {
      method: opts.method || "GET",
      headers: Object.assign({ apikey: C.anonKey, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, opts.headers || {}),
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
    });
    if (r.status === 401 && !_retried) { await refresh(); return rest(path, opts, true); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; }
    if (!r.ok) {
      const msg = (j && (j.message || j.msg || j.error)) || "HTTP " + r.status;
      const forbidden = r.status === 403 || r.status === 401 || (j && (j.code === "42501" || /row-level security|permission denied/i.test(msg)));
      throw Object.assign(new Error(forbidden ? "You don't have permission to do this (check your role, site and tab access)." : msg), { code: forbidden ? "forbidden" : "server", status: r.status });
    }
    return { data: j, headers: r.headers };
  }
  const rpc = (name, args) => rest("rpc/" + name, { method: "POST", body: args || {} }).then((x) => x.data);
  async function admin(action, body) {
    const tk = await token();
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk }, body: JSON.stringify(Object.assign({ action }, body || {})) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Request failed (" + r.status + ")");
    return j;
  }
  async function log(action, details, ref) {
    try { await rest("activity_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: { action, details: details || "", ref: ref || "", user_agent: navigator.userAgent.slice(0, 200) } }); } catch (e) { /* ignore */ }
  }

  /* ---------------- screens ---------------- */
  function screen(el, inner) {
    el.innerHTML = '<div class="auth-wrap"><div class="auth-card"><div class="auth-brand"><div class="t1">DOE Subsidy Recon</div><div class="t2">Site Report vs LandBank</div></div>' + inner + "</div></div>";
  }
  function msg(el, text, kind) { const m = el.querySelector("#au-msg"); if (m) { m.className = "auth-msg " + (kind || "err"); m.textContent = text; } }

  function loginScreen(el, note) {
    return new Promise((resolve) => {
      screen(el, '<h2>Sign in</h2>' + (note ? '<div class="auth-msg info">' + esc(note) + "</div>" : "") +
        '<form id="au-f" autocomplete="on"><label>Email</label><input type="email" id="au-e" autocomplete="username" required>' +
        '<label>Password</label><input type="password" id="au-p" autocomplete="current-password" required>' +
        '<div id="au-msg" class="auth-msg"></div><button class="btn primary" style="width:100%" id="au-go">Sign in</button></form>' +
        '<div class="auth-links"><a href="#" id="au-forgot">Forgot password?</a></div>' +
        '<div class="auth-links small"><a href="#" id="au-local">Download data saved in this browser before sign-in was added</a></div>');
      el.querySelector("#au-local").addEventListener("click", (e) => { e.preventDefault(); exportLocal(el); });
      el.querySelector("#au-e").focus();
      el.querySelector("#au-forgot").addEventListener("click", (e) => { e.preventDefault(); forgotScreen(el).then(() => loginScreen(el).then(resolve)); });
      el.querySelector("#au-f").addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = el.querySelector("#au-e").value.trim().toLowerCase(), pw = el.querySelector("#au-p").value;
        const btn = el.querySelector("#au-go"); btn.disabled = true; btn.textContent = "Signing in…";
        try {
          const s = await authFetch("/auth/v1/token?grant_type=password", { email, password: pw });
          saveSession(s); resolve();
        } catch (err) {
          btn.disabled = false; btn.textContent = "Sign in";
          const banned = err.body && /banned/i.test(JSON.stringify(err.body));
          msg(el, banned ? "This account has been deactivated. Contact your administrator." : err.status === 400 || err.status === 401 ? "Wrong email or password." : "Could not sign in: " + err.message);
          try { await fetch(C.url + "/rest/v1/rpc/log_failed_login", { method: "POST", headers: Object.assign({ apikey: C.anonKey, "Content-Type": "application/json" }, /^eyJ/.test(C.anonKey) ? { Authorization: "Bearer " + C.anonKey } : {}), body: JSON.stringify({ p_email: email }) }); } catch (x) { /* ignore */ }
        }
      });
    });
  }

  /** Old copies of the app kept data in this browser (IndexedDB). Export it as a backup an administrator can import. */
  function exportLocal(el) {
    const say = (t, k) => msg(el, t, k || "info");
    let req;
    try { req = indexedDB.open("doe-subsidy-recon"); } catch (e) { return say("This browser has no saved data from the old version."); }
    req.onupgradeneeded = () => { /* no old data: database did not exist */ };
    req.onerror = () => say("Could not read this browser's saved data.", "err");
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("docs")) { db.close(); try { indexedDB.deleteDatabase("doe-subsidy-recon"); } catch (e) { /* ignore */ } return say("This browser has no saved data from the old version."); }
      const out = {}; let n = 0;
      const cur = db.transaction("docs", "readonly").objectStore("docs").openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (c) { const col = String(c.key).split("/")[0]; (out[col] = out[col] || []).push(c.value); n++; c.continue(); return; }
        db.close();
        if (!n) return say("This browser has no saved data from the old version.");
        const blob = new Blob([JSON.stringify({ app: "doe-subsidy-recon", version: 1, exportedAt: new Date().toISOString(), data: out })], { type: "application/json" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "DOE_Recon_Browser_Data_" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
        say("Downloaded " + n + " saved records. Send this file to your administrator to import (Settings → Data & backup).", "ok");
      };
      cur.onerror = () => say("Could not read this browser's saved data.", "err");
    };
  }

  function forgotScreen(el) {
    return new Promise((resolve) => {
      screen(el, '<h2>Reset your password</h2><p class="small muted">Enter your account email. If email sending is set up, you\'ll receive a reset link. Otherwise ask your administrator for a reset link.</p>' +
        '<form id="au-f"><label>Email</label><input type="email" id="au-e" required><div id="au-msg" class="auth-msg"></div><button class="btn primary" style="width:100%" id="au-go">Send reset link</button></form>' +
        '<div class="auth-links"><a href="#" id="au-back">Back to sign in</a></div>');
      el.querySelector("#au-back").addEventListener("click", (e) => { e.preventDefault(); resolve(); });
      el.querySelector("#au-f").addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = el.querySelector("#au-e").value.trim().toLowerCase();
        const btn = el.querySelector("#au-go"); btn.disabled = true;
        try { await authFetch("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + "/"), { email }); } catch (err) { /* same answer either way */ }
        msg(el, "If that email has an account, a reset link is on its way. No email after a few minutes? Ask your administrator for a reset link.", "ok");
      });
    });
  }

  function passwordScreen(el, title, intro) {
    return new Promise((resolve) => {
      screen(el, "<h2>" + esc(title) + '</h2><p class="small muted">' + esc(intro) + "</p>" +
        '<form id="au-f"><label>New password</label><input type="password" id="au-p1" autocomplete="new-password" required minlength="10">' +
        '<label>Confirm new password</label><input type="password" id="au-p2" autocomplete="new-password" required>' +
        '<p class="small muted">At least 10 characters, with letters and numbers.</p><div id="au-msg" class="auth-msg"></div><button class="btn primary" style="width:100%" id="au-go">Save password</button></form>');
      el.querySelector("#au-p1").focus();
      el.querySelector("#au-f").addEventListener("submit", async (e) => {
        e.preventDefault();
        const a = el.querySelector("#au-p1").value, b = el.querySelector("#au-p2").value;
        if (a.length < 10 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) return msg(el, "Use at least 10 characters with letters and numbers.");
        if (a !== b) return msg(el, "The two passwords don't match.");
        const btn = el.querySelector("#au-go"); btn.disabled = true;
        try { await token(); await authFetch("/auth/v1/user", { password: a }, "PUT"); await log("PASSWORD_SET", title); resolve(); }
        catch (err) { btn.disabled = false; msg(el, "Could not save the password: " + err.message); }
      });
    });
  }

  function blockedScreen(el, text) {
    return new Promise((resolve) => {
      screen(el, '<h2>No access</h2><div class="auth-msg err">' + esc(text) + '</div><button class="btn" style="width:100%" id="au-out">Sign out</button>');
      el.querySelector("#au-out").addEventListener("click", async () => { await signOut(true); resolve(); });
    });
  }

  /* Invite / reset links carry a one-time code (#setup=...). It is redeemed only when the person clicks
     Continue, so link previews and browser pre-loading can't use it up. */
  function setupScreen(el, code, type) {
    return new Promise((resolve) => {
      screen(el, "<h2>" + (type === "recovery" ? "Reset your password" : "Set up your account") + '</h2><p class="small muted">' + (type === "recovery" ? "Click Continue to choose a new password." : "Click Continue to choose the password you'll use to sign in.") + '</p><div id="au-msg" class="auth-msg"></div><button class="btn primary" style="width:100%" id="au-go">Continue</button>');
      el.querySelector("#au-go").addEventListener("click", async () => {
        const btn = el.querySelector("#au-go"); btn.disabled = true; btn.textContent = "Checking link\u2026";
        try {
          saveSession(null);
          const s = await authFetch("/auth/v1/verify", { type: type === "recovery" ? "recovery" : "invite", token_hash: code });
          saveSession(s); resolve({ type: type === "recovery" ? "recovery" : "invite" });
        } catch (err) {
          btn.disabled = false; btn.textContent = "Continue";
          msg(el, "This link has already been used or has expired. Ask your administrator for a new one. If you already set your password, just sign in.");
          el.querySelector("#au-go").outerHTML = '<button class="btn" style="width:100%" id="au-login">Go to sign in</button>';
          el.querySelector("#au-login").addEventListener("click", () => resolve(null));
        }
      });
    });
  }

  /* Tokens arriving in the URL from an invite or reset link. */
  function takeUrlSession() {
    const h = location.hash || "";
    if (h.indexOf("setup=") >= 0) {
      const q0 = new URLSearchParams(h.slice(1));
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
      return { setup: q0.get("setup"), type: q0.get("type") || "invite" };
    }
    if (h.indexOf("access_token=") < 0 && h.indexOf("error_description=") < 0) return null;
    const q = new URLSearchParams(h.slice(1));
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
    if (q.get("error_description")) return { error: q.get("error_description") };
    saveSession({ access_token: q.get("access_token"), refresh_token: q.get("refresh_token"), expires_in: +q.get("expires_in") || 3600 });
    return { type: q.get("type") || "" };
  }

  async function signOut(skipLog) {
    if (!skipLog) await log("LOGOUT", "Signed out");
    try { if (session) await authFetch("/auth/v1/logout", null, "POST"); } catch (e) { /* ignore */ }
    saveSession(null);
  }

  /** Returns null (no cloud configured) or { profile } once an active user is signed in. */
  async function start(el) {
    C = await loadConfig();
    if (!C) return null;
    session = lsGet(LS_KEY);
    let fromUrl = takeUrlSession();
    if (fromUrl && fromUrl.setup) fromUrl = await setupScreen(el, fromUrl.setup, fromUrl.type);
    let note = fromUrl && fromUrl.error ? "That link is invalid or has expired. Ask your administrator for a new one." : "";
    for (;;) {
      if (!session) { await loginScreen(el, note); note = ""; }
      let profile = null;
      try { await token(); profile = await rpc("touch_login"); }
      catch (e) { saveSession(null); note = e.code === "signed_out" ? "Your session has ended. Please sign in again." : "Could not reach the server: " + e.message; continue; }
      if (!profile) { await blockedScreen(el, "Your account has no profile in this app yet. Ask your administrator to set it up."); continue; }
      if (!profile.active) { await blockedScreen(el, "Your account is deactivated or has not been activated yet. Contact your administrator."); continue; }
      if (profile.role === "site_focal" && !profile.site) { await blockedScreen(el, "Your account is not assigned to a site yet. Contact your administrator."); continue; }
      if (fromUrl && (fromUrl.type === "invite" || fromUrl.type === "signup")) await passwordScreen(el, "Welcome, set your password", "Choose the password you'll use to sign in to the DOE Subsidy Recon app.");
      else if (fromUrl && fromUrl.type === "recovery") await passwordScreen(el, "Set a new password", "Choose a new password for your account.");
      el.innerHTML = "";
      return { profile };
    }
  }

  root.Auth = {
    start, rest, rpc, admin, log, signOut,
    changePassword: async (pw) => { await token(); await authFetch("/auth/v1/user", { password: pw }, "PUT"); await log("PASSWORD_CHANGED", "Changed own password"); },
    isAdmin: (p) => !!p && p.active && p.role === "admin",
    isCrossSite: (p) => !!p && p.active && (p.role === "admin" || p.role === "hr_admin"),
    roleLabel: (r) => ({ admin: "System Administrator", hr_admin: "HR Administrator", site_focal: "Site Focal" }[r] || r),
    HR_TABS: ["dashboard", "upload", "mapping", "recon", "disc", "reports"],
    TABS: [["dashboard", "Dashboard"], ["upload", "Upload Reports"], ["mapping", "Data Mapping"], ["recon", "Reconciliation"], ["disc", "Discrepancy Monitoring"], ["recv", "Receivables Monitoring"], ["reports", "Reports"], ["settings", "Settings"]],
    FOCAL_DEFAULT_TABS: ["upload", "recon", "disc"]
  };
})(typeof window !== "undefined" ? window : globalThis);
