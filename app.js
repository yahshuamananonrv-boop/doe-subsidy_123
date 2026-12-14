/* DOE Subsidy Site Report vs LandBank Reconciliation — application UI */
(function () {
  "use strict";
  const R = window.Recon, ST = R.STATUS;

  /* ======================= helpers ======================= */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const P = (n) => (n == null || isNaN(n)) ? "—" : (n < -0.0049 ? "-" : "") + "₱" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const N = (n, d = 0) => (n == null || isNaN(n)) ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const L = (n) => (n == null || isNaN(n)) ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const safeId = (s) => String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g, "_").slice(0, 150);
  const nowIso = () => new Date().toISOString();
  const fmtTs = (iso) => { if (!iso) return "—"; const d = new Date(iso); return d.toLocaleDateString("en-CA") + " " + d.toLocaleTimeString("en-GB"); };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const monthName = (p) => { if (!p) return "All periods"; const [y, m] = p.split("-"); return new Date(+y, +m - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" }); };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const ICON = {
    bell: '<path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>',
    monitor: '<path d="M16.53 11.06L15.47 10l-4.88 4.88-2.12-2.12-1.06 1.06L10.59 17l5.94-5.94zM19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>',
    users: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
    dashboard: '<path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>',
    upload: '<path d="M5 20h14v-2H5v2zm7-18l-6 6h4v6h4V8h4l-6-6z"/>',
    mapping: '<path d="M4 6h7v2H4V6zm0 5h7v2H4v-2zm0 5h7v2H4v-2zm9-10l5 3-5 3V6zm0 8l5 3-5 3v-6z"/>',
    recon: '<path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>',
    disc: '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>',
    recv: '<path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/>',
    reports: '<path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>',
    settings: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',
    file: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>',
    cloud: '<path d="M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/>',
    dl: '<path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>',
    check: '<path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>',
    x: '<path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>',
    warn: '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>',
    clock: '<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 11h-5v-2h3V6h2v7z"/>',
    copy: '<path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>',
    q: '<path d="M11 18h2v-2h-2v2zm1-16a10 10 0 100 20 10 10 0 000-20zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14a4 4 0 00-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5a4 4 0 00-4-4z"/>',
    lock: '<path d="M18 8h-1V6A5 5 0 007 6v2H6a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V10a2 2 0 00-2-2zM9 6a3 3 0 016 0v2H9V6zm9 14H6V10h12v10z"/>'
  };
  const ic = (k) => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + (ICON[k] || "") + "</svg>";

  const STATUS_STYLE = {
    [ST.MATCHED]: ["good", "check"], [ST.SITE_ONLY]: ["critical", "x"], [ST.LB_ONLY]: ["critical", "x"],
    [ST.AMOUNT]: ["serious", "warn"], [ST.LITER]: ["serious", "warn"], [ST.DATE]: ["warn", "clock"],
    [ST.DUP]: ["critical", "copy"], [ST.VERIFY]: ["warn", "q"]
  };
  const chip = (status) => { const [c, i] = STATUS_STYLE[status] || ["neutral", "q"]; return '<span class="chip ' + c + '">' + ic(i) + esc(status) + "</span>"; };
  const itemTags = (it) => (it.flags.timing ? '<span class="tag timing">Cut-off / timing</span>' : "") + (it.flags.invoiceMismatch ? '<span class="tag">Invoice differs</span>' : "") + (it.flags.suggestion ? '<span class="tag">Suggested match</span>' : "") + (it.level ? '<span class="tag">' + esc(it.level) + "</span>" : "") + (it.resolved ? '<span class="tag" style="background:#e8f5e8;color:#0a6b0a">Resolved</span>' : "");

  /* ======================= state ======================= */
  const S = {
    conn: null, store: null, demo: false, ro: false, canAdmin: true, me: { id: null, name: "" }, names: {}, profile: null, isAdmin: true, isCross: true, sitesList: [], fileSite: {}, bank: { lines: [], exceptions: [], decisions: {} },
    files: [], staged: [], mappings: {}, stations: [], settings: JSON.parse(JSON.stringify(R.DEFAULT_SETTINGS)),
    ov: { matches: [], unmatches: [], notes: [], resolved: [] }, audit: [], receipts: [], approvals: [], finals: [],
    site: [], lb: [], cov: { site: {}, lb: {} }, result: null,
    view: "dashboard", filter: { station: "", period: "" },
    rc: { q: "", status: "", from: "", to: "", sort: "date", dir: 1, page: 0, sel: new Set() },
    disc: "action", setTab: "rate", busy: false, dly: { status: "", sel: new Set() }
  };

  /* ======================= toasts & modals ======================= */
  function toast(msg, kind) {
    const t = document.createElement("div"); t.className = "toast " + (kind || ""); t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(() => t.remove(), kind === "err" ? 7000 : 4000);
  }
  function modal(html, opts) {
    opts = opts || {};
    const bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = '<div class="modal ' + (opts.wide ? "wide" : "") + '" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener("keydown", onKey); opts.onClose && opts.onClose(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    bg.addEventListener("mousedown", (e) => { if (e.target === bg && !opts.sticky) close(); });
    $$("[data-close]", bg).forEach((b) => b.addEventListener("click", close));
    const first = $("input:not([type=checkbox]), textarea, select", bg); if (first) setTimeout(() => first.focus(), 30);
    return { el: bg, close };
  }
  function confirmBox(title, bodyHtml, okLabel, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      let done = false;
      const m = modal('<div class="mh"><h3>' + esc(title) + '</h3></div><div class="mb">' + bodyHtml +
        (opts.reason ? '<div style="margin-top:12px"><label class="small muted">' + esc(opts.reason) + '</label><textarea id="cf-reason"></textarea></div>' : "") +
        (opts.typed ? '<div style="margin-top:12px"><label class="small muted">Type <b>' + esc(opts.typed) + '</b> to confirm</label><input type="text" id="cf-typed" style="width:100%"></div>' : "") +
        '</div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn ' + (opts.danger ? "danger" : "primary") + '" id="cf-ok">' + esc(okLabel || "Confirm") + "</button></div>",
        { onClose: () => { if (!done) resolve(null); } });
      $("#cf-ok", m.el).addEventListener("click", () => {
        const reason = opts.reason ? $("#cf-reason", m.el).value.trim() : "";
        if (opts.reason && opts.reasonRequired !== false && !reason) { toast("Please enter a reason / remark.", "err"); return; }
        if (opts.typed && $("#cf-typed", m.el).value.trim() !== opts.typed) { toast("Confirmation text does not match.", "err"); return; }
        if (opts.requireCheck && !($("#" + opts.requireCheck, m.el) || {}).checked) { toast("Please tick the review confirmation.", "err"); return; }
        done = true; m.close(); resolve({ reason });
      });
    });
  }

  /* ======================= persistence ======================= */
  function storeErr(e) {
    const code = e && e.code;
    if (code === "invalid_argument" && S.store.mode === "shared") { S.ro = true; toast("Your access to this app is view-only — changes cannot be saved.", "err"); render(); }
    else if (code === "quota_exceeded") toast("Storage is full: " + (e.message || "") + " Export a backup and remove old periods.", "err");
    else if (code === "revoked") toast("Access to shared storage was withdrawn.", "err");
    else if (code === "forbidden") toast((e && e.message) || "You don't have permission to do this.", "err");
    else if (code === "signed_out") { toast("Your session has ended. Please sign in again.", "err"); setTimeout(() => location.reload(), 1500); }
    else toast("Could not save: " + ((e && e.message) || e), "err");
  }
  async function put(col, id, obj) { try { await S.store.put(col, id, obj); return true; } catch (e) { storeErr(e); return false; } }
  async function del(col, id) { try { await S.store.del(col, id); return true; } catch (e) { storeErr(e); return false; } }
  function canChange() { if (S.ro) { toast("View-only access — changes are disabled.", "err"); return false; } return true; }
  function who(entry) { return (entry && (entry.userName || (entry.userId && S.names[entry.userId]))) || (entry && entry.userId ? "User " + entry.userId.slice(-4) : "Unknown user"); }
  function stamp() { return { userId: S.me.id || null, userName: S.store.mode === "shared" ? undefined : (S.me.name || "Local user"), ts: nowIso() }; }
  async function audit(action, details, ref) {
    const e = Object.assign({ action, details: details || "", ref: ref || "" }, stamp());
    const id = Date.now().toString(36).padStart(9, "0") + "-" + Math.random().toString(36).slice(2, 7);
    Object.keys(e).forEach((k) => e[k] === undefined && delete e[k]);
    S.audit.push(Object.assign({ id }, e));
    await put("audit", id, e);
  }
  function clean(o) { const x = Object.assign({}, o); Object.keys(x).forEach((k) => x[k] === undefined && delete x[k]); return x; }

  /* ---------- site tags (secure cloud mode) ---------- */
  const isFocal = () => !!(S.profile && S.profile.role === "site_focal");
  function stationByValue(v) {
    if (v == null || v === "") return null;
    const t = String(v).trim();
    const st = S.stations.find((s) => (s.code && s.code.toUpperCase() === t.toUpperCase()) || (s.siteNumber != null && String(s.siteNumber) === t));
    if (st) return st.code;
    const si = (S.sitesList || []).find((s) => s.site_number != null && String(s.site_number) === t);
    if (si) return si.code;
    return /^\d{2}SH\d{3}$/i.test(t) ? t.toUpperCase() : null;
  }
  /** Station code a file belongs to, from its name, report header or station column; null if unknown. */
  function fileStation(f, rows) {
    rows = rows || f.rows || [];
    const m = S.mappings[mapKey(f)] || null;
    const sm = m && m.station;
    if (f.side === "lb") {
      const c = R.stationFromFileName(f.name) || ((/(?:^|[^0-9A-Z])(\d{2}SH\d{3})(?![0-9])/i.exec(f.name || "") || [])[1] || "").toUpperCase(); if (c) return c;
      if (sm && sm.col != null) for (const r of rows.slice(0, 50)) { const x = stationByValue(r.c && r.c[sm.col]); if (x) return x; }
      return null;
    }
    const meta = f.meta || {};
    let v = sm && sm.meta ? meta[sm.meta] : null;
    if (v == null) { const k = Object.keys(meta).find((k) => /site\s*(number|no\.?|#)/i.test(k)); if (k) v = meta[k]; }
    let x = stationByValue(v);
    if (!x && sm && sm.col != null) for (const r of rows.slice(0, 50)) { x = stationByValue(r.c && r.c[sm.col]); if (x) break; }
    return x;
  }
  /** Site tag for a record. Site Focals can only ever write their own site (the database enforces this too). */
  function siteFor(col, id, obj) {
    obj = obj || {};
    if (col === "settings" || col === "mappings" || col === "banklines" || col === "bankdec") return "*";
    if (col === "exceptions") return obj.station || "unassigned";
    if (isFocal()) return S.profile.site;
    if (col === "stations") return obj.code || "unassigned";
    if (col === "files") return S.fileSite[id] || fileStation(obj) || "unassigned";
    if (col === "chunks") return S.fileSite[obj.fileId] || "unassigned";
    if (obj.station) return obj.station;
    if (obj.itemId && S.result) { const it = S.result.items.find((i) => i.id === obj.itemId); if (it && it.station) return it.station; }
    const r = (obj.siteKey && S.site.find((x) => x.key === obj.siteKey)) || (obj.lbKey && S.lb.find((x) => x.key === obj.lbKey));
    return (r && r.station) || "unassigned";
  }
  /** Admin: files saved before their station was known get re-tagged once it is. */
  async function retagFiles() {
    if (!S.profile || !S.isCross || S.store.mode !== "cloud") return;
    for (const f of S.files) {
      if (S.fileSite[f.id] && S.fileSite[f.id] !== "unassigned") continue;
      const st = fileStation(f); if (!st) continue;
      S.fileSite[f.id] = st;
      const chunks = chunkRows(f.rows);
      let ok = true;
      for (let i = 0; i < chunks.length && ok; i++) ok = await put("chunks", f.id + "_" + i, { fileId: f.id, idx: i, rows: chunks[i] });
      const meta = Object.assign({}, f); ["rows", "incomplete", "_norm", "_missing", "_site", "id"].forEach((k) => delete meta[k]);
      if (ok) ok = await put("files", f.id, clean(meta));
      if (ok) await audit("FILE_SITE_TAGGED", f.name + " assigned to site " + st + " (station identified after upload).", f.id);
    }
  }

  async function loadAll() {
    const st = S.store;
    const cols = ["files", "chunks", "mappings", "stations", "settings", "matches", "unmatches", "notes", "resolved", "audit", "receipts", "approvals", "finals"].concat(!S.profile || S.isAdmin ? ["banklines", "exceptions", "bankdec"] : S.profile.role === "hr_admin" ? ["exceptions"] : []);
    const res = await Promise.all(cols.map((c) => st.all(c).catch((e) => { console.warn(c, e); return []; })));
    const D = {}; cols.forEach((c, i) => (D[c] = res[i]));
    const chunksBy = {};
    for (const c of D.chunks) (chunksBy[c.fileId] = chunksBy[c.fileId] || []).push(c);
    S.fileSite = {}; for (const f of D.files) if (f._site) S.fileSite[f.id] = f._site;
    S.files = D.files.map((f) => {
      const cs = (chunksBy[f.id] || []).sort((a, b) => a.idx - b.idx);
      const rows = [].concat(...cs.map((c) => c.rows || []));
      return Object.assign({}, f, { rows, incomplete: rows.length !== f.rowCount });
    }).sort((a, b) => (a.uploadedAt || "").localeCompare(b.uploadedAt || ""));
    S.mappings = {}; for (const m of D.mappings) S.mappings[m.id] = m.map;
    S.bank = { lines: D.banklines || [], exceptions: D.exceptions || [], decisions: {}, f: S.bank && S.bank.f };
    for (const d of D.bankdec || []) if (d.action && d.action !== "auto") S.bank.decisions[d.lineId || d.id] = d;
    S.stations = D.stations.map((s) => ({ id: s.id, code: s.code, siteNumber: s.siteNumber, name: s.name || "" }));
    const sd = D.settings.find((s) => s.id === "main");
    S.settings = Object.assign(JSON.parse(JSON.stringify(R.DEFAULT_SETTINGS)), sd ? sd.data : {});
    const md = D.settings.find((s) => s.id === "monitor"); S.monitor = md && md.data ? md.data : null; S._mon = null;
    const mh = D.settings.find((s) => s.id === "monitor_hr"); S.monitorHr = mh && mh.data ? mh.data : null;
    S.ov = { matches: D.matches, unmatches: D.unmatches, notes: D.notes.sort((a, b) => (a.ts || "").localeCompare(b.ts || "")), resolved: D.resolved };
    S.audit = D.audit.sort((a, b) => (a.ts || "").localeCompare(b.ts || ""));
    S.receipts = D.receipts; S.approvals = D.approvals; S.finals = D.finals;
    await resolveNames();
  }
  async function resolveNames() {
    const u = S.conn && S.conn.user;
    if (!u || typeof u.profiles !== "function") return;
    const ids = new Set();
    for (const arr of [S.audit, S.files, S.ov.notes, S.ov.matches, S.receipts, S.approvals, S.finals, S.ov.resolved]) for (const x of arr) if (x.userId) ids.add(x.userId);
    if (S.me.id) ids.add(S.me.id);
    try { const ps = await u.profiles(Array.from(ids)); for (const id of Object.keys(ps || {})) if (ps[id] && ps[id].name) S.names[id] = ps[id].name; } catch (e) { /* names stay as ids */ }
  }

  /* ======================= computation ======================= */
  const mapKey = (f) => f.side + "_" + fnv(R.headerSignature(f.headers));
  function effSettings() { return Object.assign({}, S.settings, { stations: S.stations }); }
  function engineOverrides() {
    const notes = {}; for (const n of S.ov.notes) (notes[n.itemId] = notes[n.itemId] || []).push(n);
    const resolved = {}; for (const r of S.ov.resolved) if (r.resolved) resolved[r.itemId] = r;
    return { matches: S.ov.matches, unmatches: S.ov.unmatches, notes, resolved };
  }
  function rawStationValues() {
    const siteIds = [], lbCodes = [];
    for (const f of S.files) {
      const m = S.mappings[mapKey(f)]; if (!m) continue;
      const sm = m.station;
      if (f.side === "site") { if (sm && sm.meta) siteIds.push(f.meta[sm.meta]); else if (sm && sm.col != null) for (const r of f.rows) siteIds.push(r.c[sm.col]); }
      else { if (sm && sm.col != null) for (const r of f.rows) lbCodes.push(r.c[sm.col]); else lbCodes.push(R.stationFromFileName(f.name)); }
    }
    return { siteIds, lbCodes };
  }
  async function autoLinkStations() {
    const { siteIds, lbCodes } = rawStationValues();
    const links = R.proposeStationLinks(siteIds, lbCodes, { stations: S.stations });
    for (const l of links) {
      if (isFocal() && l.code !== S.profile.site) continue;
      const existing = S.stations.find((s) => s.code === l.code);
      const rec = existing ? Object.assign({}, existing, { siteNumber: l.siteNumber }) : { id: safeId("st_" + l.code), code: l.code, siteNumber: l.siteNumber, name: "" };
      const siteFile = S.files.find((f) => f.side === "site" && Object.values(f.meta || {}).map(String).includes(String(l.siteNumber)));
      if (siteFile && !rec.name) { const nk = Object.keys(siteFile.meta).find((k) => /site name/i.test(k)); if (nk) rec.name = String(siteFile.meta[nk]); }
      if (existing) Object.assign(existing, rec); else S.stations.push(rec);
      if (!S.ro) { await put("stations", rec.id, clean({ code: rec.code, siteNumber: rec.siteNumber, name: rec.name })); await audit("STATION_LINK", "Auto-linked Site Report site number " + l.siteNumber + " to LandBank station " + l.code + (rec.name ? " (" + rec.name + ")" : "") + " — only one unlinked station on each side."); }
      toast("Linked site " + l.siteNumber + " ↔ LandBank station " + l.code + ". You can change this in Settings → Stations.");
    }
  }
  /* ---------- duplicate uploads ----------
     A transaction is a confirmed duplicate only when every identifying field is the same: report type, station, date, time,
     invoice, subsidy amount, liters, sale value, product and POS / reference code (LandBank: LBP reference). The first copy is kept
     (or the copy a manual match / note points at); later copies in other uploads are not counted. Nothing is deleted:
     the uploaded rows stay stored exactly as received, so this is fully reversible. */
  function txFingerprint(r) {
    const c = (v) => (v == null || v === "" || isNaN(+v) ? "" : String(Math.round(+v * 100)));
    return [r.side, r.station, r.date, r.time || "", r.inv || r.invoice || "", c(r.subsidy), r.liters == null ? "" : String(Math.round(+r.liters * 1000)), c(r.sale), String(r.product || "").toLowerCase(),
      r.side === "site" ? String(r.pos == null ? "" : r.pos) + "/" + String(r.refCode == null ? "" : r.refCode) : String(r.lbRef || "")].join("|");
  }
  /** Same report contents (same rows in the same order), whatever the file name or the file's bytes. */
  function contentKey(f) {
    if (f._ck && f._ckN === (f.rows || []).length) return f._ck;
    const str = (f.headers || []).join("\t") + "\n" + (f.rows || []).map((r) => JSON.stringify(r.c)).join("\n");
    let h1 = 0x811c9dc5, h2 = 0x1000193; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); }
    f._ckN = (f.rows || []).length; f._ck = (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + "_" + f._ckN;
    return f._ck;
  }
  const activeFiles = () => S.files.filter((f) => !f.excluded);
  function recompute() {
    const settings = effSettings();
    const site = [], lb = [], cov = { site: {}, lb: {} };
    const perFile = [];
    for (const f of S.files) {
      f._dup = null;
      if (f.excluded) { f._norm = null; f._missing = []; continue; }
      const map = S.mappings[mapKey(f)];
      f._missing = map ? R.missingRequired(map, f.side) : ["(no column mapping yet)"];
      if (f._missing.length || f.incomplete) { f._norm = null; continue; }
      perFile.push([f, R.normalizeFile(f, map, settings)]);
    }
    // confirmed duplicates across different uploads: keep one copy
    const refd = new Set(); for (const m of S.ov.matches.concat(S.ov.unmatches)) { refd.add(m.siteKey); refd.add(m.lbKey); } for (const n of S.ov.notes.concat(S.ov.resolved)) String(n.itemId || "").split("|").forEach((k) => refd.add(k));
    const first = new Map();
    for (const [f, n] of perFile) for (const r of n.records) { const fp = txFingerprint(r); const o = first.get(fp); if (!o || (o.fileId !== r.fileId && refd.has(r.key) && !refd.has(o.key))) first.set(fp, r); }
    S._fp = new Set(first.keys());
    for (const [f, n] of perFile) {
      const kept = [], dropped = [];
      for (const r of n.records) { const k = first.get(txFingerprint(r)); if (k && k !== r && k.fileId !== r.fileId) dropped.push({ row: r.rowNo, keptIn: k.fileId, keptRow: k.rowNo, subsidy: r.subsidy }); else kept.push(r); }
      if (dropped.length) f._dup = { count: dropped.length, subsidy: R.r2(dropped.reduce((a, d) => a + d.subsidy, 0)), files: Array.from(new Set(dropped.map((d) => d.keptIn))), rows: dropped };
      const c = R.fileCoverage(f, kept.length ? kept : n.records);
      const sts = Array.from(new Set(n.records.map((r) => r.station)));
      f._norm = { seen: n.seen, count: kept.length, issues: n.issues, excluded: n.excluded, stations: sts, cov: c, subsidy: R.r2(kept.reduce((a, r) => a + r.subsidy, 0)) };
      (f.side === "site" ? site : lb).push(...kept);
      if (c) for (const s of sts) (cov[f.side][s] = cov[f.side][s] || []).push(c);
    }
    S.site = site; S.lb = lb; S.cov = cov;
    S.result = R.reconcile(site, lb, settings, engineOverrides(), cov);
    // Reporting date of each uploaded report = first business day it covers (Site Report from its header period, LandBank by its day).
    S.repDate = {}; for (const r of site.concat(lb)) if (r.fileId && (!S.repDate[r.fileId] || r.date < S.repDate[r.fileId])) S.repDate[r.fileId] = r.date;
  }

  /* ======================= scope (station / period filters) ======================= */
  const inScope = (st, per) => (!S.filter.station || st === S.filter.station) && (!S.filter.period || per === S.filter.period);
  const scopedItems = () => (S.result ? S.result.items.filter((i) => inScope(i.station, i.period)) : []);
  /** Reporting date(s) of the report(s) an item came from. */
  const itemRepDates = (it) => [it.site, it.lb].filter(Boolean).map((r) => (S.repDate || {})[r.fileId]).filter(Boolean);
  /** Transaction-date and reporting-date filters shared by Reconciliation and Discrepancy Monitoring. */
  function dateOk(it) {
    const rc = S.rc;
    if (rc.from && it.date < rc.from) return false;
    if (rc.to && it.date > rc.to) return false;
    if (rc.rfrom || rc.rto) { const ds = itemRepDates(it); if (!ds.some((d) => (!rc.rfrom || d >= rc.rfrom) && (!rc.rto || d <= rc.rto))) return false; }
    return true;
  }
  const dateFilterHtml = (px) => '<label class="small muted">Transaction date <input type="date" id="' + px + '-from" value="' + (S.rc.from || "") + '"> – <input type="date" id="' + px + '-to" value="' + (S.rc.to || "") + '"></label>' +
    '<label class="small muted">Reporting date <input type="date" id="' + px + '-rfrom" value="' + (S.rc.rfrom || "") + '"> – <input type="date" id="' + px + '-rto" value="' + (S.rc.rto || "") + '"></label>' +
    (S.rc.from || S.rc.to || S.rc.rfrom || S.rc.rto ? '<button class="btn sm ghost" id="' + px + '-clr">Clear dates</button>' : "");
  function bindDateFilter(el, px) {
    [["from", "from"], ["to", "to"], ["rfrom", "rfrom"], ["rto", "rto"]].forEach(([id, k]) => { const i = $("#" + px + "-" + id, el); if (i) i.addEventListener("change", (e) => { S.rc[k] = e.target.value; S.rc.page = 0; render(); }); });
    const c = $("#" + px + "-clr", el); if (c) c.addEventListener("click", () => { Object.assign(S.rc, { from: "", to: "", rfrom: "", rto: "" }); S.rc.page = 0; render(); });
  }
  const scopedRecs = (side) => S[side].filter((r) => inScope(r.station, r.date.slice(0, 7)));
  function stationLabel(code) { const s = S.stations.find((x) => x.code === code); return s && s.name ? code + " · " + s.name : code; }
  function finalOf(st, per) { const f = S.finals.find((x) => x.station === st && x.period === per); return f && f.status === "final" ? f : null; }
  const locked = (it) => !!finalOf(it.station, it.period);
  function recvRows() {
    const rc = S.receipts.filter((r) => !r.void), ap = S.approvals.filter((a) => !a.void);
    return R.receivables(S.result ? S.result.items : [], rc, ap).filter((r) => inScope(r.station, r.period));
  }

  /* ======================= charts ======================= */
  function tipLayer(container) {
    const tip = document.createElement("div"); tip.className = "tip"; container.appendChild(tip);
    container.addEventListener("mousemove", (e) => {
      const t = e.target.closest("[data-tip]");
      if (!t) { tip.style.display = "none"; return; }
      tip.innerHTML = t.getAttribute("data-tip"); tip.style.display = "block";
      const r = container.getBoundingClientRect();
      let x = e.clientX - r.left + 14, y = e.clientY - r.top + 12;
      if (x + tip.offsetWidth > r.width) x = e.clientX - r.left - tip.offsetWidth - 10;
      tip.style.left = x + "px"; tip.style.top = y + "px";
    });
    container.addEventListener("mouseleave", () => (tip.style.display = "none"));
  }
  function roundTopBar(x, y, w, h, r) {
    if (h <= 0) return ""; r = Math.min(r, w / 2, h);
    return "M" + x + "," + (y + h) + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y + "H" + (x + w - r) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + r) + "V" + (y + h) + "Z";
  }
  function roundRightBar(x, y, w, h, r) {
    if (w <= 0) return ""; r = Math.min(r, h / 2, w);
    return "M" + x + "," + y + "H" + (x + w - r) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + r) + "V" + (y + h - r) + "Q" + (x + w) + "," + (y + h) + " " + (x + w - r) + "," + (y + h) + "H" + x + "Z";
  }
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function shortP(v) { return Math.abs(v) >= 1e6 ? "₱" + (v / 1e6).toFixed(1) + "M" : Math.abs(v) >= 1000 ? "₱" + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k" : "₱" + v; }

  /** horizontal bars: rows [{label, value, sub, tip}] single hue */
  function hBars(rows, opts) {
    opts = opts || {};
    const W = 560, rowH = 30, lw = opts.labelW || 190, vw = 120, top = 4;
    const H = top + rows.length * rowH + 4;
    const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
    const bw = W - lw - vw;
    let s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.title || "") + '">';
    rows.forEach((r, i) => {
      const y = top + i * rowH, w = Math.max(r.value ? 2 : 0, (Math.abs(r.value) / max) * bw);
      s += '<g data-tip="' + esc(r.tip || (r.label + ": " + (opts.money ? P(r.value) : N(r.value)))) + '">';
      s += '<rect x="0" y="' + y + '" width="' + W + '" height="' + rowH + '" fill="transparent"/>';
      s += '<text class="lbl" x="' + (lw - 10) + '" y="' + (y + rowH / 2 + 4) + '" text-anchor="end">' + esc(r.label) + "</text>";
      s += '<path d="' + roundRightBar(lw, y + 7, w, rowH - 14, 4) + '" fill="' + (r.color || "var(--accent)") + '"/>';
      s += '<text class="val" x="' + (lw + w + 8) + '" y="' + (y + rowH / 2 + 4) + '">' + esc(opts.money ? P(r.value) : N(r.value)) + (r.sub ? '<tspan fill="#7d7c76"> ' + esc(r.sub) + "</tspan>" : "") + "</text></g>";
    });
    return s + "</svg>";
  }
  /** grouped vertical bars: cats [label], series [{name,color,values}] */
  function groupBars(cats, series, opts) {
    opts = opts || {};
    const W = 620, H = 240, ml = 54, mr = 8, mt = 10, mb = 34;
    const pw = W - ml - mr, ph = H - mt - mb;
    const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
    const gw = pw / Math.max(1, cats.length), bw = Math.max(3, Math.min(34, (gw - 10) / series.length - 2));
    let s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.title || "") + '"><g class="grid">';
    for (let k = 0; k <= 4; k++) { const y = mt + ph - (k / 4) * ph; s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '"/>'; }
    s += '</g><g class="axis">';
    for (let k = 0; k <= 4; k++) { const y = mt + ph - (k / 4) * ph; s += '<text x="' + (ml - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + shortP((max * k) / 4) + "</text>"; }
    const every = Math.ceil(cats.length / 12);
    cats.forEach((c, i) => { if (i % every === 0) s += '<text x="' + (ml + gw * i + gw / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(opts.fmtCat ? opts.fmtCat(c) : c) + "</text>"; });
    s += "</g>";
    cats.forEach((c, i) => {
      const gx = ml + gw * i + (gw - (bw + 2) * series.length + 2) / 2;
      const tipRows = series.map((se) => '<span class="swatch" style="background:' + se.color + '"></span> ' + esc(se.name) + ": <b>" + P(se.values[i]) + "</b>").join("<br>");
      const diff = series.length === 2 ? "<br>Difference: <b>" + P(series[0].values[i] - series[1].values[i]) + "</b>" : "";
      s += '<g data-tip="' + esc("<b>" + esc(opts.fmtCat ? opts.fmtCat(c) : c) + "</b><br>" + tipRows + diff) + '"><rect x="' + (ml + gw * i) + '" y="' + mt + '" width="' + gw + '" height="' + ph + '" fill="transparent"/>';
      series.forEach((se, j) => { const h = (se.values[i] / max) * ph; s += '<path d="' + roundTopBar(gx + j * (bw + 2), mt + ph - h, bw, h, 4) + '" fill="' + se.color + '"/>'; });
      s += "</g>";
    });
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (mt + ph) + '" y2="' + (mt + ph) + '" stroke="#cfcfc8"/>';
    return s + "</svg>";
  }

  /* ======================= shell ======================= */
  const VIEWS = [
    ["dashboard", "Dashboard", "dashboard"], ["monitor", "Report Monitoring", "monitor"], ["upload", "Upload Reports", "upload"], ["mapping", "Data Mapping", "mapping"],
    ["recon", "Reconciliation", "recon"], ["disc", "Discrepancy Monitoring", "disc"], ["recv", "Receivables Monitoring", "recv"], ["exc", "Exception Monitoring", "file"],
    ["reports", "Reports", "reports"], ["bank", "Bank Statement", "recv"], ["settings", "Settings", "settings"], ["users", "User Management", "users"]
  ];
  function canView(k) {
    if (k === "monitor") return true;
    if (k === "exc") return canExc();
    if (!S.profile) return k !== "users";
    if (S.isAdmin) return true;
    return k !== "users" && k !== "bank" && (S.profile.tabs || []).includes(k);
  }
  const navViews = () => VIEWS.filter((v) => canView(v[0]));
  function shell() {
    const exc = S.result ? S.result.items.filter((i) => i.status !== ST.MATCHED && !i.flags.timing && !i.resolved).length : 0;
    const mode = S.demo ? '<span class="dot demo"></span>Demo mode (not saved)' : S.store.mode === "cloud" ? '<span class="dot on"></span>Secure cloud storage' : S.store.mode === "shared" ? '<span class="dot on"></span>Shared team storage' : S.store.mode === "local" ? '<span class="dot local"></span>Saved in this browser' : '<span class="dot"></span>Memory only';
    const periods = Array.from(new Set((S.result ? S.result.items : []).map((i) => i.period))).sort().reverse();
    const stations = isFocal() ? [S.profile.site] : Array.from(new Set((S.result ? S.result.items : []).map((i) => i.station).concat(S.stations.map((s) => s.code)))).sort();
    if (isFocal()) S.filter.station = S.profile.site;
    $("#app").innerHTML =
      '<div class="app"><aside class="sidebar"><div class="brandbox"><div class="t1">DOE Subsidy Recon</div><div class="t2">Site Report vs LandBank · ₱' + N(R.rateFor(S.settings, null), 2) + '/L</div></div><nav class="nav">' +
      navViews().map(([k, label, i]) => '<a href="#' + k + '" class="' + (S.view === k ? "active" : "") + '" data-nav="' + k + '">' + ic(i) + esc(label) + (k === "disc" && exc ? '<span class="badge">' + exc + "</span>" : "") + "</a>").join("") +
      '</nav><div class="sidefoot"><div class="mode">' + mode + "</div>" + (S.ro ? '<div style="margin-top:6px">View-only access</div>' : "") + (S.profile ? '<div class="who"><b>' + esc(S.profile.full_name || S.profile.email) + "</b><br>" + esc(window.Auth.roleLabel(S.profile.role)) + (S.profile.site ? " · " + esc(stationLabel(S.profile.site)) : " · All sites") + '</div><button class="btn sm" id="signout" style="margin-top:8px;width:100%">Sign out</button>' : '<div style="margin-top:6px">' + esc(S.store.mode === "shared" ? (S.names[S.me.id] || "Signed in") : (S.me.name || "Set your name in Settings")) + "</div>") + "</div></aside>" +
      '<div class="main"><div class="topbar"><h1 id="vt"></h1><div class="spacer"></div>' +
      '<label class="f">Station <select id="f-station"' + (isFocal() ? " disabled" : "") + '>' + (isFocal() ? "" : '<option value="">All stations</option>') + stations.map((s) => '<option value="' + esc(s) + '"' + (S.filter.station === s ? " selected" : "") + ">" + esc(stationLabel(s)) + "</option>").join("") + "</select></label>" +
      '<label class="f">Period <select id="f-period"><option value="">All periods</option>' + periods.map((p) => '<option value="' + p + '"' + (S.filter.period === p ? " selected" : "") + ">" + monthName(p) + "</option>").join("") + "</select></label>" +
      (S.demo ? "" : (() => { let n = 0; try { n = monNotifs().filter((x) => x.unread).length; } catch (e) { console.warn(e); } return '<button class="btn sm" id="bell" aria-label="Notifications' + (n ? ", " + n + " unread" : "") + '" title="Notifications" style="position:relative">' + ic("bell") + (n ? '<span style="position:absolute;top:-7px;right:-7px;background:var(--critical);color:#fff;border-radius:999px;font-size:10.5px;font-weight:700;padding:1px 6px">' + n + "</span>" : "") + "</button>"; })()) +
      ((S.store.mode === "shared" || S.store.mode === "cloud") && !S.demo ? '<button class="btn sm" id="refresh" title="Reload changes made by your team">Refresh</button>' : "") +
      '</div><div class="content" id="view"></div></div></div><div class="toasts" id="toasts"></div>';
    $$("[data-nav]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.nav); }));
    $("#f-station").addEventListener("change", (e) => { S.filter.station = e.target.value; S.rc.page = 0; render(); });
    $("#f-period").addEventListener("change", (e) => { S.filter.period = e.target.value; S.rc.page = 0; render(); });
    const bl = $("#bell"); if (bl) bl.addEventListener("click", openNotifs);
    const rf = $("#refresh"); if (rf) rf.addEventListener("click", async () => { rf.disabled = true; await loadAll(); recompute(); render(); toast("Reloaded latest data."); });
    const so = $("#signout"); if (so) so.addEventListener("click", async () => { so.disabled = true; await window.Auth.signOut(); location.hash = ""; location.reload(); });
  }
  function go(v) { S.view = v; try { history.replaceState(null, "", "#" + v); } catch (e) { location.hash = v; } render(); window.scrollTo(0, 0); }
  function render() {
    const keepToasts = $("#toasts") ? Array.from($("#toasts").children) : [];
    shell();
    keepToasts.forEach((t) => $("#toasts").appendChild(t));
    if (!canView(S.view)) { const nv = navViews(); S.view = nv.length ? nv[0][0] : "dashboard"; try { history.replaceState(null, "", "#" + S.view); } catch (e) { /* ignore */ } }
    const V = { dashboard: vDashboard, upload: vUpload, mapping: vMapping, recon: vRecon, disc: vDisc, recv: vRecv, reports: vReports, settings: vSettings, users: vUsers, bank: vBank, monitor: vMonitor, exc: vExc }[S.view] || vDashboard;
    const title = (VIEWS.find((x) => x[0] === S.view) || VIEWS[0])[1];
    $("#vt").textContent = title;
    const el = $("#view");
    let pre = "";
    if (S.demo) pre += '<div class="banner demo fx"><span><b>Demo mode.</b> Sample data for a fictional station — nothing is saved.</span><span class="spacer"></span><button class="btn sm" id="exit-demo">Exit demo</button></div>';
    if (S.ro && !S.demo) pre += '<div class="banner info">You have view-only access to this app. Ask the owner for Contributor access to upload or adjust records.</div>';
    el.innerHTML = pre + '<div id="vb"></div>';
    V($("#vb"));
    const ex = $("#exit-demo"); if (ex) ex.addEventListener("click", exitDemo);
  }

  /* ======================= DASHBOARD ======================= */
  function bridgeRows(items, sm) {
    const pairs = items.filter((i) => i.site && i.lb && !i.flags.suggestion);
    const singles = items.filter((i) => !(i.site && i.lb) || i.flags.suggestion);
    const sumF = (arr, f) => R.r2(arr.reduce((a, x) => a + (f(x) || 0), 0));
    const rows = [
      ["Site Report only — cut-off (LandBank report not yet loaded)", sumF(singles.filter((i) => i.site && i.flags.timing), (i) => i.siteSubsidy)],
      ["LandBank only — cut-off (belongs to another site business day)", -sumF(singles.filter((i) => i.lb && i.flags.timing), (i) => i.lbSubsidy)],
      ["Site Report only — not found in LandBank", sumF(singles.filter((i) => i.site && !i.flags.timing && i.status === ST.SITE_ONLY), (i) => i.siteSubsidy)],
      ["LandBank only — not found in Site Report", -sumF(singles.filter((i) => i.lb && !i.flags.timing && i.status === ST.LB_ONLY), (i) => i.lbSubsidy)],
      ["For verification (unconfirmed / ambiguous matches)", sumF(singles.filter((i) => i.status === ST.VERIFY), (i) => (i.siteSubsidy || 0) - (i.lbSubsidy || 0))],
      ["Subsidy differences on matched transactions", sumF(pairs.filter((i) => i.status === ST.AMOUNT), (i) => i.variance)],
      ["Rounding differences on matched transactions (within tolerance)", sumF(pairs.filter((i) => i.status !== ST.AMOUNT), (i) => i.variance)],
      ["Duplicate entries in Site Report (excluded)", sumF(items.filter((i) => i.status === ST.DUP && i.site), (i) => i.siteSubsidy)],
      ["Duplicate entries in LandBank Report (excluded)", -sumF(items.filter((i) => i.status === ST.DUP && i.lb), (i) => i.lbSubsidy)]
    ];
    const explained = R.r2(rows.reduce((a, r) => a + r[1], 0));
    return { rows, explained, unexplained: R.r2(sm.totalVariance - explained) };
  }
  function emptyState(el) {
    el.innerHTML = '<div class="card"><div class="empty">' + ic("upload").replace("<svg", '<svg style="width:40px;height:40px;color:#2a78d6"') +
      "<h3>No reports loaded yet</h3><p>Upload a DOE Subsidy Site Report and the matching LandBank report to start, or try the app with sample data first.</p>" +
      '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn primary" data-go="upload">Upload reports</button><button class="btn" id="demo-btn">Load sample data (demo)</button></div></div></div>';
    $$("[data-go]", el).forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
    $("#demo-btn", el).addEventListener("click", enterDemo);
  }
  function vDashboard(el) {
    if (!S.files.length) return emptyState(el);
    const items = scopedItems(), site = scopedRecs("site"), lb = scopedRecs("lb");
    const sm = R.summarize(items, site, lb, S.settings);
    const recv = recvRows();
    const outstanding = R.r2(recv.reduce((a, r) => a + r.outstanding, 0));
    const reimb = R.r2(recv.reduce((a, r) => a + r.reimbursed, 0));
    const br = bridgeRows(items, sm);
    const kpi = (lb, v, s, cls) => '<div class="card kpi ' + (cls || "") + '"><div class="lb">' + lb + '</div><div class="v">' + v + '</div><div class="s">' + (s || "&nbsp;") + "</div></div>";
    const rateTxt = "₱" + N(R.rateFor(S.settings, null), 2);
    const offs = S.result ? Object.entries(S.result.offsets).filter(([st]) => !S.filter.station || st === S.filter.station) : [];
    el.innerHTML = excDashCard() +
      '<div class="grid g5 gap16">' +
      kpi('<span class="swatch" style="background:var(--series-site)"></span>Site Report transactions', N(sm.siteCount), "DOE voucher sales (" + P(sm.siteSubsidy) + ")", "hl") +
      kpi('<span class="swatch" style="background:var(--series-lb)"></span>LandBank transactions', N(sm.lbCount), "Reported by LandBank (" + P(sm.lbSubsidy) + ")", "hl") +
      kpi("Site Report liters", L(sm.siteLiters), sm.siteLitersDerived ? "Implied: subsidy ÷ voucher rate (DOE10 ₱10, DOE12 ₱12)" : "From Site Report") +
      kpi("LandBank liters", sm.lbHasLiters ? L(sm.lbLiters) : "—", sm.lbHasLiters ? "Liters dispensed" : "No liters column mapped") +
      kpi("Expected subsidy", sm.lbHasLiters ? P(sm.lbExpected) : P(sm.siteExpected), sm.lbHasLiters ? "LandBank liters × voucher rate" : "Site liters × voucher rate") +
      kpi("LandBank reported amount", P(sm.lbSubsidy), "Computed discount per LandBank") +
      kpi("Matched transactions", N(sm.matchedCount), N(sm.cleanMatched) + " fully agree · " + N(sm.invoiceMismatch) + " invoice keyed differently", "good") +
      kpi("Unmatched transactions", N(sm.unmatchedCount), N(sm.timingCount) + " are cut-off/timing items", sm.unmatchedCount - sm.timingCount > 0 ? "bad" : "") +
      kpi("Total amount variance", P(sm.totalVariance), "Site − LandBank · see breakdown below", Math.abs(sm.totalVariance) > 0.005 ? "" : "good") +
      kpi("Outstanding subsidy receivable", P(outstanding), "Validated " + P(R.r2(recv.reduce((a, r) => a + r.validated, 0))) + " − reimbursed " + P(reimb), "hl") +
      "</div>" +
      '<div class="grid g2 gap16"><div class="card"><div class="hd"><h3>Why the reports differ</h3><span class="sub">Site Report − LandBank, explained</span></div><div class="bd flush"><table class="t bridge"><tbody>' +
      '<tr><td>Site Report subsidy claimed</td><td class="n">' + P(sm.siteSubsidy) + "</td></tr>" +
      '<tr><td>Less: LandBank reported</td><td class="n">' + P(-sm.lbSubsidy) + "</td></tr>" +
      '<tr class="tot"><td>Difference</td><td class="n">' + P(sm.totalVariance) + "</td></tr>" +
      br.rows.filter((r) => Math.abs(r[1]) > 0.004).map((r) => '<tr><td style="padding-left:24px" class="muted">' + esc(r[0]) + '</td><td class="n">' + P(r[1]) + "</td></tr>").join("") +
      '<tr class="tot"><td>Unexplained difference</td><td class="n ' + (Math.abs(br.unexplained) > 0.004 ? "neg" : "") + '">' + P(br.unexplained) + (Math.abs(br.unexplained) < 0.005 ? ' <span class="chip good">' + ic("check") + "Fully explained</span>" : "") + "</td></tr>" +
      '</tbody></table></div></div><div class="card"><div class="hd"><h3>Transactions by reconciliation status</h3><span class="sub">count of records</span></div><div class="bd"><div class="chart" id="ch-status"></div></div></div></div>' +
      '<div class="grid g2 gap16"><div class="card"><div class="hd"><h3>Daily subsidy — Site Report vs LandBank</h3></div><div class="bd"><div class="legend"><span><i class="swatch" style="background:var(--series-site)"></i>Site Report</span><span><i class="swatch" style="background:var(--series-lb)"></i>LandBank</span></div><div class="chart" id="ch-daily"></div></div></div>' +
      '<div class="card"><div class="hd"><h3>Subsidy receivable stages</h3><span class="sub">reported ≠ reimbursed</span></div><div class="bd"><div class="chart" id="ch-recv"></div></div></div></div>' +
      '<div class="card"><div class="hd"><h3>Data coverage & matching basis</h3></div><div class="bd"><div class="grid g2"><div><div class="small muted" style="margin-bottom:6px">Loaded periods per station</div>' + coverageHtml() + '</div><div class="small">' +
      offs.map(([st, o]) => "<div><b>" + esc(stationLabel(st)) + "</b>: LandBank clock runs <b>" + N(o.used, 1) + " min</b> ahead of the POS clock (" + (o.mode === "auto" ? "detected from " + o.n + " invoice matches" : "manual setting") + ").</div>").join("") +
      '<div class="muted" style="margin-top:8px">Matching: Level 1 invoice number → Level 2 similar invoice + same subsidy, pump amount and time (±' + S.settings.timeWindowMin + " min) → Level 3 amount + time only (" + (S.settings.autoAcceptL3 ? "auto-accepted" : "suggested for review") + "). Amount tolerance ₱" + N(S.settings.amountTol, 2) + ".</div></div></div></div></div>";
    // charts
    const stRows = R.STATUS_ORDER.map((s) => ({ label: s.charAt(0) + s.slice(1).toLowerCase(), value: sm.byStatus[s].count, tip: "<b>" + esc(s) + "</b><br>" + sm.byStatus[s].count + " records<br>Site " + P(sm.byStatus[s].site) + " · LandBank " + P(sm.byStatus[s].lb) }));
    $("#ch-status").innerHTML = hBars(stRows, { title: "Records by status", labelW: 180 }); tipLayer($("#ch-status"));
    const days = Array.from(new Set(site.map((r) => r.date).concat(lb.map((r) => r.date)))).sort();
    const sumBy = (arr, d) => R.r2(arr.filter((r) => r.date === d).reduce((a, r) => a + r.subsidy, 0));
    $("#ch-daily").innerHTML = groupBars(days, [{ name: "Site Report", color: "var(--series-site)", values: days.map((d) => sumBy(site, d)) }, { name: "LandBank", color: "var(--series-lb)", values: days.map((d) => sumBy(lb, d)) }], { title: "Daily subsidy", fmtCat: (d) => d.slice(5) }); tipLayer($("#ch-daily"));
    const appr = R.r2(recv.reduce((a, r) => a + r.approved, 0)), val = R.r2(recv.reduce((a, r) => a + r.validated, 0));
    $("#ch-recv").innerHTML = hBars([
      { label: "Claimed (Site Report)", value: sm.nonDupSiteSubsidy }, { label: "Reported by LandBank", value: sm.nonDupLbSubsidy },
      { label: "Validated (matched)", value: val }, { label: "Approved", value: appr }, { label: "Actually reimbursed", value: reimb }, { label: "Outstanding", value: outstanding }
    ], { money: true, labelW: 170, title: "Receivable stages" }); tipLayer($("#ch-recv"));
  }
  function coverageHtml() {
    const byStation = {};
    for (const f of S.files) { if (!f._norm) continue; for (const st of f._norm.stations) { if (S.filter.station && st !== S.filter.station) continue; (byStation[st] = byStation[st] || { site: [], lb: [] })[f.side].push(f._norm.cov); } }
    const fmt = (c, side) => side === "site" ? R.msToDT(c.start).slice(0, 16) + " → " + R.msToDT(c.end).slice(0, 16) : R.msToDate(c.start) + (R.msToDate(c.end) !== R.msToDate(c.start) ? " → " + R.msToDate(c.end) : "");
    const keys = Object.keys(byStation);
    if (!keys.length) return '<div class="muted small">No processed files.</div>';
    return keys.map((st) => '<div class="small" style="margin-bottom:8px"><b>' + esc(stationLabel(st)) + '</b><div class="muted">Site Report: ' + (byStation[st].site.sort((a, b) => a.start - b.start).map((c) => fmt(c, "site")).join("; ") || "none") + "</div><div class=\"muted\">LandBank: " + (byStation[st].lb.sort((a, b) => a.start - b.start).map((c) => fmt(c, "lb")).join("; ") || "none") + "</div></div>").join("");
  }

  /* ======================= UPLOAD ======================= */
  function vUpload(el) {
    el.innerHTML =
      '<div class="grid g2 gap16">' +
      ["site", "lb"].map((side) => '<div class="drop" data-side="' + side + '" tabindex="0" role="button">' + ic("cloud").replace("<svg", '<svg class="ic"') + "<h3>" + (side === "site" ? "DOE Subsidy Site Report" : "LandBank Report") + "</h3><p>Drag & drop or click · Excel (.xlsx/.xls) or CSV · several days at once" + (side === "lb" ? "<br>Password-protected files are decrypted in your browser" : "") + '</p><input type="file" multiple accept=".xlsx,.xls,.csv,.xlsm" class="hidden"></div>').join("") +
      "</div>" +
      zeroBanner() + dupFilesBanner() +
      (S.staged.length ? stagedHtml() : "") +
      '<div class="card gap16"><div class="hd"><h3>Uploaded reports</h3><span class="sub">' + S.files.length + ' files · originals are kept unchanged</span><span class="grow"></span><button class="btn sm" id="run-btn"' + (S.files.length ? "" : " disabled") + ">Run reconciliation</button></div><div class=\"bd flush\" id=\"files-tbl\">" + filesTable() + '</div><div id="run-progress" class="bd hidden"></div></div>' +
      '<div class="card"><div class="hd"><h3>Sample data</h3><span class="sub">fictional DEMO STATION · 2 business days · every discrepancy type</span></div><div class="bd row"><button class="btn" id="demo-btn">Load sample data (demo mode)</button><button class="btn" id="sample-dl">' + ic("dl") + 'Download sample files (.zip)</button><span class="small muted">Demo mode runs in memory and does not touch your saved data.</span></div></div>';
    $$("[data-fixmap]", el).forEach((b) => b.addEventListener("click", () => { S.mapSel = b.dataset.fixmap; go("mapping"); }));
    const zh = $("#zero-hide", el); if (zh) zh.addEventListener("click", () => { const h = zeroHidden(); for (const f of S.files) if (f.side === "site" && f._norm && f._norm.count === 0) h.add(f.id); lsSet(zeroKey(), Array.from(h)); toast("Warning hidden for these files."); render(); });
    $$(".drop", el).forEach((d) => {
      const inp = $("input", d);
      d.addEventListener("click", () => { if (canChange()) inp.click(); });
      d.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (canChange()) inp.click(); } });
      inp.addEventListener("change", () => { stageFiles(Array.from(inp.files), d.dataset.side); inp.value = ""; });
      d.addEventListener("dragover", (e) => { e.preventDefault(); d.classList.add("over"); });
      d.addEventListener("dragleave", () => d.classList.remove("over"));
      d.addEventListener("drop", (e) => { e.preventDefault(); d.classList.remove("over"); if (canChange()) stageFiles(Array.from(e.dataTransfer.files), d.dataset.side); });
    });
    $("#demo-btn", el).addEventListener("click", enterDemo);
    $("#sample-dl", el).addEventListener("click", downloadSamples);
    $("#run-btn", el).addEventListener("click", () => runWithProgress());
    bindStaged(el); bindFilesTable(el);
  }
  const fkey = (s) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const zeroKey = () => "doeRecon.zeroHidden." + ((S.me && S.me.id) || "local");
  const zeroHidden = () => new Set(lsGet(zeroKey(), []));
  function zeroBanner() {
    const hidden = zeroHidden(), zero = S.files.filter((f) => f.side === "site" && f._norm && f._norm.count === 0 && !f._dup && !hidden.has(f.id));
    if (!zero.length) return "";
    return '<div class="banner err fx"><span><b>' + zero.length + " Site Report file(s) have 0 DOE subsidy rows:</b> " + esc(zero.map((f) => f.name).join(", ")) + ". None of their rows match the DOE filter (MOP Name: " + esc((S.settings.siteFilters.mop || []).join(", ") || "any") + "; Reference Code: " + esc((S.settings.siteFilters.refCode || []).join(", ") || "any") + "). No need to re-upload — fix the filter and the files update automatically.</span><span class=\"spacer\"></span><button class=\"btn sm\" data-fixmap=\"" + esc(mapKey(zero[0])) + "\">Fix filter</button><button class=\"btn sm ghost\" id=\"zero-hide\" title=\"Hide this warning for these files. It comes back if another file has 0 DOE rows.\">Hide</button></div>";
  }
  function filesTable() {
    if (!S.files.length) return '<div class="empty small">No reports uploaded yet.</div>';
    return '<div class="tbl-wrap"><table class="t"><thead><tr><th>Report</th><th>File</th><th>Station</th><th>Coverage</th><th class="n">Rows</th><th class="n">DOE rows used</th><th class="n">Subsidy</th><th>Status</th><th>Uploaded</th><th></th></tr></thead><tbody>' +
      S.files.map((f) => {
        const n = f._norm;
        const dupOf = f.excluded ? S.files.find((x) => x.id === f.excluded.dupOf) : null;
        if (f.excluded) return '<tr style="opacity:.7"><td><span class="chip neutral">' + (f.side === "site" ? "Site Report" : "LandBank") + '</span></td><td><div style="font-weight:500;text-decoration:line-through">' + esc(f.name) + '</div><div class="xs muted">uploaded ' + esc(fmtTs(f.uploadedAt)) + (f.userName ? " by " + esc(f.userName) : "") + '</div></td><td colspan="5" class="small"><span class="chip warn">Duplicate upload — not counted</span> Same transactions as ' + esc(dupOf ? dupOf.name + " (uploaded " + fmtTs(dupOf.uploadedAt) + (dupOf.userName ? " by " + dupOf.userName : "") + ")" : f.excluded.dupOfName || "another upload") + '. Excluded ' + esc(fmtTs(f.excluded.ts)) + (f.excluded.by ? " by " + esc(f.excluded.by) : "") + (f.excluded.reason ? " — " + esc(f.excluded.reason) : "") + '. The rows are kept unchanged.</td><td></td><td class="small">' + esc(fmtTs(f.uploadedAt)) + "</td><td>" + (canChange() ? '<button class="btn sm ghost" data-dupres="' + esc(f.id) + '">Restore</button>' : "") + "</td></tr>";
        const status = f.incomplete ? '<span class="chip critical">Incomplete in storage</span>' : f._missing && f._missing.length ? '<span class="chip critical">' + ic("x") + "Missing: " + esc(f._missing.join(", ")) + "</span>" : f._dup && n && n.count === 0 ? '<span class="chip warn">All ' + N(f._dup.count) + " transactions already in " + esc(f._dup.files.map((id) => (S.files.find((x) => x.id === id) || {}).name || id).join(", ")) + "</span>" : n && n.count === 0 ? '<span class="chip critical" title="No rows were counted. Open Data Mapping to check the DOE filter.">' + ic("x") + (f.side === "site" ? "0 DOE rows – check filter" : "No usable rows") + "</span>" : n && n.issues.length ? '<span class="chip warn">' + ic("warn") + n.issues.length + " row issue(s)</span>" : '<span class="chip good">' + ic("check") + "Ready</span>";
        const dupChip = f._dup && n && n.count > 0 ? '<div class="xs" style="margin-top:3px;color:var(--warn-ink, #8a5a00)">' + N(f._dup.count) + " repeated transaction(s) not counted (" + P(f._dup.subsidy) + ") — already in " + esc(f._dup.files.map((id) => (S.files.find((x) => x.id === id) || {}).name || id).join(", ")) + "</div>" : "";
        const cov = n && n.cov ? (f.side === "site" ? R.msToDT(n.cov.start).slice(0, 16) + " → " + R.msToDT(n.cov.end).slice(0, 16) : R.msToDate(n.cov.start) + (R.msToDate(n.cov.end) !== R.msToDate(n.cov.start) ? " → " + R.msToDate(n.cov.end) : "")) : "—";
        return '<tr><td><span class="chip ' + (f.side === "site" ? "info" : "serious") + '" style="' + (f.side === "lb" ? "background:#fdeee7" : "") + '">' + (f.side === "site" ? "Site Report" : "LandBank") + "</span>" + (f.encrypted ? ' <span class="tag" title="Password-protected original">' + ic("lock").replace("<svg", '<svg style="width:10px;height:10px;vertical-align:-1px"') + " encrypted</span>" : "") +
          '</td><td><div style="font-weight:500">' + esc(f.name) + '</div><div class="xs muted">' + esc(f.sheet) + " · header row " + f.headerRow + '</div></td><td class="small">' + esc(n ? n.stations.map(stationLabel).join(", ") : "—") + '</td><td class="small">' + cov + '</td><td class="n">' + N(f.rowCount) + '</td><td class="n">' + (n ? N(n.count) : "—") + '</td><td class="n">' + (n ? P(n.subsidy) : "—") + "</td><td>" + status + dupChip + '</td><td class="small">' + fmtTs(f.uploadedAt) + '<div class="xs muted">' + esc(who(f)) + '</div></td><td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-prev="' + f.id + '">Preview</button><button class="btn sm danger" data-rm="' + f.id + '">Remove</button></td></tr>';
      }).join("") + "</tbody></table></div>";
  }
  /** Pairs of uploads with identical contents (re-exports or the same report uploaded twice). */
  function dupFilePairs() {
    const by = new Map(), out = [];
    for (const f of S.files) { if (f.excluded || f.incomplete) continue; const k = f.side + "|" + contentKey(f); if (by.has(k)) out.push([by.get(k), f]); else by.set(k, f); }
    return out;
  }
  function dupFilesBanner() {
    const pairs = dupFilePairs().filter(([a]) => !S.filter.station || (a._norm && a._norm.stations.includes(S.filter.station)) || fileStation(a) === S.filter.station);
    if (!pairs.length) return "";
    return '<div class="banner demo gap16"><div style="flex:1"><b>' + pairs.length + " report(s) were uploaded twice</b> with exactly the same transactions (different file, same rows). The second copy is already not counted; mark it as a duplicate to tidy the list. Nothing is deleted and it can be restored." +
      '<table class="t" style="margin-top:8px;background:#fff"><thead><tr><th>Kept (first upload)</th><th>Duplicate copy</th><th class="n">Rows</th><th></th></tr></thead><tbody>' +
      pairs.map(([a, b]) => '<tr><td class="small">' + esc(a.name) + '<div class="xs muted">' + esc(fmtTs(a.uploadedAt)) + (a.userName ? " · " + esc(a.userName) : "") + '</div></td><td class="small">' + esc(b.name) + '<div class="xs muted">' + esc(fmtTs(b.uploadedAt)) + (b.userName ? " · " + esc(b.userName) : "") + '</div></td><td class="n">' + N(b.rowCount) + "</td><td>" + (canChange() ? '<button class="btn sm" data-dupx="' + esc(b.id) + '" data-dupof="' + esc(a.id) + '">Mark as duplicate</button>' : "") + "</td></tr>").join("") + "</tbody></table></div></div>";
  }
  async function excludeDupFile(id, dupOfId) {
    const f = S.files.find((x) => x.id === id), o = S.files.find((x) => x.id === dupOfId); if (!f || !o) return;
    if (contentKey(f) !== contentKey(o)) return toast("These two uploads are not identical — nothing was changed. Review them in Reconciliation instead.", "err");
    const ok = await confirmBox("Mark " + f.name + " as a duplicate?", "<p>Its " + N(f.rowCount) + " rows are identical to <b>" + esc(o.name) + "</b> (uploaded " + esc(fmtTs(o.uploadedAt)) + (o.userName ? " by " + esc(o.userName) : "") + "), which stays as the counted copy.</p><p>The duplicate is <b>not deleted</b>: its rows stay stored unchanged and it can be restored at any time. This is recorded in the activity log.</p>", "Mark as duplicate", { reason: "Reason" });
    if (!ok) return;
    const me = (S.profile && (S.profile.full_name || S.profile.email)) || S.me.name || "";
    const excluded = { dupOf: o.id, dupOfName: o.name, by: me, ts: nowIso(), reason: ok.reason || "Same report uploaded twice", rows: f.rowCount };
    const meta = Object.assign({}, f); ["rows", "incomplete", "_norm", "_missing", "_dup", "_ck", "_ckN", "_stDup", "id", "_site"].forEach((k) => delete meta[k]); meta.excluded = excluded;
    if (!(await put("files", f.id, clean(meta)))) return;
    f.excluded = excluded; S._mon = null;
    await audit("DUPLICATE_EXCLUDE", "Marked " + (f.side === "site" ? "Site Report" : "LandBank Report") + " " + f.name + " (uploaded " + fmtTs(f.uploadedAt) + (f.userName ? " by " + f.userName : "") + ", " + f.rowCount + " rows) as a duplicate of " + o.name + " (uploaded " + fmtTs(o.uploadedAt) + "). All rows identical; not counted. Rows kept unchanged. Reason: " + excluded.reason, f.id);
    recompute(); render(); toast("Marked as duplicate. Reconciliation updated.", "ok");
  }
  async function restoreDupFile(id) {
    const f = S.files.find((x) => x.id === id); if (!f || !f.excluded) return;
    const ok = await confirmBox("Restore " + f.name + "?", "<p>It will be part of the reconciliation again. Transactions that are exact copies of another upload are still counted only once.</p>", "Restore", { reason: "Reason" });
    if (!ok) return;
    const meta = Object.assign({}, f); ["rows", "incomplete", "_norm", "_missing", "_dup", "_ck", "_ckN", "_stDup", "id", "_site", "excluded"].forEach((k) => delete meta[k]);
    meta.restored = { from: f.excluded, by: (S.profile && (S.profile.full_name || S.profile.email)) || S.me.name || "", ts: nowIso(), reason: ok.reason || "" };
    if (!(await put("files", f.id, clean(meta)))) return;
    delete f.excluded; f.restored = meta.restored; S._mon = null;
    await audit("DUPLICATE_RESTORE", "Restored " + f.name + " (previously marked as a duplicate). Reason: " + (ok.reason || ""), f.id);
    recompute(); render(); toast("Restored. Reconciliation updated.", "ok");
  }
  function bindFilesTable(el) {
    $$("[data-dupx]", el).forEach((b) => b.addEventListener("click", () => excludeDupFile(b.dataset.dupx, b.dataset.dupof)));
    $$("[data-dupres]", el).forEach((b) => b.addEventListener("click", () => restoreDupFile(b.dataset.dupres)));
    $$("[data-prev]", el).forEach((b) => b.addEventListener("click", () => previewFile(S.files.find((f) => f.id === b.dataset.prev))));
    $$("[data-rm]", el).forEach((b) => b.addEventListener("click", () => removeFile(b.dataset.rm)));
  }
  function previewFile(f, staged) {
    const map = S.mappings[mapKey(f)] || R.autoMap(f.headers, f.meta, f.side);
    const miss = R.missingRequired(map, f.side);
    const n = f._norm;
    const rows = f.rows.slice(0, 15);
    const mappedCols = new Set(Object.values(map).filter((m) => m && m.col != null).map((m) => m.col));
    modal('<div class="mh"><h3>' + esc(f.name) + '</h3><span class="chip ' + (f.side === "site" ? "info" : "serious") + '">' + (f.side === "site" ? "Site Report" : "LandBank Report") + '</span><span class="grow"></span><button class="btn sm ghost" data-close>' + ic("x") + '</button></div><div class="mb">' +
      (miss.length ? '<div class="banner err">Required field(s) not found: <b>' + esc(miss.join(", ")) + "</b>. Assign them in Data Mapping — the app will not guess or invent these values.</div>" : "") +
      (Object.keys(f.meta || {}).length ? '<dl class="kv" style="margin-bottom:12px">' + Object.entries(f.meta).map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>").join("") + "</dl>" : "") +
      '<div class="small muted" style="margin-bottom:6px">Sheet "' + esc(f.sheet) + '", header detected on row ' + f.headerRow + ", " + N(f.rowCount) + " data rows. Highlighted columns are mapped." + (n ? " " + N(n.count) + " rows qualify as DOE subsidy transactions." : "") + '</div>' +
      '<div class="tbl-wrap" style="max-height:52vh"><table class="t"><thead><tr><th>Row</th>' + f.headers.map((h, j) => '<th style="' + (mappedCols.has(j) ? "background:#e9f1fb;color:#1c5cab" : "") + '">' + esc(h) + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => "<tr><td class=\"muted\">" + r.n + "</td>" + r.c.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" +
      (n && n.issues.length ? '<div style="margin-top:12px"><b class="small">Row issues</b><ul class="small">' + n.issues.slice(0, 30).map((i) => "<li>Row " + i.row + ": " + esc(i.msg) + "</li>").join("") + "</ul></div>" : "") +
      (n && Object.keys(n.excluded).length ? '<div class="small muted" style="margin-top:8px">Excluded by Site Report filter (not DOE subsidy): ' + Object.entries(groupExcluded(n.excluded)).map(([k, v]) => esc(k) + " (" + v + ")").join(", ") + "</div>" : "") +
      '</div><div class="mf"><button class="btn" data-close>Close</button></div>', { wide: true });
  }
  function groupExcluded(ex) { const g = {}; for (const [k, v] of Object.entries(ex)) { const name = k.split(" / ")[0]; g[name] = (g[name] || 0) + v; } return g; }

  async function removeFile(id) {
    if (!canChange()) return;
    const f = S.files.find((x) => x.id === id); if (!f) return;
    const touches = S.result ? S.result.items.filter((i) => (i.site && i.site.fileId === id) || (i.lb && i.lb.fileId === id)) : [];
    const lockedP = Array.from(new Set(touches.filter(locked).map((i) => i.station + " " + i.period)));
    if (lockedP.length) { toast("This file is part of a finalized reconciliation (" + lockedP.join(", ") + "). Reopen the period first.", "err"); return; }
    const ok = await confirmBox("Remove " + f.name + "?", "<p>The file and its " + N(f.rowCount) + " rows will be removed from the reconciliation. Manual matches and notes stay on record. This is logged in the audit trail.</p>", "Remove file", { danger: true, reason: "Reason for removal" });
    if (!ok) return;
    const chunkIds = Array.from({ length: f.chunkCount || 0 }, (_, i) => f.id + "_" + i);
    for (const c of chunkIds) await del("chunks", c);
    await del("files", f.id);
    await audit("FILE_REMOVE", "Removed " + (f.side === "site" ? "Site Report" : "LandBank Report") + " file " + f.name + " (" + f.rowCount + " rows). Reason: " + ok.reason, f.id);
    S.files = S.files.filter((x) => x.id !== id);
    recompute(); render(); toast("File removed.");
  }

  /* ---------- staging (preview before processing) ---------- */
  async function hashHex(bytes) {
    try { const d = await crypto.subtle.digest("SHA-256", bytes); return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join(""); }
    catch (e) { return window.sha1(bytes); }
  }
  function passwordPrompt(fileName, code, failed) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal('<div class="mh"><h3>' + ic("lock").replace("<svg", '<svg style="width:18px;height:18px"') + " Password required</h3></div><div class=\"mb\"><p class=\"small\"><b>" + esc(fileName) + "</b> is password-protected" + (code ? " (station " + esc(code) + ")" : "") + ". The password is used only in this browser to open the file.</p>" +
        (failed ? '<div class="banner err">' + esc(failed) + "</div>" : "") +
        '<input type="password" id="pw" style="width:100%" autocomplete="off" placeholder="Password"><label class="row small" style="margin-top:10px"><input type="checkbox" id="pw-rem"> Remember for station ' + esc(code || "(from file name)") + ' on this device only</label></div><div class="mf"><button class="btn" data-close>Skip file</button><button class="btn primary" id="pw-ok">Open</button></div>',
        { onClose: () => { if (!done) resolve(null); }, sticky: true });
      const ok = () => { done = true; const v = $("#pw", m.el).value; const rem = $("#pw-rem", m.el).checked; m.close(); resolve({ pw: v, remember: rem }); };
      $("#pw-ok", m.el).addEventListener("click", ok);
      $("#pw", m.el).addEventListener("keydown", (e) => { if (e.key === "Enter") ok(); });
    });
  }
  async function decryptFile(bytes, fileName) {
    const code = R.stationFromFileName(fileName);
    const saved = lsGet("doeRecon.passwords", {});
    const tpl = lsGet("doeRecon.pwTemplate", "");
    const tries = [];
    if (code && saved[code]) tries.push(saved[code]);
    if (tpl && code) tries.push(tpl.replace(/\{station\}/gi, code));
    for (const pw of tries) { try { return window.OfficeDecrypt.decrypt(bytes, pw); } catch (e) { if (e.code !== "BAD_PASSWORD") throw e; } }
    let failed = tries.length ? "The saved password did not open this file." : "";
    for (;;) {
      const ans = await passwordPrompt(fileName, code, failed);
      if (!ans) return null;
      try {
        const out = window.OfficeDecrypt.decrypt(bytes, ans.pw);
        if (ans.remember && code) { saved[code] = ans.pw; lsSet("doeRecon.passwords", saved); }
        return out;
      } catch (e) { if (e.code !== "BAD_PASSWORD") throw e; failed = "Incorrect password — please try again."; }
    }
  }
  async function readUpload(file, sideHint, bytesIn) {
    const bytes = bytesIn || new Uint8Array(await file.arrayBuffer());
    const hash = await hashHex(bytes);
    const dupe = S.files.find((f) => f.hash === hash) || S.staged.find((f) => f.hash === hash);
    if (dupe) throw new Error("Identical file already " + (dupe.uploadedAt ? "uploaded on " + fmtTs(dupe.uploadedAt) + " (" + dupe.name + ")" : "staged") + ". Duplicate upload blocked to prevent double counting. Mapping and filter changes apply to uploaded files automatically, so there is no need to re-upload; to replace the file, remove it first.");
    let wb, encrypted = false;
    const isCsv = /\.csv$/i.test(file.name) || (bytes[0] !== 0x50 && bytes[0] !== 0xd0 && bytes[0] !== 0x09);
    if (window.OfficeDecrypt.isEncrypted(bytes)) {
      encrypted = true;
      const plain = await decryptFile(bytes, file.name);
      if (!plain) return null;
      wb = XLSX.read(plain, { type: "array" });
    } else if (isCsv) {
      wb = XLSX.read(new TextDecoder("utf-8").decode(bytes), { type: "string", raw: true });
    } else wb = XLSX.read(bytes, { type: "array" });
    const p = R.parseWorkbook(wb, XLSX);
    if (!p) throw new Error("Could not find a header row with recognizable columns (e.g. Date, Invoice, Amount). Check that this is a Site Report or LandBank report.");
    const ck = contentKey({ headers: p.headers, rows: p.rows });
    const same = S.files.find((f) => !f.excluded && contentKey(f) === ck) || S.staged.find((f) => contentKey(f) === ck);
    if (same) throw new Error("This report was already " + (same.uploadedAt ? "uploaded on " + fmtTs(same.uploadedAt) + (same.userName ? " by " + same.userName : "") + " as " + same.name : "added to this batch as " + same.name) + " — same transactions, row for row (only the file itself differs). Not saved again, so nothing is counted twice.");
    let side = sideHint, note = "";
    if (p.side !== sideHint) { side = p.side; note = "Looks like a " + (p.side === "site" ? "Site Report" : "LandBank report") + " — filed under that report type."; }
    return { id: uid(), name: file.name, side, hash, size: bytes.length, encrypted, sheet: p.sheet, headerRow: p.headerRow, headers: p.headers, meta: p.meta, rows: p.rows, rowCount: p.rows.length, note };
  }
  async function stageFiles(list, sideHint) {
    if (!list.length) return;
    for (const file of list) {
      try {
        toast("Reading " + file.name + "…");
        await tick();
        const f = await readUpload(file, sideHint);
        if (!f) { toast("Skipped " + file.name + " (no password).", "err"); continue; }
        S.staged.push(f);
        if (f.note) toast(file.name + ": " + f.note);
      } catch (e) { toast(file.name + ": " + (e.message || e), "err"); }
    }
    if (S.view === "upload") render();
  }
  /** Transactions of a staged file that are already uploaded (exact duplicates). */
  function stagedDupInfo(f) {
    try {
      const map = S.mappings[mapKey(f)] || R.autoMap(f.headers, f.meta, f.side);
      if (R.missingRequired(map, f.side).length || !S._fp) return null;
      const n = R.normalizeFile(f, map, effSettings());
      const earlier = new Set(); for (const g of S.staged) { if (g === f) break; const mg = S.mappings[mapKey(g)] || R.autoMap(g.headers, g.meta, g.side); if (!R.missingRequired(mg, g.side).length) for (const r of R.normalizeFile(g, mg, effSettings()).records) earlier.add(txFingerprint(r)); }
      const dup = n.records.filter((r) => { const fp = txFingerprint(r); return S._fp.has(fp) || earlier.has(fp); }).length;
      return { total: n.records.length, dup };
    } catch (e) { return null; }
  }
  function stagedHtml() {
    return '<div class="card gap16" style="border-color:#c3d8f3"><div class="hd"><h3>Ready to process — review before saving</h3><span class="sub">' + S.staged.length + ' file(s)</span><span class="grow"></span><button class="btn" id="stg-clear">Discard</button><button class="btn primary" id="stg-go">Save & reconcile</button></div><div class="bd flush"><table class="t"><thead><tr><th>Report</th><th>File</th><th>Detected header</th><th class="n">Rows</th><th>Required fields</th><th>Report info</th>' + (S.store.mode === "cloud" ? "<th>Branch</th>" : "") + '<th></th></tr></thead><tbody>' +
      S.staged.map((f) => {
        const map = S.mappings[mapKey(f)] || R.autoMap(f.headers, f.meta, f.side);
        const miss = R.missingRequired(map, f.side);
        const di = stagedDupInfo(f); f._stDup = di;
        const dupNote = di && di.dup ? '<div class="small" style="color:' + (di.dup === di.total ? "var(--critical-ink)" : "var(--warn-ink, #8a5a00)") + '">' + (di.dup === di.total ? "All " + N(di.total) + " transactions are already uploaded — this file will not be saved." : N(di.dup) + " of " + N(di.total) + " transactions are already uploaded and will not be counted again; " + N(di.total - di.dup) + " new.") + "</div>" : "";
        return '<tr><td><select data-side="' + f.id + '"><option value="site"' + (f.side === "site" ? " selected" : "") + '>Site Report</option><option value="lb"' + (f.side === "lb" ? " selected" : "") + ">LandBank</option></select></td><td>" + esc(f.name) + (f.encrypted ? ' <span class="tag">decrypted</span>' : "") + dupNote + '</td><td class="small">Sheet "' + esc(f.sheet) + '", row ' + f.headerRow + ' · ' + f.headers.length + ' columns</td><td class="n">' + N(f.rowCount) + "</td><td>" + (miss.length ? '<span class="chip critical">Missing: ' + esc(miss.join(", ")) + "</span>" : '<span class="chip good">' + ic("check") + "All found</span>") + '</td><td class="small muted">' + esc(Object.entries(f.meta || {}).filter(([k]) => /site|period|start|end/i.test(k)).map(([k, v]) => k + ": " + v).join(" · ")) + '</td>' + (S.store.mode === "cloud" ? "<td>" + stagedBranch(f) + "</td>" : "") + '<td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-sprev="' + f.id + '">Preview</button><button class="btn sm ghost" data-sdel="' + f.id + '">' + ic("x") + "</button></td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }
  /** Branch a staged file will be saved under: Site Focals always their own; others the station read from the
      file, or (when the file doesn't say) the branch they pick here. */
  function stagedBranch(f) {
    if (isFocal()) return esc(stationLabel(S.profile.site));
    const det = fileStation(f);
    if (det) return esc(stationLabel(det)) + ' <span class="small muted">(from file)</span>';
    const opts = (S.sitesList.length ? S.sitesList.map((x) => [x.code, x.name + " (" + x.code + ")"]) : S.stations.map((x) => [x.code, stationLabel(x.code)]));
    return '<select data-ssite="' + f.id + '"><option value="">— choose branch —</option>' + opts.map(([c, l]) => '<option value="' + esc(c) + '"' + (f.siteSel === c ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>";
  }
  function bindStaged(el) {
    if (!S.staged.length) return;
    $$("select[data-ssite]", el).forEach((sel) => sel.addEventListener("change", () => { const f = S.staged.find((x) => x.id === sel.dataset.ssite); if (f) f.siteSel = sel.value; }));
    $("#stg-clear", el).addEventListener("click", () => { S.staged = []; render(); });
    $("#stg-go", el).addEventListener("click", () => commitStaged());
    $$("[data-sprev]", el).forEach((b) => b.addEventListener("click", () => previewFile(S.staged.find((f) => f.id === b.dataset.sprev), true)));
    $$("[data-sdel]", el).forEach((b) => b.addEventListener("click", () => { S.staged = S.staged.filter((f) => f.id !== b.dataset.sdel); render(); }));
    $$("select[data-side]", el).forEach((s) => s.addEventListener("change", () => { const f = S.staged.find((x) => x.id === s.dataset.side); f.side = s.value; render(); }));
  }
  function chunkRows(rows) {
    const out = []; let cur = [], size = 0;
    for (const r of rows) { const s = JSON.stringify(r).length; if (cur.length && size + s > 150000) { out.push(cur); cur = []; size = 0; } cur.push(r); size += s; }
    if (cur.length) out.push(cur);
    return out;
  }
  async function commitStaged(silent) {
    if (!canChange()) return;
    const list = S.staged.slice();
    const prog = $("#run-progress");
    const steps = list.map((f) => "Saving " + f.name).concat(["Linking stations", "Normalizing transactions", "Matching & classifying", "Updating receivables"]);
    let k = 0;
    const show = () => { if (!prog) return; prog.classList.remove("hidden"); prog.innerHTML = '<div class="progress" style="margin-bottom:10px"><div style="width:' + Math.round((k / steps.length) * 100) + '%"></div></div><div class="steps">' + steps.map((s, i) => '<div class="step ' + (i < k ? "done" : i === k ? "run" : "") + '"><span class="b">' + (i < k ? "✓" : i + 1) + "</span>" + esc(s) + "</div>").join("") + "</div>"; };
    show();
    for (const f of list) {
      const di = stagedDupInfo(f);
      if (di && di.total && di.dup === di.total) {
        toast(f.name + ": all " + di.total + " transactions were already uploaded. The file was not saved.", "warn");
        await audit("UPLOAD_DUPLICATE_BLOCKED", "Not saved: " + f.name + " — all " + di.total + " transactions are already uploaded (exact duplicates).", f.id);
        S.staged = S.staged.filter((x) => x.id !== f.id); k++; show(); continue;
      }
      if (di && di.dup) toast(f.name + ": " + di.dup + " transaction(s) were already uploaded and will not be counted again; " + (di.total - di.dup) + " new.", "warn");
      if (S.store.mode === "cloud") {
        const stn = fileStation(f);
        if (isFocal() && stn && stn !== S.profile.site) {
          toast(f.name + " is for station " + stationLabel(stn) + ", not your site (" + stationLabel(S.profile.site) + "). It was not saved.", "err");
          await audit("UPLOAD_BLOCKED", "Blocked upload of " + f.name + ": file is for station " + stn + ", user is assigned to " + S.profile.site + ".", f.id);
          S.staged = S.staged.filter((x) => x.id !== f.id); k++; show(); continue;
        }
        if (!isFocal() && !S.isAdmin && !stn && !f.siteSel) { toast("Choose the branch for " + f.name + " in the Branch column, then click Save again.", "err"); k++; show(); continue; }
        S.fileSite[f.id] = isFocal() ? S.profile.site : (stn || f.siteSel || "unassigned");
      }
      const key = mapKey(f);
      if (!S.mappings[key]) { const m = R.autoMap(f.headers, f.meta, f.side); S.mappings[key] = m; await put("mappings", key, { side: f.side, headers: f.headers, map: m }); await audit("MAPPING_AUTO", "Auto-detected column mapping for " + (f.side === "site" ? "Site Report" : "LandBank") + " layout (" + f.headers.length + " columns) from " + f.name, key); }
      const chunks = chunkRows(f.rows);
      const meta = clean(Object.assign({ name: f.name, side: f.side, hash: f.hash, size: f.size, encrypted: f.encrypted, sheet: f.sheet, headerRow: f.headerRow, headers: f.headers, meta: f.meta, rowCount: f.rowCount, chunkCount: chunks.length, uploadedAt: nowIso() }, stamp()));
      delete meta.ts;
      let ok = true;
      for (let i = 0; i < chunks.length && ok; i++) ok = await put("chunks", f.id + "_" + i, { fileId: f.id, idx: i, rows: chunks[i] });
      if (ok) ok = await put("files", f.id, meta);
      if (!ok) { toast("Upload of " + f.name + " was not saved.", "err"); break; }
      S.files.push(Object.assign({ id: f.id, rows: f.rows }, meta));
      S.staged = S.staged.filter((x) => x.id !== f.id);
      try { const mp = S.mappings[mapKey(f)]; if (mp && S._fp) for (const r of R.normalizeFile(f, mp, effSettings()).records) S._fp.add(txFingerprint(r)); } catch (e) { /* recomputed below */ }
      await audit("FILE_UPLOAD", "Uploaded " + (f.side === "site" ? "Site Report" : "LandBank Report") + " " + f.name + " — " + f.rowCount + " rows, sheet \"" + f.sheet + "\"" + (f.encrypted ? ", password-protected original" : "") + ". SHA-256 " + f.hash.slice(0, 16) + "…" + (di && di.dup ? " " + di.dup + " of " + di.total + " transactions were already uploaded and are not counted again." : ""), f.id);
      k++; show(); await tick();
    }
    await autoLinkStations(); await retagFiles(); k++; show(); await tick();
    await runWithProgress(true, () => { k = steps.length - 3; show(); }, (n) => { k = steps.length - 3 + n; show(); });
    if (!silent) toast("Reconciliation updated.", "ok");
  }
  async function runWithProgress(fromCommit, onStart, onStep) {
    if (!fromCommit) {
      const prog = $("#run-progress"); const steps = ["Normalizing " + S.files.length + " files", "Matching (Level 1 → 3) & classifying", "Updating receivables & dashboard"];
      let k = 0;
      const show = () => { if (!prog) return; prog.classList.remove("hidden"); prog.innerHTML = '<div class="progress" style="margin-bottom:10px"><div style="width:' + Math.round((k / steps.length) * 100) + '%"></div></div><div class="steps">' + steps.map((s, i) => '<div class="step ' + (i < k ? "done" : i === k ? "run" : "") + '"><span class="b">' + (i < k ? "✓" : i + 1) + "</span>" + esc(s) + "</div>").join("") + "</div>"; };
      onStart = () => { k = 0; show(); }; onStep = (n) => { k = n; show(); };
    }
    onStart && onStart(); await tick(); await new Promise((r) => setTimeout(r, 120));
    recompute(); onStep && onStep(1); await new Promise((r) => setTimeout(r, 120));
    const sm = R.summarize(S.result.items, S.site, S.lb, S.settings); onStep && onStep(2); await new Promise((r) => setTimeout(r, 120));
    onStep && onStep(3);
    if (!fromCommit) { await audit("RECON_RUN", "Reconciliation run: " + sm.siteCount + " site / " + sm.lbCount + " LandBank transactions, " + sm.matchedCount + " matched, " + sm.unmatchedCount + " unmatched, variance " + P(sm.totalVariance) + "."); toast("Reconciliation complete: " + sm.matchedCount + " matched, " + sm.unmatchedCount + " unmatched.", "ok"); }
    setTimeout(() => render(), 300);
  }

  /* ======================= DATA MAPPING ======================= */
  function vMapping(el) {
    const groups = {};
    for (const f of S.files.concat(S.staged)) { const k = mapKey(f); (groups[k] = groups[k] || { key: k, side: f.side, headers: f.headers, files: [], sample: f }).files.push(f); }
    const keys = Object.keys(groups);
    if (!keys.length) { el.innerHTML = '<div class="card"><div class="empty"><h3>No files to map</h3><p>Upload a report first; columns are detected automatically and you can adjust them here.</p></div></div>'; return; }
    S.mapSel = S.mapSel && groups[S.mapSel] ? S.mapSel : keys[0];
    const g = groups[S.mapSel];
    const map = Object.assign({}, S.mappings[g.key] || R.autoMap(g.headers, g.sample.meta, g.side));
    const fields = R.FIELDS[g.side];
    const miss = R.missingRequired(map, g.side);
    const metaKeys = Object.keys(g.sample.meta || {});
    const opt = (fk) => {
      const m = map[fk]; const sel = m ? (m.col != null ? "c" + m.col : "m" + m.meta) : "";
      return '<select data-f="' + fk + '" style="width:100%"><option value="">— not available —</option>' + g.headers.map((h, j) => '<option value="c' + j + '"' + (sel === "c" + j ? " selected" : "") + ">" + esc(h) + "</option>").join("") +
        (metaKeys.length ? '<optgroup label="From report header">' + metaKeys.map((k) => '<option value="m' + esc(k) + '"' + (sel === "m" + k ? " selected" : "") + ">" + esc(k) + ": " + esc(g.sample.meta[k]) + "</option>").join("") + "</optgroup>" : "") + "</select>";
    };
    const sample = (fk) => { const m = map[fk]; if (!m) return ""; const vals = m.meta ? [g.sample.meta[m.meta]] : g.sample.rows.slice(0, 3).map((r) => r.c[m.col]); return vals.map((v) => esc(v)).join(" · "); };
    const mopVals = {}, refVals = {};
    const mopSel = (S.settings.siteFilters.mop || []).map(R.nh);
    if (g.side === "site") for (const f of g.files) for (const r of f.rows) {
      if (map.mop) { const v = r.c[map.mop.col]; mopVals[v] = (mopVals[v] || 0) + 1; }
      if (map.refCode && (!map.mop || !mopSel.length || mopSel.includes(R.nh(r.c[map.mop.col])))) { const v = r.c[map.refCode.col]; refVals[v] = (refVals[v] || 0) + 1; }
    }
    if (g.side === "site" && map.refCode && !Object.keys(refVals).length) for (const f of g.files) for (const r of f.rows) { const v = r.c[map.refCode.col]; refVals[v] = (refVals[v] || 0) + 1; }
    const doeLike = (v) => /doe|subsid|fuel ?sub/i.test(String(v == null ? "" : v));
    const zh = zeroHidden(), zeroFiles = g.side === "site" ? g.files.filter((f) => f._norm && f._norm.count === 0 && !zh.has(f.id)) : [];
    const candMop = [], candRef = [];
    if (zeroFiles.length) {
      const fm = (S.settings.siteFilters.mop || []).map(fkey), fr = (S.settings.siteFilters.refCode || []).map(fkey);
      for (const f of zeroFiles) for (const r of f.rows) {
        const mv = map.mop ? r.c[map.mop.col] : null, rv = map.refCode ? r.c[map.refCode.col] : null;
        if (!(doeLike(mv) || doeLike(rv))) continue;
        if (map.mop && mv != null && mv !== "" && !fm.includes(fkey(mv)) && !candMop.includes(String(mv))) candMop.push(String(mv));
        if (map.refCode && rv != null && rv !== "" && !fr.includes(fkey(rv)) && !candRef.includes(String(rv))) candRef.push(String(rv));
      }
    }
    const zeroHtml = zeroFiles.length ? '<div class="banner err"><b>' + zeroFiles.length + " file(s) with this layout have 0 DOE subsidy rows</b> (" + esc(zeroFiles.map((f) => f.name).join(", ")) + "). The current filter is MOP Name: <b>" + esc((S.settings.siteFilters.mop || []).join(", ") || "any") + "</b>, Reference Code: <b>" + esc((S.settings.siteFilters.refCode || []).join(", ") || "any") + "</b>." +
      ((candMop.length || candRef.length) ? "<div style=\"margin-top:6px\">These values in those files look like DOE subsidy: " + (candMop.length ? "MOP Name <b>" + esc(candMop.join(", ")) + "</b> " : "") + (candRef.length ? "Reference Code <b>" + esc(candRef.join(", ")) + "</b>" : "") + '. <button class="btn sm" id="filt-auto" style="margin-left:6px">Include these values</button></div>' : "<div style=\"margin-top:6px\">No values containing \"DOE\" were found. Tick the correct MOP Name and Reference Code values on the right, then Save filter.</div>") + '<div style="margin-top:6px"><button class="btn sm ghost" id="zero-hide-map" title="Hide this warning for these files. It comes back if another file has 0 DOE rows.">Hide this warning</button></div></div>' : "";
    el.innerHTML =
      '<div class="row gap16"><label class="small muted">Report layout</label><select id="map-sel">' + keys.map((k) => '<option value="' + k + '"' + (k === S.mapSel ? " selected" : "") + ">" + (groups[k].side === "site" ? "Site Report" : "LandBank") + " · " + groups[k].headers.length + " columns · " + groups[k].files.length + " file(s): " + esc(groups[k].files.map((f) => f.name).join(", ").slice(0, 90)) + "</option>").join("") + "</select></div>" +
      zeroHtml + (miss.length ? '<div class="banner err">Required field(s) not mapped: <b>' + esc(miss.join(", ")) + "</b>. Files with this layout are excluded from reconciliation until you assign them. If the report truly does not contain this field, ask for a report that does — the app will not assume values.</div>" : '<div class="banner info">All required fields are mapped. The same mapping is reused for every file with this column layout.</div>') +
      '<div class="grid g2"><div class="card"><div class="hd"><h3>Column mapping</h3><span class="sub">' + (g.side === "site" ? "DOE Subsidy Site Report" : "LandBank Report") + '</span></div><div class="bd flush"><table class="t"><thead><tr><th>Field</th><th style="width:44%">Source column</th><th>Sample values</th></tr></thead><tbody>' +
      fields.map((f) => "<tr><td>" + esc(f.label) + (f.req ? ' <span class="chip critical" style="padding:0 6px">required</span>' : "") + "</td><td>" + opt(f.key) + '</td><td class="small muted">' + sample(f.key) + "</td></tr>").join("") +
      '</tbody></table></div><div class="bd row end"><button class="btn" id="map-reset">Re-detect automatically</button><button class="btn primary" id="map-save">Save mapping</button></div></div>' +
      '<div>' + (g.side === "site" ? '<div class="card gap16"><div class="hd"><h3>Which Site Report rows are DOE subsidy?</h3></div><div class="bd"><p class="small muted" style="margin-top:0">Only rows matching these values are reconciled. Others (e.g. GrabMart, FoodPanda) are excluded and listed in the file preview. Reference codes written as DOE + a number (DOE10, DOE12) are always recognized.</p>' +
        '<div class="small" style="margin-bottom:4px"><b>MOP Name</b> values found:</div>' + (Object.keys(mopVals).length ? Object.entries(mopVals).sort((a, b) => b[1] - a[1]).map(([v, c]) => '<label class="row small"><input type="checkbox" data-mop="' + esc(v) + '"' + ((S.settings.siteFilters.mop || []).map(fkey).includes(fkey(v)) ? " checked" : "") + "> " + esc(v) + ' <span class="muted">(' + c + " rows)</span></label>").join("") : '<div class="small muted">MOP column not mapped — all rows included.</div>') +
        '<div class="small" style="margin:10px 0 4px"><b>Reference Code</b> values (DOE-like first):</div>' + (Object.keys(refVals).length ? Object.entries(refVals).sort((a, b) => (doeLike(b[0]) - doeLike(a[0])) || (b[1] - a[1])).slice(0, 15).map(([v, c]) => '<label class="row small"><input type="checkbox" data-ref="' + esc(v) + '"' + ((S.settings.siteFilters.refCode || []).map(fkey).includes(fkey(v)) || /^doe\d{1,3}$/.test(fkey(v)) ? " checked" : "") + "> " + esc(v) + ' <span class="muted">(' + c + " rows)</span></label>").join("") : '<div class="small muted">Reference column not mapped.</div>') +
        '<div class="row end" style="margin-top:10px"><button class="btn" id="filt-save"' + (S.canAdmin ? "" : " disabled title=\"Editors only\"") + ">Save filter</button></div></div></div>" : "") +
      '<div class="card"><div class="hd"><h3>How these columns are used</h3></div><div class="bd small">' + mappingNotes(g.side) + "</div></div></div></div>";
    $("#map-sel", el).addEventListener("change", (e) => { S.mapSel = e.target.value; render(); });
    $$("select[data-f]", el).forEach((s) => s.addEventListener("change", () => { const v = s.value; map[s.dataset.f] = !v ? null : v[0] === "c" ? { col: +v.slice(1) } : { meta: v.slice(1) }; S._draftMap = { key: g.key, map }; }));
    $("#map-reset", el).addEventListener("click", () => { S._draftMap = { key: g.key, map: R.autoMap(g.headers, g.sample.meta, g.side) }; saveMapping(g, S._draftMap.map, "re-detected"); });
    $("#map-save", el).addEventListener("click", () => saveMapping(g, (S._draftMap && S._draftMap.key === g.key) ? S._draftMap.map : map, "saved"));
    const zhm = $("#zero-hide-map", el); if (zhm) zhm.addEventListener("click", () => { const h = zeroHidden(); for (const f of zeroFiles) h.add(f.id); lsSet(zeroKey(), Array.from(h)); toast("Warning hidden for these files."); render(); });
    const fa = $("#filt-auto", el);
    if (fa) fa.addEventListener("click", async () => {
      if (!canChange()) return;
      const before = JSON.stringify(S.settings.siteFilters);
      S.settings.siteFilters = { mop: (S.settings.siteFilters.mop || []).concat(candMop), refCode: (S.settings.siteFilters.refCode || []).concat(candRef) };
      if (await put("settings", "main", { data: S.settings })) await audit("FILTER_CHANGE", "Site Report DOE filter extended from " + before + " to " + JSON.stringify(S.settings.siteFilters) + " (values found in " + zeroFiles.map((f) => f.name).join(", ") + ")");
      recompute(); render(); toast("Filter updated — " + zeroFiles.map((f) => f.name + ": " + ((f._norm && f._norm.count) || 0) + " DOE rows").join("; "), "ok");
    });
    const fs = $("#filt-save", el);
    if (fs) fs.addEventListener("click", async () => {
      if (!canChange()) return;
      const mop = $$("[data-mop]", el).filter((c) => c.checked).map((c) => c.dataset.mop), ref = $$("[data-ref]", el).filter((c) => c.checked).map((c) => c.dataset.ref);
      const before = JSON.stringify(S.settings.siteFilters);
      S.settings.siteFilters = { mop, refCode: ref };
      if (await put("settings", "main", { data: S.settings })) await audit("FILTER_CHANGE", "Site Report DOE filter changed from " + before + " to " + JSON.stringify(S.settings.siteFilters));
      recompute(); render(); toast("Filter saved and reconciliation updated.", "ok");
    });
  }
  function mappingNotes(side) {
    if (side === "site") return "<ul style=\"margin:0;padding-left:18px\"><li><b>Invoice Number</b> is the Level 1 match key — the <code>000-</code> prefix and leading zeros are ignored, so <code>000-150066</code> matches LandBank <code>150066</code>.</li><li><b>MOP Amount</b> is the subsidy claimed (liters × the voucher rate). The rate comes from the <b>Reference Code</b>: DOE10 = ₱10/L, DOE12 = ₱12/L.</li><li><b>Product 1 Value</b> (pump amount) confirms Level 2/3 matches.</li><li>If no liters column exists, liters are shown as <i>implied</i> = subsidy ÷ rate, and labeled as such.</li><li><b>Site Number</b> from the report header links the site to its LandBank station code.</li><li>The report's Start/End Date defines the business day, used to explain cut-off items.</li></ul>";
    return "<ul style=\"margin:0;padding-left:18px\"><li><b>POS Sales Invoice No.</b> is the Level 1 match key.</li><li><b>Computed Discount</b> is the subsidy LandBank recognizes.</li><li><b>Liters Dispensed</b> × rate is checked against Computed Discount.</li><li><b>LBP Reference No.</b> must be unique — repeats are flagged as duplicates.</li><li>Transaction time is compared after removing LandBank's clock offset (auto-detected).</li><li>This report shows what LandBank <i>reported</i>; it is not proof of payment. Record actual bank credits under Receivables.</li></ul>";
  }
  async function saveMapping(g, map, how) {
    if (!canChange()) return;
    const before = S.mappings[g.key];
    S.mappings[g.key] = map;
    const desc = Object.entries(map).filter(([, v]) => v).map(([k, v]) => k + "=" + (v.col != null ? g.headers[v.col] : "header:" + v.meta)).join(", ");
    if (await put("mappings", g.key, { side: g.side, headers: g.headers, map })) await audit("MAPPING_CHANGE", "Column mapping " + how + " for " + (g.side === "site" ? "Site Report" : "LandBank") + " layout: " + desc + (before ? "" : " (new)"), g.key);
    S._draftMap = null;
    await autoLinkStations();
    recompute(); render(); toast("Mapping saved — reconciliation updated.", "ok");
  }

  /* ======================= RECONCILIATION ======================= */
  const FILTERS = [["", "All statuses"]].concat(R.STATUS_ORDER.map((s) => [s, s.charAt(0) + s.slice(1).toLowerCase()])).concat([["_exc", "Exceptions needing action"], ["_timing", "Cut-off / timing items"], ["_l2", "Invoice keyed differently (L2)"], ["_sug", "Suggested matches"], ["_res", "Resolved"], ["_manual", "Manually matched"]]);
  function filterItems(items, rc) {
    const q = rc.q.trim().toLowerCase();
    return items.filter((it) => {
      if (rc.status) {
        if (rc.status === "_exc") { if (it.status === ST.MATCHED || it.flags.timing || it.resolved) return false; }
        else if (rc.status === "_timing") { if (!it.flags.timing) return false; }
        else if (rc.status === "_l2") { if (!it.flags.invoiceMismatch) return false; }
        else if (rc.status === "_sug") { if (!it.flags.suggestion) return false; }
        else if (rc.status === "_res") { if (!it.resolved) return false; }
        else if (rc.status === "_manual") { if (it.level !== "Manual") return false; }
        else if (it.status !== rc.status) return false;
      }
      if (!dateOk(it)) return false;
      if (q) {
        const hay = [it.site && it.site.invoice, it.lb && it.lb.invoice, it.lb && it.lb.lbRef, it.lb && it.lb.plate, it.status, it.remarks.join(" "), it.notes.map((n) => n.text).join(" "), it.siteSubsidy, it.lbSubsidy, it.date].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }
  function sortItems(items, rc) {
    const f = { date: (i) => i.date + (i.time || ""), site: (i) => i.siteSubsidy ?? -1e9, lb: (i) => i.lbSubsidy ?? -1e9, var: (i) => i.variance, status: (i) => i.status, inv: (i) => i.invoice || "" }[rc.sort] || ((i) => i.date);
    return items.slice().sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * rc.dir; });
  }
  function vRecon(el) {
    if (!S.result || !S.files.length) return emptyState(el);
    const rc = S.rc;
    const all = scopedItems();
    const items = sortItems(filterItems(all, rc), rc);
    const PAGE = 100, pages = Math.max(1, Math.ceil(items.length / PAGE)); if (rc.page >= pages) rc.page = pages - 1;
    const view = items.slice(rc.page * PAGE, rc.page * PAGE + PAGE);
    const tot = { site: R.r2(items.reduce((a, i) => a + (i.siteSubsidy || 0), 0)), lb: R.r2(items.reduce((a, i) => a + (i.lbSubsidy || 0), 0)), sl: R.r3(items.reduce((a, i) => a + (i.site ? i.siteLiters || 0 : 0), 0)), ll: R.r3(items.reduce((a, i) => a + (i.lbLiters || 0), 0)) };
    const selItems = Array.from(rc.sel).map((id) => all.find((i) => i.id === id)).filter(Boolean);
    const canMatch = selItems.length === 2 && selItems.filter((i) => i.site && !i.lb).length === 1 && selItems.filter((i) => i.lb && !i.site).length === 1;
    const fin = S.filter.station && S.filter.period ? S.finals.find((x) => x.station === S.filter.station && x.period === S.filter.period) : null;
    const sortTh = (k, label, cls) => '<th class="sort ' + (cls || "") + '" data-sort="' + k + '">' + label + (rc.sort === k ? (rc.dir > 0 ? " ▲" : " ▼") : "") + "</th>";
    el.innerHTML =
      (fin && fin.status === "final" ? '<div class="banner lock fx"><span>' + ic("lock").replace("<svg", '<svg style="width:16px;height:16px"') + " <b>" + esc(stationLabel(fin.station)) + " · " + monthName(fin.period) + "</b> was finalized by " + esc(who(fin)) + " on " + fmtTs(fin.ts) + ". Manual changes are locked.</span>" + '<span class="spacer"></span>' + (S.canAdmin ? '<button class="btn sm" id="reopen">Reopen</button>' : "") + "</div>" : "") +
      '<div class="card"><div class="hd" style="flex-wrap:wrap;gap:8px"><input type="search" id="rc-q" placeholder="Search invoice, LBP ref, plate, remark…" value="' + esc(rc.q) + '" style="width:260px">' +
      '<select id="rc-st">' + FILTERS.map(([v, l]) => '<option value="' + v + '"' + (rc.status === v ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>" +
      dateFilterHtml("rc") +
      '<span class="grow"></span><button class="btn" id="rc-match"' + (canMatch ? "" : " disabled") + ' title="Select one Site-only and one LandBank-only row">Match selected</button><button class="btn" id="rc-xl">' + ic("dl") + 'Export to Excel</button>' + (S.profile && !S.isAdmin ? "" : '<button class="btn primary" id="rc-final">' + ic("lock") + "Finalize…</button>") + "</div>" +
      '<div class="tbl-wrap" style="max-height:68vh"><table class="t"><thead><tr><th></th>' + sortTh("date", "Transaction Date") + sortTh("inv", "Invoice / Voucher No.") + '<th class="n">Site Liters</th><th class="n">LandBank Liters</th>' + sortTh("site", "Site Subsidy", "n") + sortTh("lb", "LandBank Amount", "n") + sortTh("var", "Variance", "n") + sortTh("status", "Status") + "<th>Remarks</th></tr></thead><tbody>" +
      (view.length ? view.map((it) => {
        const single = !(it.site && it.lb);
        const inv2 = it.site && it.lb && it.site.inv !== it.lb.inv ? '<div class="xs muted">LB: ' + esc(it.lb.invoice || "(blank)") + "</div>" : !it.site && it.lb ? '<div class="xs muted">LandBank only</div>' : "";
        return '<tr class="click ' + (rc.sel.has(it.id) ? "sel" : "") + '" data-id="' + esc(it.id) + '"><td>' + (single && !locked(it) && it.status !== ST.DUP ? '<input type="checkbox" data-sel="' + esc(it.id) + '"' + (rc.sel.has(it.id) ? " checked" : "") + ">" : (locked(it) ? ic("lock").replace("<svg", '<svg style="width:12px;height:12px;color:#7d7c76"') : "")) + "</td><td>" + it.date + ' <span class="xs muted">' + esc(it.time || "") + "</span></td><td>" + esc(it.invoice || "(blank)") + inv2 +
          '</td><td class="n">' + (it.site ? L(it.siteLiters) + (it.siteLitersDerived ? '<span class="muted" title="Implied from subsidy ÷ rate">*</span>' : "") : "—") + '</td><td class="n">' + (it.lbLiters != null ? L(it.lbLiters) : "—") + '</td><td class="n">' + P(it.siteSubsidy) + '</td><td class="n">' + P(it.lbSubsidy) + '</td><td class="n ' + (Math.abs(it.variance) > 0.004 ? "neg" : "") + '">' + (Math.abs(it.variance) > 0.004 ? P(it.variance) : "—") + "</td><td>" + chip(it.status) + "<div>" + itemTags(it) + '</div></td><td class="rem">' + esc(it.remarks[0] || "") + (it.notes.length ? '<div class="xs" style="color:#1c5cab">📝 ' + it.notes.length + " note(s)</div>" : "") + "</td></tr>";
      }).join("") : '<tr><td colspan="10"><div class="empty small">No transactions match these filters.</div></td></tr>') +
      '</tbody><tfoot><tr><td></td><td colspan="2">' + N(items.length) + ' transactions (filtered)</td><td class="n">' + L(tot.sl) + '</td><td class="n">' + L(tot.ll) + '</td><td class="n">' + P(tot.site) + '</td><td class="n">' + P(tot.lb) + '</td><td class="n">' + P(R.r2(tot.site - tot.lb)) + '</td><td colspan="2"></td></tr></tfoot></table></div>' +
      '<div class="pager"><span>Page ' + (rc.page + 1) + " of " + pages + '</span><button class="btn sm" id="pg-prev"' + (rc.page ? "" : " disabled") + '>Previous</button><button class="btn sm" id="pg-next"' + (rc.page < pages - 1 ? "" : " disabled") + '>Next</button><span class="grow"></span><span>* Site liters implied from subsidy ÷ rate when the Site Report has no liters column. Click a row for details, original data and actions.</span></div></div>';
    const rerender = () => { const pos = $("#rc-q") === document.activeElement; render(); if (pos) { const q = $("#rc-q"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } };
    let tmr; $("#rc-q", el).addEventListener("input", (e) => { clearTimeout(tmr); tmr = setTimeout(() => { rc.q = e.target.value; rc.page = 0; rerender(); }, 250); });
    $("#rc-st", el).addEventListener("change", (e) => { rc.status = e.target.value; rc.page = 0; render(); });
    bindDateFilter(el, "rc");
    $$("[data-sort]", el).forEach((th) => th.addEventListener("click", () => { if (rc.sort === th.dataset.sort) rc.dir *= -1; else { rc.sort = th.dataset.sort; rc.dir = th.dataset.sort === "date" ? 1 : -1; } render(); }));
    $("#pg-prev", el).addEventListener("click", () => { rc.page--; render(); });
    $("#pg-next", el).addEventListener("click", () => { rc.page++; render(); });
    $$("tr[data-id]", el).forEach((tr) => tr.addEventListener("click", (e) => { if (e.target.matches("input[type=checkbox]")) return; openItem(tr.dataset.id); }));
    $$("[data-sel]", el).forEach((cb) => cb.addEventListener("change", () => { if (cb.checked) rc.sel.add(cb.dataset.sel); else rc.sel.delete(cb.dataset.sel); render(); }));
    $("#rc-match", el).addEventListener("click", () => { const s = selItems.find((i) => i.site), l = selItems.find((i) => i.lb); manualMatch(s.site, l.lb); });
    $("#rc-xl", el).addEventListener("click", () => exportReport("summary", items));
    const rcf = $("#rc-final", el); if (rcf) rcf.addEventListener("click", finalizeFlow);
    const ro = $("#reopen", el); if (ro) ro.addEventListener("click", () => reopenFlow(fin));
  }

  /* ---------- item details ---------- */
  function findItem(id) { return S.result && S.result.items.find((i) => i.id === id); }
  function srcRowHtml(rec) {
    const f = S.files.find((x) => x.id === rec.fileId); if (!f) return "";
    const row = f.rows.find((r) => r.n === rec.rowNo); if (!row) return "";
    return '<details class="raw"><summary>Original ' + (rec.side === "site" ? "Site Report" : "LandBank") + " row (unchanged) — " + esc(f.name) + ", row " + rec.rowNo + '</summary><div class="tbl-wrap"><table class="t"><tbody>' + f.headers.map((h, j) => '<tr><td class="muted" style="width:40%">' + esc(h) + "</td><td>" + esc(row.c[j]) + "</td></tr>").join("") + '</tbody></table></div><div class="xs muted">Uploaded ' + fmtTs(f.uploadedAt) + " by " + esc(who(f)) + "</div></details>";
  }
  function openItem(id) {
    const it = findItem(id); if (!it) return;
    const s = it.site, l = it.lb, off = S.result.offsets[it.station] ? S.result.offsets[it.station].used : 0;
    const lk = locked(it);
    const row = (label, a, b, diff) => "<tr><th>" + label + "</th><td" + (diff ? ' class="diff"' : "") + ">" + (a == null || a === "" ? '<span class="muted">—</span>' : a) + "</td><td" + (diff ? ' class="diff"' : "") + ">" + (b == null || b === "" ? '<span class="muted">—</span>' : b) + "</td></tr>";
    const lbAdj = l && l.hasTime ? R.msToDT(l.dt - off * 60000).slice(11) : null;
    const amtDiff = s && l && Math.abs(R.cents(s.subsidy) - R.cents(l.subsidy)) > Math.round(S.settings.amountTol * 100);
    const litDiff = it.literVar != null && Math.abs(it.literVar) > S.settings.literTol;
    const cmp = '<table class="cmp"><thead><tr><th>Field</th><th>Site Report</th><th>LandBank</th></tr></thead><tbody>' +
      row("Station", s && esc(stationLabel(s.station)), l && esc(stationLabel(l.station))) +
      row("Transaction date", s && s.date, l && l.date, s && l && it.status === ST.DATE) +
      row("Transaction time", s && esc(s.time || ""), l && esc((l.time || "") + (lbAdj ? " (≈ " + lbAdj + " POS clock)" : ""))) +
      row("Invoice no.", s && esc(s.invoice), l && esc(l.invoice), s && l && s.inv !== l.inv) +
      row("LBP reference", null, l && esc(l.lbRef)) +
      row("Subsidy amount", s && P(s.subsidy), l && P(l.subsidy), amtDiff) +
      row("Liters", s && (L(it.siteLiters) + (it.siteLitersDerived ? ' <span class="xs muted">(implied)</span>' : "")), l && (l.liters != null ? L(l.liters) : null), litDiff) +
      row("Pump / sale amount", s && s.sale != null ? P(s.sale) : null, l && l.sale != null ? P(l.sale) : null, s && l && s.sale != null && l.sale != null && R.cents(s.sale) !== R.cents(l.sale)) +
      row("Subsidy rate per liter", s && ("₱" + N(s.rate || R.rateFor(S.settings, s.date), 2) + (s.rate ? " (from " + esc(s.rateSource) + ")" : " (setting)")), l && ("₱" + N(l.rate || R.rateFor(S.settings, l.date), 2) + (l.rate ? " (from site voucher code)" : " (setting)"))) +
      row("Expected subsidy (liters × rate)", s && s.liters != null ? P(R.r2(s.liters * (s.rate || R.rateFor(S.settings, s.date)))) : null, l && l.liters != null ? P(R.r2(l.liters * (s && s.rate || l.rate || R.rateFor(S.settings, l.date)))) : null) +
      row("Customer paid", null, l && l.amountPaid != null ? P(l.amountPaid) : null) +
      row("Plate no. / beneficiary", s && esc(s.beneficiary || ""), l && esc(l.plate || "")) +
      row("Product", s && esc(s.product), l && esc(l.product)) +
      row("MOP / reference code", s && esc([s.mop, s.refCode].filter(Boolean).join(" / ")), null) +
      row("Remaining subsidy balance", null, l && l.remaining != null ? P(l.remaining) : null) +
      row("Settlement date", null, l && l.settlementDate) +
      row("LandBank status / remarks", null, l && esc([l.status, l.lbRemarks].filter(Boolean).join(" · "))) +
      "</tbody></table>";
    const notes = it.notes.map((n) => '<div class="note">' + esc(n.text) + '<div class="meta">' + esc(n.kind ? n.kind + " · " : "") + esc(who(n)) + " · " + fmtTs(n.ts) + "</div></div>").join("") || '<div class="small muted">No investigation notes yet.</div>';
    const acts = [];
    if (!lk && !S.ro) {
      if (s && l && it.level === "Manual") acts.push('<button class="btn danger" data-a="undo">Undo manual match</button>');
      else if (s && l) acts.push('<button class="btn danger" data-a="unmatch">Unmatch</button>');
      if (it.flags.suggestion) acts.push('<button class="btn primary" data-a="accept">Accept suggested match</button><button class="btn" data-a="reject">Reject suggestion</button>');
      if (!(s && l) && it.status !== ST.DUP) acts.push('<button class="btn" data-a="pick">Match manually…</button>');
      if (it.status !== ST.MATCHED) acts.push(it.resolved ? '<button class="btn" data-a="unresolve">Reopen issue</button>' : '<button class="btn" data-a="resolve">' + ic("check") + "Mark resolved</button>");
    }
    const m = modal('<div class="mh"><h3>Transaction detail</h3>' + chip(it.status) + itemTags(it) + '<span class="grow"></span><button class="btn sm ghost" data-close>' + ic("x") + '</button></div><div class="mb">' +
      (lk ? '<div class="banner lock">' + ic("lock").replace("<svg", '<svg style="width:15px;height:15px"') + " This period is finalized — actions are locked.</div>" : "") +
      (it.resolved ? '<div class="banner lock">Resolved by ' + esc(who(it.resolved)) + " on " + fmtTs(it.resolved.ts) + (it.resolved.remark ? ": " + esc(it.resolved.remark) : "") + "</div>" : "") +
      cmp + '<div style="margin-top:14px"><b class="small">Why this status</b><ul class="small" style="margin:6px 0">' + it.remarks.map((r) => "<li>" + esc(r) + "</li>").join("") + "</ul></div>" +
      (it.dupOf ? '<div class="small muted">Duplicate of record ' + esc(it.dupOf) + ".</div>" : "") +
      (s ? srcRowHtml(s) : "") + (l ? srcRowHtml(l) : "") +
      '<div style="margin-top:14px"><b class="small">Investigation notes</b>' + notes + (S.ro ? "" : '<textarea id="note-txt" placeholder="Add an investigation remark…"></textarea><div class="row end" style="margin-top:6px"><button class="btn sm" id="note-add">Add note</button></div>') + "</div>" +
      '<div id="picker"></div></div><div class="mf">' + acts.join("") + '<span class="grow"></span><button class="btn" data-close>Close</button></div>', { wide: true });
    const na = $("#note-add", m.el);
    if (na) na.addEventListener("click", async () => { const t = $("#note-txt", m.el).value.trim(); if (!t) return; await addNote(it, t); m.close(); recompute(); render(); openItem(it.id); });
    $$("[data-a]", m.el).forEach((b) => b.addEventListener("click", async () => {
      const a = b.dataset.a;
      if (a === "pick") { showPicker(it, m); return; }
      m.close();
      if (a === "unmatch") await unmatch(it);
      if (a === "undo") await undoManual(it);
      if (a === "accept") { const other = S.site.concat(S.lb).find((r) => r.key === it.suggest); if (it.site) await manualMatch(it.site, other, "Accepted Level 3 suggestion"); else await manualMatch(other, it.lb, "Accepted Level 3 suggestion"); }
      if (a === "reject") { const sk = it.site ? it.site.key : it.suggest, lk2 = it.lb ? it.lb.key : it.suggest; await rejectPair(sk, lk2, it); }
      if (a === "resolve") await resolveItem(it, true);
      if (a === "unresolve") await resolveItem(it, false);
    }));
  }
  function showPicker(it, m) {
    const mine = it.site || it.lb, other = it.site ? "lb" : "site";
    const pool = S.result.items.filter((x) => !(x.site && x.lb) && x.status !== ST.DUP && (other === "lb" ? x.lb : x.site) && x.station === it.station && !locked(x))
      .map((x) => other === "lb" ? x.lb : x.site)
      .filter((r) => Math.abs(R.toMs(r.date) - R.toMs(mine.date)) <= 3 * 86400000)
      .sort((a, b) => Math.abs(a.subsidy - mine.subsidy) - Math.abs(b.subsidy - mine.subsidy) || Math.abs(a.dt - mine.dt) - Math.abs(b.dt - mine.dt)).slice(0, 25);
    $("#picker", m.el).innerHTML = '<div class="card" style="margin-top:14px"><div class="hd"><h3>Choose the ' + (other === "lb" ? "LandBank" : "Site Report") + ' record to match</h3><span class="sub">unmatched, same station, ±3 days, closest amount first</span></div><div class="bd flush">' +
      (pool.length ? '<table class="t"><thead><tr><th></th><th>Date / time</th><th>Invoice</th><th class="n">Subsidy</th><th class="n">Pump amount</th><th>Ref / plate</th></tr></thead><tbody>' + pool.map((r) => '<tr><td><input type="radio" name="pk" value="' + esc(r.key) + '"></td><td>' + r.date + " " + esc(r.time || "") + "</td><td>" + esc(r.invoice || "(blank)") + '</td><td class="n">' + P(r.subsidy) + '</td><td class="n">' + P(r.sale) + '</td><td class="small">' + esc([r.lbRef, r.plate].filter(Boolean).join(" · ")) + "</td></tr>").join("") + "</tbody></table>" : '<div class="empty small">No unmatched candidates within ±3 days.</div>') +
      '</div><div class="bd"><textarea id="pk-rem" placeholder="Reason for manual match (required)"></textarea><div class="row end" style="margin-top:8px"><button class="btn primary" id="pk-ok"' + (pool.length ? "" : " disabled") + ">Match</button></div></div></div>";
    $("#pk-ok", m.el).addEventListener("click", async () => {
      const k = ($("input[name=pk]:checked", m.el) || {}).value, rem = $("#pk-rem", m.el).value.trim();
      if (!k) { toast("Select a record.", "err"); return; } if (!rem) { toast("Enter a reason for the manual match.", "err"); return; }
      const r = S.site.concat(S.lb).find((x) => x.key === k);
      m.close();
      if (it.site) await manualMatch(it.site, r, rem, true); else await manualMatch(r, it.lb, rem, true);
    });
  }
  async function addNote(it, text, kind) {
    if (!canChange()) return;
    const n = clean(Object.assign({ itemId: it.id, text, kind: kind || "" }, stamp()));
    const id = uid(); S.ov.notes.push(Object.assign({ id }, n));
    await put("notes", id, n);
    await audit("NOTE", "Note on " + describe(it) + ": " + text, it.id);
  }
  function describe(it) { return (it.site ? "Site " + (it.site.invoice || "(no inv)") : "") + (it.site && it.lb ? " / " : "") + (it.lb ? "LandBank " + (it.lb.invoice || it.lb.lbRef || "(no inv)") : "") + " (" + it.date + ", " + it.status + ")"; }
  async function manualMatch(s, l, remark, reasonGiven) {
    if (!canChange()) return;
    if (!remark) { const ok = await confirmBox("Match these records?", '<table class="cmp"><thead><tr><th></th><th>Site Report</th><th>LandBank</th></tr></thead><tbody><tr><th>Date/time</th><td>' + s.date + " " + esc(s.time || "") + "</td><td>" + l.date + " " + esc(l.time || "") + "</td></tr><tr><th>Invoice</th><td>" + esc(s.invoice) + "</td><td>" + esc(l.invoice) + "</td></tr><tr><th>Subsidy</th><td>" + P(s.subsidy) + "</td><td>" + P(l.subsidy) + "</td></tr></tbody></table>", "Match", { reason: "Reason for manual match" }); if (!ok) return; remark = ok.reason; }
    const id = "m_" + fnv(s.key + "|" + l.key);
    const doc = clean(Object.assign({ siteKey: s.key, lbKey: l.key, remark }, stamp()));
    S.ov.matches.push(Object.assign({ id }, doc));
    await put("matches", id, doc);
    const un = S.ov.unmatches.find((u) => u.siteKey === s.key && u.lbKey === l.key);
    if (un) { S.ov.unmatches = S.ov.unmatches.filter((u) => u !== un); await del("unmatches", un.id); }
    await audit("MANUAL_MATCH", "Matched Site " + (s.invoice || "(blank)") + " " + P(s.subsidy) + " (" + s.date + ") with LandBank " + (l.invoice || l.lbRef || "(blank)") + " " + P(l.subsidy) + " (" + l.date + "). Reason: " + remark, s.key + "|" + l.key);
    S.rc.sel.clear(); recompute(); render(); toast("Records matched — logged in audit trail.", "ok");
    openItem(s.key + "|" + l.key);
  }
  async function unmatch(it) {
    const ok = await confirmBox("Unmatch these records?", "<p>The Site and LandBank records will be separated and will not be auto-matched to each other again. Each will show as unmatched until resolved.</p>", "Unmatch", { danger: true, reason: "Reason" });
    if (!ok) return;
    const id = "u_" + fnv(it.site.key + "|" + it.lb.key);
    const doc = clean(Object.assign({ siteKey: it.site.key, lbKey: it.lb.key, remark: ok.reason }, stamp()));
    S.ov.unmatches.push(Object.assign({ id }, doc)); await put("unmatches", id, doc);
    await audit("UNMATCH", "Unmatched " + describe(it) + ". Reason: " + ok.reason, it.id);
    recompute(); render(); toast("Records unmatched.", "ok");
  }
  async function rejectPair(sk, lk, it) {
    const ok = await confirmBox("Reject suggested match?", "<p>These two records will not be suggested or matched together again.</p>", "Reject", { reason: "Reason" });
    if (!ok) return;
    const id = "u_" + fnv(sk + "|" + lk);
    const doc = clean(Object.assign({ siteKey: sk, lbKey: lk, remark: ok.reason }, stamp()));
    S.ov.unmatches.push(Object.assign({ id }, doc)); await put("unmatches", id, doc);
    await audit("REJECT_SUGGESTION", "Rejected Level 3 suggestion for " + describe(it) + ". Reason: " + ok.reason, it.id);
    recompute(); render();
  }
  async function undoManual(it) {
    const ok = await confirmBox("Undo manual match?", "<p>The automatic matching rules will apply to both records again.</p>", "Undo match", { danger: true, reason: "Reason" });
    if (!ok) return;
    const m = S.ov.matches.find((x) => x.siteKey === it.site.key && x.lbKey === it.lb.key);
    if (m) { S.ov.matches = S.ov.matches.filter((x) => x !== m); await del("matches", m.id); }
    await audit("UNDO_MATCH", "Undid manual match " + describe(it) + ". Reason: " + ok.reason, it.id);
    recompute(); render();
  }
  async function resolveItem(it, on) {
    const ok = await confirmBox(on ? "Mark as resolved?" : "Reopen this issue?", on ? "<p>The status stays <b>" + esc(it.status) + "</b> for the record, but the item leaves the exceptions queue. Explain the resolution (e.g. LandBank confirmed adjustment, POS correction).</p>" : "<p>The item returns to the exceptions queue.</p>", on ? "Mark resolved" : "Reopen", { reason: on ? "Resolution remark" : "Reason" });
    if (!ok) return;
    const id = "r_" + fnv(it.id);
    const doc = clean(Object.assign({ itemId: it.id, resolved: on, remark: ok.reason }, stamp()));
    S.ov.resolved = S.ov.resolved.filter((r) => r.itemId !== it.id).concat([Object.assign({ id }, doc)]);
    await put("resolved", id, doc);
    await addNote(it, (on ? "Resolved: " : "Reopened: ") + ok.reason, on ? "Resolution" : "Reopened");
    recompute(); render();
  }

  /* ---------- finalize ---------- */
  async function finalizeFlow() {
    if (!canChange()) return;
    if (!S.filter.station || !S.filter.period) { toast("Choose one station and one period in the top bar, then finalize.", "err"); return; }
    const items = scopedItems();
    const sm = R.summarize(items, scopedRecs("site"), scopedRecs("lb"), S.settings);
    const open = items.filter((i) => i.status !== ST.MATCHED && !i.flags.timing && !i.resolved);
    const timing = items.filter((i) => i.flags.timing);
    const ok = await confirmBox("Finalize " + stationLabel(S.filter.station) + " — " + monthName(S.filter.period),
      '<dl class="kv"><dt>Site Report subsidy</dt><dd>' + P(sm.siteSubsidy) + "</dd><dt>LandBank reported</dt><dd>" + P(sm.lbSubsidy) + "</dd><dt>Variance</dt><dd>" + P(sm.totalVariance) + "</dd><dt>Matched</dt><dd>" + sm.matchedCount + "</dd><dt>Open exceptions</dt><dd><b>" + open.length + "</b></dd><dt>Cut-off items</dt><dd>" + timing.length + "</dd></dl>" +
      (open.length ? '<div class="banner err" style="margin-top:12px">' + open.length + " exception(s) are not resolved. They will be carried in the finalized snapshot as open items.</div>" : "") +
      '<label class="row small" style="margin-top:12px"><input type="checkbox" id="fz-rev"> I have reviewed all unmatched transactions for this period.</label><p class="small muted">After finalizing, manual matching, unmatching and resolutions for this station and period are locked. Reimbursements can still be recorded.</p>',
"Finalize period", { requireCheck: "fz-rev", typed: "FINALIZE", reason: open.length ? "Why finalize with open exceptions?" : "Remarks (optional)", reasonRequired: !!open.length });
    if (!ok) return;
    const id = safeId("f_" + S.filter.station + "_" + S.filter.period);
    const doc = clean(Object.assign({ station: S.filter.station, period: S.filter.period, status: "final", reason: ok.reason, totals: { siteSubsidy: sm.siteSubsidy, lbSubsidy: sm.lbSubsidy, variance: sm.totalVariance, matched: sm.matchedCount, unmatched: sm.unmatchedCount, openExceptions: open.length, timing: timing.length, validated: sm.validated } }, stamp()));
    S.finals = S.finals.filter((f) => f.id !== id).concat([Object.assign({ id }, doc)]);
    await put("finals", id, doc);
    await audit("FINALIZE", "Finalized " + S.filter.station + " " + S.filter.period + ": site " + P(sm.siteSubsidy) + ", LandBank " + P(sm.lbSubsidy) + ", variance " + P(sm.totalVariance) + ", " + open.length + " open exception(s)." + (ok.reason ? " Remarks: " + ok.reason : ""), id);
    render(); toast("Period finalized.", "ok");
  }
  async function reopenFlow(fin) {
    const ok = await confirmBox("Reopen finalized period?", "<p>Manual adjustments will be allowed again. The original finalization stays in the audit trail.</p>", "Reopen", { reason: "Reason for reopening", danger: true });
    if (!ok) return;
    const doc = Object.assign({}, fin, { status: "reopened", reopenReason: ok.reason, reopenedAt: nowIso(), reopenedBy: S.me.id || S.me.name || "" });
    S.finals = S.finals.map((f) => f.id === fin.id ? doc : f);
    const save = Object.assign({}, doc); delete save.id; delete save._k;
    await put("finals", fin.id, clean(save));
    await audit("REOPEN", "Reopened " + fin.station + " " + fin.period + ". Reason: " + ok.reason, fin.id);
    render();
  }

  /* ======================= DISCREPANCY MONITORING ======================= */
  function vDisc(el) {
    if (!S.result || !S.files.length) return emptyState(el);
    const items = scopedItems().filter(dateOk);
    const cats = R.STATUS_ORDER.filter((s) => s !== ST.MATCHED).map((s) => { const xs = items.filter((i) => i.status === s); return { s, n: xs.length, open: xs.filter((i) => !i.flags.timing && !i.resolved).length, amt: R.r2(xs.reduce((a, i) => a + Math.abs(i.siteSubsidy || 0) + Math.abs(i.lbSubsidy || 0) - (i.site && i.lb ? Math.abs(i.lbSubsidy) : 0), 0)) }; });
    const groups = {
      action: { t: "Requires action", d: "Discrepancies that are not cut-off items and not yet resolved.", f: (i) => i.status !== ST.MATCHED && !i.flags.timing && !i.resolved },
      timing: { t: "Cut-off / timing", d: "Expected to clear when the adjacent day's report is uploaded.", f: (i) => i.flags.timing },
      l2: { t: "Invoice keying differences", d: "Matched at Level 2 — the invoice number differs between POS and LandBank. Correct at source.", f: (i) => i.flags.invoiceMismatch },
      rounding: { t: "Rounding (within tolerance)", d: "₱0.01-type differences: LandBank rounds liters × ₱12, the POS truncates.", f: (i) => i.flags.rounding },
      resolved: { t: "Resolved", d: "Items closed with a resolution remark.", f: (i) => !!i.resolved }
    };
    const g = groups[S.disc] || groups.action;
    const list = items.filter(g.f);
    const today = R.toMs(new Date().toISOString().slice(0, 10));
    el.innerHTML = '<div class="grid g4 gap16">' + cats.map((c) => '<div class="card kpi" style="cursor:pointer" data-cat="' + esc(c.s) + '"><div class="lb">' + chip(c.s) + '</div><div class="v">' + N(c.n) + '</div><div class="s">' + (c.n ? N(c.open) + " open · " + P(c.amt) : "none") + "</div></div>").join("") + "</div>" +
      '<div class="card gap16"><div class="hd" style="flex-wrap:wrap;gap:10px"><span class="small"><b>Filter</b></span>' + dateFilterHtml("df") + '<span class="grow"></span><span class="small muted">Branch and period: top bar</span></div></div>' +
      '<div class="tabs">' + Object.entries(groups).map(([k, x]) => '<button data-g="' + k + '" class="' + (S.disc === k ? "on" : "") + '">' + esc(x.t) + " (" + items.filter(x.f).length + ")</button>").join("") + "</div>" +
      '<div class="card"><div class="hd"><h3>' + esc(g.t) + '</h3><span class="sub">' + esc(g.d) + '</span><span class="grow"></span><button class="btn sm" id="d-xl">' + ic("dl") + 'Export</button></div><div class="bd flush"><div class="tbl-wrap" style="max-height:62vh"><table class="t"><thead><tr><th>Date</th><th>Station</th><th>Invoice</th><th class="n">Site</th><th class="n">LandBank</th><th class="n">Variance</th><th>Status</th><th class="n">Age (days)</th><th>Remarks</th></tr></thead><tbody>' +
      (list.length ? list.map((it) => '<tr class="click" data-id="' + esc(it.id) + '"><td>' + it.date + '</td><td class="small">' + esc(it.station) + "</td><td>" + esc(it.invoice || "(blank)") + (it.site && it.lb && it.site.inv !== it.lb.inv ? '<div class="xs muted">LB: ' + esc(it.lb.invoice || "(blank)") + "</div>" : "") + '</td><td class="n">' + P(it.siteSubsidy) + '</td><td class="n">' + P(it.lbSubsidy) + '</td><td class="n">' + (Math.abs(it.variance) > 0.004 ? P(it.variance) : "—") + "</td><td>" + chip(it.status) + "<div>" + itemTags(it) + '</div></td><td class="n">' + N(Math.max(0, Math.round((today - R.toMs(it.date)) / 86400000))) + '</td><td class="rem">' + esc(it.remarks.join(" ")) + (it.notes.length ? '<div class="xs" style="color:#1c5cab">Latest note: ' + esc(it.notes[it.notes.length - 1].text) + "</div>" : "") + "</td></tr>").join("") : '<tr><td colspan="9"><div class="empty small">' + ic("check").replace("<svg", '<svg style="width:22px;height:22px;color:#0ca30c"') + "<div>Nothing here.</div></div></td></tr>") +
      "</tbody></table></div></div></div>";
    $$("[data-g]", el).forEach((b) => b.addEventListener("click", () => { S.disc = b.dataset.g; render(); }));
    bindDateFilter(el, "df");
    $$("[data-cat]", el).forEach((c) => c.addEventListener("click", () => { S.rc.status = c.dataset.cat; S.rc.page = 0; go("recon"); }));
    $$("tr[data-id]", el).forEach((tr) => tr.addEventListener("click", () => openItem(tr.dataset.id)));
    $("#d-xl", el).addEventListener("click", () => exportReport("custom", list, "Discrepancies – " + g.t));
  }

  /* ======================= RECEIVABLES ======================= */
  function vRecv(el) {
    if (!S.result || !S.files.length) return emptyState(el);
    const rows = recvRows();
    const T = (k) => R.r2(rows.reduce((a, r) => a + r[k], 0));
    const kpi = (lb, v, s, cls) => '<div class="card kpi ' + (cls || "") + '"><div class="lb">' + lb + '</div><div class="v">' + v + '</div><div class="s">' + s + "</div></div>";
    const recs = S.receipts.filter((r) => inScope(r.station, r.period)).sort((a, b) => (b.dateReceived || "").localeCompare(a.dateReceived || ""));
    const apps = S.approvals.filter((r) => inScope(r.station, r.period)).sort((a, b) => (b.dateApproved || "").localeCompare(a.dateApproved || ""));
    el.innerHTML = '<div class="banner info">A transaction appearing in the LandBank report is <b>reported</b>, not paid. Only amounts you record here from bank credits count as <b>reimbursed</b>. Outstanding = Validated − Confirmed reimbursements.</div>' +
      '<div class="grid g5 gap16">' +
      kpi("Reported by LandBank", P(T("lbReported")), N(rows.reduce((a, r) => a + r.lbCount, 0)) + " transactions") +
      kpi("Approved / validated", P(T("validated")), "Matched to Site Report · approved " + P(T("approved"))) +
      kpi("Actually reimbursed", P(T("reimbursed")), new Set(recs.filter((r) => !r.void).map((r) => r.batch || r.id)).size + " bank payment(s) recorded", "good") +
      kpi("Outstanding / unpaid", P(T("outstanding")), "Validated not yet received", T("outstanding") > 0.005 ? "bad" : "") +
      kpi("Pending validation", P(T("pending")), "Site claims not yet matched to LandBank") + "</div>" +
      '<div class="card gap16"><div class="hd"><h3>DOE subsidy receivable by claim period</h3><span class="grow"></span>' + (S.ro ? "" : '<button class="btn" id="add-app">Record approval</button><button class="btn primary" id="add-rec">Record reimbursement</button>') + '<button class="btn" id="rv-xl">' + ic("dl") + 'Export</button></div><div class="bd flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Claim Period</th><th>Site / Station</th><th class="n">Total Liters</th><th class="n">Total Subsidy</th><th class="n">LandBank Reported</th><th class="n">Validated</th><th class="n">Approved</th><th class="n">Confirmed Reimbursement</th><th class="n">Outstanding Receivable</th><th>Claim Status</th><th>Date Received</th><th>Remarks</th></tr></thead><tbody>' +
      (rows.length ? rows.map((r) => { const fin = finalOf(r.station, r.period); const lastRec = r.receipts.slice().sort((a, b) => (b.dateReceived || "").localeCompare(a.dateReceived || ""))[0]; return "<tr><td>" + monthName(r.period) + (fin ? ' <span class="tag">' + ic("lock").replace("<svg", '<svg style="width:9px;height:9px"') + " final</span>" : "") + '</td><td style="min-width:170px"><b>' + esc(r.station) + '</b><div class="xs muted">' + esc((S.stations.find((x) => x.code === r.station) || {}).name || "") + '</div></td><td class="n">' + L(r.siteLiters) + '</td><td class="n">' + P(r.siteSubsidy) + '</td><td class="n">' + P(r.lbReported) + '</td><td class="n">' + P(r.validated) + '</td><td class="n">' + P(r.approved) + '</td><td class="n">' + P(r.reimbursed) + '</td><td class="n ' + (r.outstanding > 0.005 ? "neg" : "") + '"><b>' + P(r.outstanding) + "</b></td><td>" + recvChip(r.claimStatus) + '</td><td class="small">' + esc(r.lastReceived || "—") + '</td><td class="small muted">' + esc(lastRec ? lastRec.remarks || "" : r.pending > 0.005 ? P(r.pending) + " pending validation" : "") + "</td></tr>"; }).join("") : '<tr><td colspan="12"><div class="empty small">No claims in scope.</div></td></tr>') +
      (rows.length > 1 ? '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + L(R.r3(rows.reduce((a, r) => a + r.siteLiters, 0))) + '</td><td class="n">' + P(T("siteSubsidy")) + '</td><td class="n">' + P(T("lbReported")) + '</td><td class="n">' + P(T("validated")) + '</td><td class="n">' + P(T("approved")) + '</td><td class="n">' + P(T("reimbursed")) + '</td><td class="n">' + P(T("outstanding")) + '</td><td colspan="3"></td></tr></tfoot>' : "</tbody>") + "</table></div></div></div>" +
      dailyCardHtml() +
      '<div class="grid g2"><div class="card"><div class="hd"><h3>Reimbursements received (bank credits)</h3></div><div class="bd flush">' + entryTable(recs, "receipt") + '</div></div><div class="card"><div class="hd"><h3>Approvals / validations from agency</h3></div><div class="bd flush">' + entryTable(apps, "approval") + "</div></div></div>";
    const a = $("#add-rec", el); if (a) a.addEventListener("click", () => entryForm("receipt"));
    const b = $("#add-app", el); if (b) b.addEventListener("click", () => entryForm("approval"));
    $("#rv-xl", el).addEventListener("click", () => exportReport("receivables"));
    $$("[data-void]", el).forEach((x) => x.addEventListener("click", () => voidEntry(x.dataset.kind, x.dataset.void)));
    bindDaily(el);
  }

  /* ---------- Reimbursement tracking: bank payments matched to daily LandBank reports ---------- */
  function dailyLbRows(ignorePeriod) {
    const days = new Map();
    for (const it of (S.result ? S.result.items : [])) {
      if (!it.lb || it.status === ST.DUP) continue;
      const l = it.lb, k = l.station + "|" + l.date;
      if (S.filter.station && l.station !== S.filter.station) continue;
      if (!ignorePeriod && S.filter.period && l.date.slice(0, 7) !== S.filter.period) continue;
      let d = days.get(k);
      if (!d) { d = { key: k, station: l.station, date: l.date, period: l.date.slice(0, 7), files: new Set(), count: 0, liters: 0, amount: 0, matched: 0, open: 0, timing: 0 }; days.set(k, d); }
      d.files.add(l.fileName); d.count++; d.liters += l.liters || 0; d.amount += l.subsidy;
      if (it.site && !it.flags.suggestion) d.matched++;
      if (it.status !== ST.MATCHED && !it.resolved) { if (it.flags.timing) d.timing++; else d.open++; }
    }
    const out = [];
    for (const d of days.values()) {
      const rc = S.receipts.filter((r) => !r.void && r.lbKey === d.key);
      Object.assign(d, { liters: R.r3(d.liters), amount: R.r2(d.amount), files: Array.from(d.files), receipts: rc,
        paid: R.r2(rc.reduce((a, r) => a + (+r.amount || 0), 0)), status: rc.length ? "Reimbursed" : "Unpaid",
        recon: d.open ? d.open + " open item(s)" : d.timing ? d.timing + " cut-off item(s)" : "Fully reconciled",
        payDate: rc.map((r) => r.dateReceived).sort().pop() || "", refs: Array.from(new Set(rc.map((r) => r.ref))).join(", "), batches: Array.from(new Set(rc.map((r) => r.batch).filter(Boolean))) });
      out.push(d);
    }
    return out.sort((a, b) => (a.station + a.date).localeCompare(b.station + b.date));
  }
  function bankPayments() {
    const by = new Map();
    for (const r of S.receipts) {
      if (!r.batch) continue;
      let p = by.get(r.batch);
      if (!p) { p = { batch: r.batch, ref: r.ref, date: r.dateReceived, station: r.station, receipts: [], remarks: r.remarks || "", note: r.override || "", userId: r.userId, userName: r.userName, ts: r.ts }; by.set(r.batch, p); }
      p.receipts.push(r);
    }
    const out = [];
    for (const p of by.values()) {
      const live = p.receipts.filter((r) => !r.void);
      p.void = !live.length;
      const use = live.length ? live : p.receipts;
      const dayR = use.filter((r) => r.lbKey);
      p.days = dayR.map((r) => r.lbDate).sort();
      p.from = p.days[0] || ""; p.to = p.days[p.days.length - 1] || "";
      p.daysTotal = R.r2(dayR.reduce((a, r) => a + (+r.amount || 0), 0));
      p.bank = R.r2(use.reduce((a, r) => a + (+r.amount || 0), 0));
      p.diff = R.r2(p.bank - p.daysTotal);
      p.voidReason = p.void ? (p.receipts[0].voidReason || "") : "";
      if (S.filter.station && p.station !== S.filter.station) continue;
      if (S.filter.period && !p.days.some((d) => d.startsWith(S.filter.period)) && !(p.date || "").startsWith(S.filter.period)) continue;
      out.push(p);
    }
    return out.sort((a, b) => (b.date + b.ts).localeCompare(a.date + a.ts));
  }
  function coverageGaps(days) {
    const runs = [], missing = [];
    const byStation = {};
    for (const d of days) (byStation[d.station] = byStation[d.station] || []).push(d);
    for (const st of Object.keys(byStation)) {
      const list = byStation[st].sort((a, b) => a.date.localeCompare(b.date));
      let run = null;
      for (let i = 0; i < list.length; i++) {
        const d = list[i], prev = list[i - 1];
        const consecutive = prev && R.toMs(d.date) - R.toMs(prev.date) === 86400000;
        if (d.status === "Unpaid") {
          if (run && consecutive && prev.status === "Unpaid") { run.to = d.date; run.count++; run.amount += d.amount; run.days.push(d); }
          else { run = { station: st, from: d.date, to: d.date, count: 1, amount: d.amount, days: [d] }; runs.push(run); }
        } else run = null;
      }
      const have = new Set(list.map((d) => d.date));
      let gap = null;
      for (let t = R.toMs(list[0].date); t <= R.toMs(list[list.length - 1].date); t += 86400000) {
        const ds = R.msToDate(t);
        if (!have.has(ds)) { if (gap && R.toMs(ds) - R.toMs(gap.to) === 86400000) { gap.to = ds; gap.count++; } else { gap = { station: st, from: ds, to: ds, count: 1 }; missing.push(gap); } }
      }
    }
    runs.forEach((r) => (r.amount = R.r2(r.amount)));
    return { runs, missing };
  }
  const rangeTxt = (a, b) => (a === b ? a : a + " → " + b);
  function dailyCardHtml() {
    const all = dailyLbRows();
    const paidDays = all.filter((d) => d.status === "Reimbursed"), unpaid = all.filter((d) => d.status === "Unpaid");
    const gaps = coverageGaps(all);
    const pays = bankPayments();
    const livePays = pays.filter((p) => !p.void);
    const mini = (lb, v, s, cls) => '<div class="card kpi ' + (cls || "") + '" style="box-shadow:none"><div class="lb">' + lb + '</div><div class="v" style="font-size:19px">' + v + '</div><div class="s">' + s + "</div></div>";
    // --- coverage card
    let h = '<div class="card gap16"><div class="hd"><h3>Reimbursement coverage</h3><span class="sub">by daily LandBank report · tracked separately from Site vs LandBank discrepancies</span></div><div class="bd">' +
      '<div class="grid g4">' +
      mini("Daily LandBank reports", N(all.length), "₱" + N(R.r2(all.reduce((a, d) => a + d.amount, 0)), 2) + " reported") +
      mini("Reimbursed", N(paidDays.length), P(R.r2(paidDays.reduce((a, d) => a + d.amount, 0))) + " covered by " + livePays.length + " bank payment(s)", "good") +
      mini("Unpaid / not yet covered", N(unpaid.length), P(R.r2(unpaid.reduce((a, d) => a + d.amount, 0))), unpaid.length ? "bad" : "") +
      mini("Missing LandBank reports", N(gaps.missing.reduce((a, g) => a + g.count, 0)) + " day(s)", "dates with no report uploaded", gaps.missing.length ? "bad" : "") + "</div>" +
      '<div class="grid g2" style="margin-top:14px"><div><div class="small" style="font-weight:600;margin-bottom:6px">Unpaid periods</div>' +
      (gaps.runs.length ? '<table class="t"><thead><tr><th>Station</th><th>Period not yet reimbursed</th><th class="n">Reports</th><th class="n">LandBank amount</th><th></th></tr></thead><tbody>' +
        gaps.runs.map((r, i) => '<tr><td class="small">' + esc(r.station) + '</td><td style="white-space:nowrap"><b>' + esc(rangeTxt(r.from, r.to)) + '</b></td><td class="n">' + r.count + '</td><td class="n">' + P(r.amount) + "</td><td>" + (S.ro ? "" : '<button class="btn sm" data-payrun="' + i + '">Record payment</button>') + "</td></tr>").join("") + "</tbody></table>"
        : '<div class="small muted">' + (all.length ? "Every daily LandBank report in scope is covered by a bank payment." : "No LandBank reports in scope.") + "</div>") +
      '</div><div><div class="small" style="font-weight:600;margin-bottom:6px">Missing daily LandBank reports</div>' +
      (gaps.missing.length ? '<table class="t"><thead><tr><th>Station</th><th>Dates with no LandBank report</th><th class="n">Days</th></tr></thead><tbody>' + gaps.missing.map((g) => '<tr><td class="small">' + esc(g.station) + '</td><td style="white-space:nowrap">' + esc(rangeTxt(g.from, g.to)) + '</td><td class="n">' + g.count + "</td></tr>").join("") + '</tbody></table><div class="xs muted" style="margin-top:4px">Upload these reports, or confirm with LandBank that there were no DOE transactions on those dates.</div>'
        : '<div class="small muted">' + (all.length ? "None — every date between the first and last report has a LandBank report." : "—") + "</div>") +
      "</div></div></div></div>";
    // --- bank payments card
    h += '<div class="card gap16"><div class="hd"><h3>Bank payments (reimbursements)</h3><span class="sub">' + livePays.length + " payment(s) · " + P(R.r2(livePays.reduce((a, p) => a + p.bank, 0))) + ' received</span><span class="grow"></span>' + (S.ro ? "" : '<button class="btn primary" id="pay-new">' + ic("check") + "Record bank payment</button>") + '</div><div class="bd flush"><div class="tbl-wrap" style="max-height:50vh"><table class="t"><thead><tr><th>Date received</th><th>Bank reference</th><th>Station</th><th>Period covered</th><th class="n">Reports</th><th class="n">Daily reports total</th><th class="n">Bank amount</th><th class="n">Difference</th><th>Recorded by</th><th></th></tr></thead><tbody>' +
      (pays.length ? pays.map((p) => '<tr style="' + (p.void ? "opacity:.5;text-decoration:line-through" : "") + '"><td style="white-space:nowrap">' + esc(p.date) + "</td><td>" + (p.ref ? esc(p.ref) : '<span class="muted">—</span>') + (p.remarks ? '<div class="xs muted">' + esc(p.remarks) + "</div>" : "") + (p.void ? '<div class="xs neg">Undone: ' + esc(p.voidReason) + "</div>" : "") + '</td><td class="small">' + esc(p.station) + '</td><td style="white-space:nowrap"><b>' + esc(p.from ? rangeTxt(p.from, p.to) : "—") + '</b></td><td class="n">' + p.days.length + '</td><td class="n">' + P(p.daysTotal) + '</td><td class="n"><b>' + P(p.bank) + '</b></td><td class="n ' + (Math.abs(p.diff) > 0.004 ? "neg" : "") + '">' + (Math.abs(p.diff) > 0.004 ? P(p.diff) : "—") + (p.note && Math.abs(p.diff) > 0.004 ? '<div class="xs muted" style="text-align:left">' + esc(p.note) + "</div>" : "") + '</td><td class="small">' + esc(who(p)) + '<div class="xs muted">' + fmtTs(p.ts) + '</div></td><td><div style="display:flex;flex-direction:column;gap:4px"><button class="btn sm" data-paydet="' + esc(p.batch) + '">Days</button>' + (!p.void && !S.ro ? '<button class="btn sm danger" data-payundo="' + esc(p.batch) + '">Undo</button>' : "") + "</div></td></tr>").join("")
        : '<tr><td colspan="10"><div class="empty small">No bank payments recorded yet. Click <b>Record bank payment</b> and enter the amount from the bank statement.</div></td></tr>') +
      "</tbody></table></div></div></div>";
    // --- daily reports card
    const list = all.filter((d) => !S.dly.status || d.status === S.dly.status);
    const nSel = list.filter((d) => S.dly.sel.has(d.key) && d.status === "Unpaid").length;
    const reconChip = (d) => '<span class="chip ' + (d.open ? "critical" : d.timing ? "warn" : "good") + '" style="cursor:pointer" data-dayrecon="' + esc(d.key) + '" title="Show this day in Reconciliation">' + esc(d.recon) + "</span>";
    h += '<div class="card gap16"><div class="hd" style="flex-wrap:wrap"><h3>Daily LandBank reports</h3><span class="sub">' + paidDays.length + " of " + all.length + ' reimbursed</span><span class="grow"></span>' +
      '<select id="dly-st"><option value=""' + (!S.dly.status ? " selected" : "") + '>All reports</option><option value="Unpaid"' + (S.dly.status === "Unpaid" ? " selected" : "") + '>Unpaid only</option><option value="Reimbursed"' + (S.dly.status === "Reimbursed" ? " selected" : "") + ">Reimbursed only</option></select>" +
      (S.ro ? "" : '<button class="btn" id="dly-mark"' + (nSel ? "" : " disabled") + ">Record bank payment for selected" + (nSel ? " (" + nSel + ")" : "") + "</button>") + "</div>" +
      '<div class="bd flush"><div class="tbl-wrap" style="max-height:60vh"><table class="t"><thead><tr><th>' + (S.ro ? "" : '<input type="checkbox" id="dly-all" title="Select all unpaid">') + '</th><th>Report date</th><th>Station</th><th>LandBank file</th><th class="n">Txns</th><th class="n">Liters</th><th class="n">LandBank amount</th><th>Reimbursement</th><th>Paid by</th><th>Site vs LandBank</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map((d) => "<tr" + (S.dly.sel.has(d.key) ? ' class="sel"' : "") + "><td>" + (d.status === "Unpaid" && !S.ro ? '<input type="checkbox" data-dly="' + esc(d.key) + '"' + (S.dly.sel.has(d.key) ? " checked" : "") + ">" : d.status === "Reimbursed" ? ic("check").replace("<svg", '<svg style="width:15px;height:15px;color:#0ca30c"') : "") +
        '</td><td style="white-space:nowrap"><b>' + esc(d.date) + '</b></td><td class="small">' + esc(d.station) + '</td><td class="small">' + esc(d.files.join(", ")) + '</td><td class="n">' + N(d.count) + '</td><td class="n">' + L(d.liters) + '</td><td class="n">' + P(d.amount) + "</td><td>" +
        (d.status === "Reimbursed" ? '<span class="chip good">' + ic("check") + "Reimbursed</span>" : '<span class="chip critical">Unpaid</span>') + '</td><td class="small">' + (d.status === "Reimbursed" ? esc(d.payDate) + '<div class="xs muted">' + esc(d.refs) + "</div>" : "—") + "</td><td>" + reconChip(d) + "</td><td>" +
        (S.ro || d.status === "Reimbursed" ? "" : '<button class="btn sm" data-dlyone="' + esc(d.key) + '">Record payment</button>') + "</td></tr>").join("")
        : '<tr><td colspan="11"><div class="empty small">' + (all.length ? "No reports with this status." : "No LandBank reports uploaded for this scope.") + "</div></td></tr>") +
      (list.length > 1 ? '</tbody><tfoot><tr><td></td><td colspan="3">' + list.length + ' report(s)</td><td class="n">' + N(list.reduce((a, d) => a + d.count, 0)) + '</td><td class="n">' + L(R.r3(list.reduce((a, d) => a + d.liters, 0))) + '</td><td class="n">' + P(R.r2(list.reduce((a, d) => a + d.amount, 0))) + '</td><td colspan="4"></td></tr></tfoot>' : "</tbody>") +
      '</table></div></div><div class="bd small muted" style="border-top:1px solid #e3e3de"><b>Reimbursement</b> shows whether a bank payment covers the day. <b>Site vs LandBank</b> shows reconciliation discrepancies — the two are tracked separately.</div></div>';
    S._gapRuns = gaps.runs;
    return h;
  }
  function bindDaily(el) {
    const st = $("#dly-st", el); if (st) st.addEventListener("change", () => { S.dly.status = st.value; S.dly.sel.clear(); render(); });
    $$("[data-dly]", el).forEach((cb) => cb.addEventListener("change", () => { if (cb.checked) S.dly.sel.add(cb.dataset.dly); else S.dly.sel.delete(cb.dataset.dly); render(); }));
    const all = $("#dly-all", el);
    if (all) { const keys = $$("[data-dly]", el).map((c) => c.dataset.dly); all.checked = keys.length > 0 && keys.every((k) => S.dly.sel.has(k)); all.addEventListener("change", () => { keys.forEach((k) => all.checked ? S.dly.sel.add(k) : S.dly.sel.delete(k)); render(); }); }
    const mk = $("#dly-mark", el); if (mk) mk.addEventListener("click", () => { const rows = dailyLbRows(true).filter((d) => S.dly.sel.has(d.key) && d.status === "Unpaid"); if (rows.length) paymentDialog(rows); });
    const pn = $("#pay-new", el); if (pn) pn.addEventListener("click", () => paymentDialog(null));
    $$("[data-dlyone]", el).forEach((b) => b.addEventListener("click", () => { const d = dailyLbRows(true).find((x) => x.key === b.dataset.dlyone); if (d) paymentDialog([d]); }));
    $$("[data-payrun]", el).forEach((b) => b.addEventListener("click", () => { const r = (S._gapRuns || [])[+b.dataset.payrun]; if (r) paymentDialog(r.days); }));
    $$("[data-payundo]", el).forEach((b) => b.addEventListener("click", () => undoPayment(b.dataset.payundo)));
    $$("[data-paydet]", el).forEach((b) => b.addEventListener("click", () => paymentDetails(b.dataset.paydet)));
    $$("[data-dayrecon]", el).forEach((c) => c.addEventListener("click", () => { const [stn, date] = c.dataset.dayrecon.split("|"); S.filter.station = stn; S.filter.period = date.slice(0, 7); Object.assign(S.rc, { q: "", status: "", from: date, to: date, page: 0 }); go("recon"); }));
  }
  function suggestRun(days, amount) {
    const target = Math.round(amount * 100);
    let best = null;
    for (let i = 0; i < days.length; i++) {
      let s = 0;
      for (let j = i; j < days.length; j++) {
        s += Math.round(days[j].amount * 100);
        const d = Math.abs(s - target);
        if (!best || d < best.d || (d === best.d && j - i < best.j - best.i)) best = { i, j, d };
        if (s > target + 100000) break;
      }
    }
    return best;
  }
  function paymentDialog(pre) {
    if (!canChange()) return;
    const unpaidAll = dailyLbRows(true).filter((d) => d.status === "Unpaid");
    const stations = Array.from(new Set(unpaidAll.map((d) => d.station))).sort();
    if (!stations.length) { toast("All daily LandBank reports are already covered by a bank payment.", "ok"); return; }
    let station = pre && pre[0] ? pre[0].station : (S.filter.station && stations.includes(S.filter.station) ? S.filter.station : stations[0]);
    const sel = new Set(pre ? pre.map((d) => d.key) : []);
    const preTotal = pre ? R.r2(pre.reduce((a, d) => a + d.amount, 0)) : "";
    const m = modal('<div class="mh"><h3>Record bank payment</h3><span class="sub small muted">match one bank credit to the daily LandBank reports it covers</span></div><div class="mb">' +
      '<div class="form"><label>Station</label><select id="py-st">' + stations.map((s) => '<option value="' + esc(s) + '"' + (s === station ? " selected" : "") + ">" + esc(stationLabel(s)) + "</option>").join("") + "</select>" +
      '<label>Date received in bank</label><input type="date" id="py-date" value="' + new Date().toISOString().slice(0, 10) + '">' +
      '<label>Bank reference <span class="muted">(optional)</span></label><input type="text" id="py-ref" placeholder="optional — e.g. deposit or transaction no., if shown">' +
      '<label>Bank amount (₱)</label><div class="row"><input type="number" step="0.01" min="0" id="py-amt" value="' + (preTotal === "" ? "" : preTotal.toFixed(2)) + '" style="width:180px"><button class="btn sm" id="py-sug" type="button">Find matching days</button></div>' +
      '<label>Remarks</label><input type="text" id="py-rem"></div>' +
      '<div class="small" style="font-weight:600;margin:14px 0 6px">Unpaid daily LandBank reports — tick the days this payment covers</div><div id="py-list" class="tbl-wrap" style="max-height:38vh"></div>' +
      '<div id="py-sum" class="banner info" style="margin-top:12px"></div><div id="py-diff"></div>' +
      '<label class="row small" style="margin-top:10px"><input type="checkbox" id="py-ok"> The bank date and amount match the bank statement.</label>' +
      '</div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="py-save">' + ic("check") + "Save payment</button></div>", { wide: true });
    const days = () => unpaidAll.filter((d) => d.station === station).sort((a, b) => a.date.localeCompare(b.date));
    const drawList = () => {
      $("#py-list", m.el).innerHTML = '<table class="t"><thead><tr><th></th><th>Report date</th><th class="n">Txns</th><th class="n">LandBank amount</th><th>Site vs LandBank</th></tr></thead><tbody>' +
        days().map((d) => '<tr><td><input type="checkbox" data-pyd="' + esc(d.key) + '"' + (sel.has(d.key) ? " checked" : "") + '></td><td style="white-space:nowrap">' + esc(d.date) + '</td><td class="n">' + N(d.count) + '</td><td class="n">' + P(d.amount) + '</td><td class="small muted">' + esc(d.recon) + "</td></tr>").join("") + "</tbody></table>";
      $$("[data-pyd]", m.el).forEach((cb) => cb.addEventListener("change", () => { if (cb.checked) sel.add(cb.dataset.pyd); else sel.delete(cb.dataset.pyd); drawSum(); }));
      drawSum();
    };
    const drawSum = () => {
      const chosen = days().filter((d) => sel.has(d.key));
      const tot = R.r2(chosen.reduce((a, d) => a + d.amount, 0));
      const amt = $("#py-amt", m.el).value === "" ? null : R.r2(+$("#py-amt", m.el).value);
      const diff = amt == null ? null : R.r2(amt - tot);
      const ds = chosen.map((d) => d.date).sort();
      $("#py-sum", m.el).innerHTML = "<b>" + chosen.length + " report(s)</b>" + (ds.length ? " · covers <b>" + esc(rangeTxt(ds[0], ds[ds.length - 1])) + "</b>" : "") + " · daily reports total <b>" + P(tot) + "</b>" + (amt != null ? " · bank amount <b>" + P(amt) + "</b> · difference <b" + (Math.abs(diff) > 0.004 ? ' class="neg"' : "") + ">" + P(diff) + "</b>" + (Math.abs(diff) <= 0.004 && chosen.length ? " ✓ exact match" : "") : "");
      const dv = $("#py-diff", m.el);
      const need = diff != null && chosen.length && Math.abs(diff) > 0.004;
      if (need && !$("#py-note", m.el)) dv.innerHTML = '<div style="margin-top:8px"><label class="small muted">The bank amount differs from the selected reports. Explain the difference (required), e.g. bank charges, a day paid separately, an adjustment by LandBank.</label><textarea id="py-note"></textarea></div>';
      if (!need) dv.innerHTML = "";
    };
    $("#py-st", m.el).addEventListener("change", (e) => { station = e.target.value; sel.clear(); drawList(); });
    $("#py-amt", m.el).addEventListener("input", drawSum);
    $("#py-sug", m.el).addEventListener("click", () => {
      const amt = +$("#py-amt", m.el).value;
      if (!(amt > 0)) return toast("Enter the bank amount first.", "err");
      const ds = days(), b = suggestRun(ds, amt);
      if (!b) return;
      sel.clear(); for (let k = b.i; k <= b.j; k++) sel.add(ds[k].key);
      drawList();
      toast(b.d === 0 ? "Exact match: " + (b.j - b.i + 1) + " consecutive report(s), " + rangeTxt(ds[b.i].date, ds[b.j].date) + "." : "No exact match. Closest run: " + rangeTxt(ds[b.i].date, ds[b.j].date) + ", difference " + P((Math.round(amt * 100) - ds.slice(b.i, b.j + 1).reduce((a, d) => a + Math.round(d.amount * 100), 0)) / 100) + ". Adjust the ticks if needed.", b.d === 0 ? "ok" : "");
    });
    drawList();
    $("#py-save", m.el).addEventListener("click", async () => {
      const chosen = days().filter((d) => sel.has(d.key));
      const date = $("#py-date", m.el).value, ref = $("#py-ref", m.el).value.trim(), rem = $("#py-rem", m.el).value.trim();
      const amt = R.r2(+$("#py-amt", m.el).value);
      if (!date) return toast("Enter the date received.", "err");
      // bank reference is optional (often not shown on the bank statement)
      if (!(amt > 0)) return toast("Enter the bank amount.", "err");
      if (!chosen.length) return toast("Tick the daily LandBank reports this payment covers.", "err");
      const tot = R.r2(chosen.reduce((a, d) => a + d.amount, 0)), diff = R.r2(amt - tot);
      const note = $("#py-note", m.el) ? $("#py-note", m.el).value.trim() : "";
      if (Math.abs(diff) > 0.004 && !note) return toast("Explain the difference between the bank amount and the selected reports.", "err");
      if (!$("#py-ok", m.el).checked) return toast("Please confirm the payment matches the bank statement.", "err");
      if (ref) {
        const dup = S.receipts.find((r) => !r.void && r.ref && R.nh(r.ref) === R.nh(ref));
        if (dup) return toast("Bank reference " + ref + " was already recorded on " + dup.dateReceived + ". Duplicate recognition blocked.", "err");
      } else if (!m.el.dataset.dupok) {
        const sums = {};
        for (const r of S.receipts) if (!r.void && r.batch && r.station === station && r.dateReceived === date) sums[r.batch] = R.r2((sums[r.batch] || 0) + (+r.amount || 0));
        if (Object.values(sums).some((v) => Math.abs(v - amt) < 0.005)) { m.el.dataset.dupok = "1"; return toast("A payment of " + P(amt) + " received " + date + " for " + station + " is already recorded. If this is a separate payment, click Save payment again.", "err"); }
      }
      const batch = uid();
      const base = (extra) => clean(Object.assign({ station, ref, remarks: rem, dateReceived: date, batch, override: note }, extra, stamp()));
      for (const d of chosen) {
        const id = uid(), doc = base({ period: d.period, amount: d.amount, lbKey: d.key, lbDate: d.date });
        S.receipts.push(Object.assign({ id }, doc)); if (!(await put("receipts", id, doc))) { m.close(); render(); return; }
      }
      if (Math.abs(diff) > 0.004) {
        const last = chosen[chosen.length - 1], id = uid(), doc = base({ period: last.period, amount: diff, diffOf: batch, remarks: "Difference vs daily LandBank reports: " + note + (rem ? " · " + rem : "") });
        S.receipts.push(Object.assign({ id }, doc)); await put("receipts", id, doc);
      }
      const ds = chosen.map((d) => d.date).sort();
      await audit("BANK_PAYMENT", "Bank payment " + P(amt) + (ref ? " ref " + ref : " (no bank reference)") + " received " + date + " for " + station + " matched to " + chosen.length + " daily LandBank report(s) " + rangeTxt(ds[0], ds[ds.length - 1]) + " (reports total " + P(tot) + (Math.abs(diff) > 0.004 ? ", difference " + P(diff) + ": " + note : ", exact match") + ")" + (rem ? ". " + rem : ""), batch);
      S.dly.sel.clear(); m.close(); render(); toast("Bank payment saved — " + chosen.length + " daily report(s) marked reimbursed.", "ok");
    });
  }
  function paymentDetails(batch) {
    const rs = S.receipts.filter((r) => r.batch === batch).sort((a, b) => (a.lbDate || "9").localeCompare(b.lbDate || "9"));
    if (!rs.length) return;
    modal('<div class="mh"><h3>Bank payment ' + (rs[0].ref ? esc(rs[0].ref) : "received " + esc(rs[0].dateReceived)) + "</h3></div><div class=\"mb\"><p class=\"small\">Received " + esc(rs[0].dateReceived) + " · " + esc(rs[0].station) + '</p><table class="t"><thead><tr><th>Daily LandBank report</th><th class="n">Amount</th><th>Note</th></tr></thead><tbody>' +
      rs.map((r) => '<tr style="' + (r.void ? "opacity:.5;text-decoration:line-through" : "") + '"><td>' + (r.lbDate ? esc(r.lbDate) : "<i>Difference</i>") + '</td><td class="n">' + P(+r.amount) + '</td><td class="small muted">' + esc(r.diffOf ? r.remarks : "") + "</td></tr>").join("") +
      '</tbody><tfoot><tr><td>Bank amount</td><td class="n">' + P(R.r2(rs.filter((r) => !r.void).reduce((a, r) => a + (+r.amount || 0), 0))) + '</td><td></td></tr></tfoot></table></div><div class="mf"><button class="btn" data-close>Close</button></div>');
  }
  async function undoPayment(batch) {
    const rs = S.receipts.filter((r) => r.batch === batch && !r.void);
    if (!rs.length) return;
    const total = R.r2(rs.reduce((a, r) => a + (+r.amount || 0), 0));
    const ok = await confirmBox("Undo bank payment " + (rs[0].ref || "received " + rs[0].dateReceived) + "?", "<p>The payment of " + P(total) + " will be voided and its " + rs.filter((r) => r.lbKey).length + " daily LandBank report(s) return to <b>Unpaid</b>. The entry stays on record, struck through.</p>", "Undo payment", { danger: true, reason: "Reason" });
    if (!ok) return;
    for (const r of rs) {
      Object.assign(r, { void: true, voidReason: ok.reason, voidTs: nowIso(), voidBy: S.me.id || S.me.name || "" });
      const save = Object.assign({}, r); delete save.id; delete save._k;
      await put("receipts", r.id, clean(save));
    }
    await audit("UNDO_BANK_PAYMENT", "Undid bank payment " + (rs[0].ref || "received " + rs[0].dateReceived) + " (" + P(total) + ", " + rs[0].station + "). Reason: " + ok.reason, batch);
    render();
  }
  function recvChip(s) { const c = /Fully/.test(s) ? "good" : /Over/.test(s) ? "critical" : /Partially|Approved/.test(s) ? "warn" : "neutral"; return '<span class="chip ' + c + '">' + esc(s) + "</span>"; }
  function entryTable(list, kind) {
    if (!list.length) return '<div class="empty small">None recorded.</div>';
    return '<table class="t"><thead><tr><th>Date</th><th>Station / period</th><th class="n">Amount</th><th>Reference</th><th>Recorded by</th><th></th></tr></thead><tbody>' + list.map((r) => '<tr style="' + (r.void ? "opacity:.5;text-decoration:line-through" : "") + '"><td>' + esc(kind === "receipt" ? r.dateReceived : r.dateApproved) + '</td><td class="small">' + esc(r.station) + " · " + esc(r.period) + '</td><td class="n">' + P(+r.amount) + '</td><td class="small">' + esc(r.ref) + (r.lbDate ? '<div class="xs" style="color:#1c5cab">LandBank report ' + esc(r.lbDate) + "</div>" : "") + (r.remarks ? '<div class="xs muted">' + esc(r.remarks) + "</div>" : "") + (r.void ? '<div class="xs neg">Voided: ' + esc(r.voidReason || "") + "</div>" : "") + '</td><td class="small">' + esc(who(r)) + '<div class="xs muted">' + fmtTs(r.ts) + "</div></td><td>" + (!r.void && !S.ro ? '<button class="btn sm danger" data-kind="' + kind + '" data-void="' + esc(r.id) + '">Void</button>' : "") + "</td></tr>").join("") + "</tbody></table>";
  }
  function entryForm(kind) {
    if (!canChange()) return;
    const all = R.receivables(S.result.items, S.receipts.filter((r) => !r.void), S.approvals.filter((a) => !a.void));
    const opts = all.map((r) => '<option value="' + esc(r.station + "|" + r.period) + '"' + (inScope(r.station, r.period) && S.filter.station && S.filter.period ? " selected" : "") + ">" + esc(stationLabel(r.station)) + " · " + monthName(r.period) + " — outstanding " + P(r.outstanding) + "</option>").join("");
    const isR = kind === "receipt";
    const m = modal('<div class="mh"><h3>' + (isR ? "Record reimbursement received" : "Record agency approval") + '</h3></div><div class="mb"><div class="form">' +
      "<label>Claim (station · period)</label><select id=\"e-claim\">" + opts + "</select>" +
      "<label>Amount (₱)</label><input type=\"number\" step=\"0.01\" min=\"0\" id=\"e-amt\">" +
      "<label>" + (isR ? "Date received in bank" : "Date approved") + '</label><input type="date" id="e-date" value="' + new Date().toISOString().slice(0, 10) + '">' +
      "<label>" + (isR ? "Bank / LandBank credit reference" : "Approval reference") + ' <span class="muted">(optional)</span>' + '</label><input type="text" id="e-ref">' +
      '<label>Remarks</label><input type="text" id="e-rem"></div>' + '<p class="small muted">' + (isR ? "Each bank reference can be recorded only once, to prevent recognizing the same reimbursement twice." : "Approval is tracked separately from validation and payment.") + '</p><div id="e-warn"></div></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="e-ok">Save</button></div>');
    $("#e-ok", m.el).addEventListener("click", async () => {
      const [station, period] = ($("#e-claim", m.el).value || "|").split("|");
      const amount = R.r2(+$("#e-amt", m.el).value), date = $("#e-date", m.el).value, ref = $("#e-ref", m.el).value.trim(), remarks = $("#e-rem", m.el).value.trim();
      if (!station || !period) return toast("Choose a claim.", "err");
      if (!(amount > 0)) return toast("Enter an amount greater than zero.", "err");
      if (!date) return toast("Enter the date.", "err");
      // reference is optional
      const list = isR ? S.receipts : S.approvals;
      const dup = ref && list.find((r) => !r.void && r.ref && R.nh(r.ref) === R.nh(ref));
      if (dup) return toast("Reference " + ref + " was already recorded on " + (dup.dateReceived || dup.dateApproved) + " for " + dup.station + " " + dup.period + ". Duplicate recognition blocked.", "err");
      const row = all.find((r) => r.station === station && r.period === period);
      const cap = isR ? row.validated - row.reimbursed : row.validated - row.approved;
      let override = "";
      if (amount > cap + 0.005) {
        const w = $("#e-warn", m.el);
        if (!w.dataset.shown) { w.dataset.shown = "1"; w.innerHTML = '<div class="banner err">This exceeds the ' + (isR ? "validated amount still outstanding" : "validated amount not yet approved") + " (" + P(cap) + ") by " + P(amount - cap) + '. To record anyway, give a reason and click Save again.</div><textarea id="e-ovr" placeholder="Reason (e.g. LandBank also paid items still under validation)"></textarea>'; return; }
        override = ($("#e-ovr", m.el).value || "").trim();
        if (!override) return toast("Enter a reason for recording more than the validated amount.", "err");
      }
      const id = uid();
      const doc = clean(Object.assign({ station, period, amount, ref, remarks, override }, isR ? { dateReceived: date } : { dateApproved: date }, stamp()));
      list.push(Object.assign({ id }, doc));
      await put(isR ? "receipts" : "approvals", id, doc);
      await audit(isR ? "REIMBURSEMENT" : "APPROVAL", (isR ? "Recorded reimbursement " : "Recorded approval ") + P(amount) + " for " + station + " " + period + ", ref " + ref + ", dated " + date + (override ? ". Over validated amount — reason: " + override : "") + (remarks ? ". " + remarks : ""), id);
      m.close(); render(); toast("Saved.", "ok");
    });
  }
  async function voidEntry(kind, id) {
    const list = kind === "receipt" ? S.receipts : S.approvals;
    const r = list.find((x) => x.id === id); if (!r) return;
    const ok = await confirmBox("Void this " + kind + "?", "<p>" + P(+r.amount) + " · ref " + esc(r.ref) + ". The entry stays on record, struck through, and stops counting.</p>", "Void", { danger: true, reason: "Reason" });
    if (!ok) return;
    Object.assign(r, { void: true, voidReason: ok.reason, voidTs: nowIso(), voidBy: S.me.id || S.me.name || "" });
    const save = Object.assign({}, r); delete save.id; delete save._k;
    await put(kind === "receipt" ? "receipts" : "approvals", id, clean(save));
    await audit("VOID_" + kind.toUpperCase(), "Voided " + kind + " " + P(+r.amount) + " ref " + r.ref + " (" + r.station + " " + r.period + "). Reason: " + ok.reason, id);
    render();
  }

  /* ======================= REPORTS & EXPORT ======================= */
  let dlNs;
  async function downloadsNs() { if (dlNs !== undefined) return dlNs; dlNs = null; if (window.claude && window.claude.use) { try { dlNs = await window.claude.use("downloads"); } catch (e) { dlNs = null; } } return dlNs; }
  async function saveFile(filename, data, mime) {
    const ns = await downloadsNs();
    if (ns) {
      try { await ns.save({ filename, data: data instanceof Blob ? data : new Blob([data], { type: mime || "application/octet-stream" }) }); toast("Saved " + filename, "ok"); }
      catch (e) { if (e && e.code === "declined") return; toast("Download not available: " + ((e && e.message) || e.code || e), "err"); }
      return;
    }
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || "application/octet-stream" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function scopeText() { return (S.filter.station ? stationLabel(S.filter.station) : "All stations") + " · " + monthName(S.filter.period); }
  function genBy() { return (S.store.mode === "shared" ? (S.names[S.me.id] || "Signed-in user") : (S.me.name || "Local user")) + " · " + fmtTs(nowIso()); }
  const ITEM_COLS = [
    { h: "Transaction Date", f: (i) => i.date, w: 12 }, { h: "Time", f: (i) => i.time || "", w: 9 }, { h: "Station", f: (i) => i.station, w: 10 },
    { h: "Site Invoice No.", f: (i) => i.site ? i.site.invoice : "", w: 14 }, { h: "LandBank Invoice No.", f: (i) => i.lb ? i.lb.invoice : "", w: 14 }, { h: "LBP Reference", f: (i) => i.lb ? i.lb.lbRef : "", w: 24 },
    { h: "Site Liters", f: (i) => i.site ? i.siteLiters : null, t: "l", w: 10 }, { h: "LandBank Liters", f: (i) => i.lbLiters, t: "l", w: 10 },
    { h: "Site Subsidy", f: (i) => i.siteSubsidy, t: "p", w: 12 }, { h: "LandBank Amount", f: (i) => i.lbSubsidy, t: "p", w: 12 }, { h: "Variance", f: (i) => i.status === ST.DUP ? 0 : i.variance, t: "p", w: 10 },
    { h: "Status", f: (i) => i.status, w: 20 }, { h: "Match Level", f: (i) => i.level || "", w: 8 }, { h: "Cut-off", f: (i) => i.flags.timing ? "Yes" : "", w: 7 },
    { h: "Remarks", f: (i) => i.remarks.join(" "), w: 60 }, { h: "Investigation Notes", f: (i) => i.notes.map((n) => n.text + " (" + who(n) + ", " + fmtTs(n.ts) + ")").join(" | "), w: 40 }, { h: "Resolved", f: (i) => i.resolved ? "Yes — " + (i.resolved.remark || "") : "", w: 16 }
  ];
  const PDF_ITEM_COLS = [0, 3, 4, 6, 7, 8, 9, 10, 11, 14];
  function reportDefs() {
    const items = scopedItems();
    const sm = R.summarize(items, scopedRecs("site"), scopedRecs("lb"), S.settings);
    const br = bridgeRows(items, sm);
    const pairs = items.filter((i) => i.site && i.lb && !i.flags.suggestion);
    const summaryBlock = [["Scope", scopeText(), "s"], ["Subsidy rate", "From voucher code (DOE10 = ₱10, DOE12 = ₱12 per liter); otherwise ₱" + N(R.rateFor(S.settings, null), 2) + " per liter", "s"], ["Site Report transactions", sm.siteCount, "n"], ["LandBank transactions", sm.lbCount, "n"], ["Site Report liters" + (sm.siteLitersDerived ? " (implied)" : ""), sm.siteLiters, "l"], ["LandBank liters", sm.lbLiters, "l"], ["Site Report subsidy", sm.siteSubsidy, "p"], ["LandBank reported amount", sm.lbSubsidy, "p"], ["Expected subsidy (LandBank liters × rate)", sm.lbExpected, "p"], ["Matched transactions", sm.matchedCount, "n"], ["Unmatched transactions", sm.unmatchedCount, "n"], ["  of which cut-off/timing", sm.timingCount, "n"], ["Total variance (Site − LandBank)", sm.totalVariance, "p"]]
      .concat(br.rows.map((r) => ["  " + r[0], r[1], "p"])).concat([["Unexplained difference", br.unexplained, "p"]]);
    const recv = recvRows();
    const RECV_COLS = [{ h: "Claim Period", f: (r) => r.period, w: 10 }, { h: "Site / Station", f: (r) => stationLabel(r.station), w: 30 }, { h: "Total Liters", f: (r) => r.siteLiters, t: "l", w: 12 }, { h: "Total Subsidy", f: (r) => r.siteSubsidy, t: "p", w: 14 }, { h: "LandBank Reported Amount", f: (r) => r.lbReported, t: "p", w: 14 }, { h: "Validated", f: (r) => r.validated, t: "p", w: 14 }, { h: "Approved", f: (r) => r.approved, t: "p", w: 14 }, { h: "Confirmed Reimbursement", f: (r) => r.reimbursed, t: "p", w: 14 }, { h: "Outstanding Receivable", f: (r) => r.outstanding, t: "p", w: 14 }, { h: "Pending Validation", f: (r) => r.pending, t: "p", w: 14 }, { h: "Claim Status", f: (r) => r.claimStatus, w: 26 }, { h: "Date Received", f: (r) => r.lastReceived || "", w: 12 }, { h: "Remarks", f: (r) => r.receipts.map((x) => x.ref + (x.remarks ? ": " + x.remarks : "")).join("; "), w: 30 }];
    const monthly = {};
    for (const i of items) { const k = i.station + "|" + i.period; const m = monthly[k] = monthly[k] || { station: i.station, period: i.period, sc: 0, sl: 0, ss: 0, lc: 0, ll: 0, ls: 0, matched: 0, unmatched: 0, timing: 0, dups: 0, variance: 0 };
      if (i.status === ST.DUP) { m.dups++; continue; }
      if (i.site) { m.sc++; m.sl += i.siteLiters || 0; m.ss += i.siteSubsidy; } if (i.lb) { m.lc++; m.ll += i.lbLiters || 0; m.ls += i.lbSubsidy; }
      if (i.site && i.lb && !i.flags.suggestion) m.matched++; else m.unmatched++; if (i.flags.timing) m.timing++; }
    const monthlyRows = Object.values(monthly).map((m) => { const r = recv.find((x) => x.station === m.station && x.period === m.period) || {}; return Object.assign(m, { sl: R.r3(m.sl), ll: R.r3(m.ll), ss: R.r2(m.ss), ls: R.r2(m.ls), variance: R.r2(m.ss - m.ls), validated: r.validated || 0, reimbursed: r.reimbursed || 0, outstanding: r.outstanding || 0 }); }).sort((a, b) => (a.period + a.station).localeCompare(b.period + b.station));
    const MCOLS = [{ h: "Period", f: (r) => r.period, w: 10 }, { h: "Station", f: (r) => stationLabel(r.station), w: 30 }, { h: "Site Txns", f: (r) => r.sc, t: "n", w: 9 }, { h: "Site Liters", f: (r) => r.sl, t: "l", w: 12 }, { h: "Site Subsidy", f: (r) => r.ss, t: "p", w: 14 }, { h: "LandBank Txns", f: (r) => r.lc, t: "n", w: 9 }, { h: "LandBank Liters", f: (r) => r.ll, t: "l", w: 12 }, { h: "LandBank Amount", f: (r) => r.ls, t: "p", w: 14 }, { h: "Variance", f: (r) => r.variance, t: "p", w: 12 }, { h: "Matched", f: (r) => r.matched, t: "n", w: 9 }, { h: "Unmatched", f: (r) => r.unmatched, t: "n", w: 9 }, { h: "Cut-off", f: (r) => r.timing, t: "n", w: 8 }, { h: "Duplicates", f: (r) => r.dups, t: "n", w: 9 }, { h: "Validated", f: (r) => r.validated, t: "p", w: 14 }, { h: "Reimbursed", f: (r) => r.reimbursed, t: "p", w: 14 }, { h: "Outstanding", f: (r) => r.outstanding, t: "p", w: 14 }];
    const itemsSheet = (name, rows) => ({ name, cols: ITEM_COLS, rows, pdfCols: PDF_ITEM_COLS });
    return [
      { id: "summary", title: "DOE Site Report vs. LandBank Reconciliation Summary", desc: "Key totals, variance explanation, status counts and every transaction.", sheets: [{ name: "Summary", kv: summaryBlock }, { name: "Status breakdown", cols: [{ h: "Status", f: (r) => r[0], w: 26 }, { h: "Count", f: (r) => r[1].count, t: "n", w: 8 }, { h: "Site Subsidy", f: (r) => r[1].site, t: "p", w: 14 }, { h: "LandBank Amount", f: (r) => r[1].lb, t: "p", w: 14 }], rows: Object.entries(sm.byStatus) }, itemsSheet("All transactions", items)] },
      { id: "matched", title: "Matched Transactions Report", desc: "Transactions found in both reports (Level 1, 2, 3 and manual).", sheets: [itemsSheet("Matched", pairs)] },
      { id: "unsite", title: "Unmatched Site Transactions", desc: "In the Site Report but not matched to LandBank, incl. cut-off items.", sheets: [itemsSheet("Unmatched Site", items.filter((i) => i.site && (!i.lb || i.flags.suggestion) && i.status !== ST.DUP))] },
      { id: "unlb", title: "Unmatched LandBank Transactions", desc: "In the LandBank report but not matched to the Site Report.", sheets: [itemsSheet("Unmatched LandBank", items.filter((i) => i.lb && (!i.site || i.flags.suggestion) && i.status !== ST.DUP))] },
      { id: "variance", title: "Amount and Liter Variance Report", desc: "Matched transactions whose subsidy, liters or date differ, plus rounding.", sheets: [itemsSheet("Variances", pairs.filter((i) => [ST.AMOUNT, ST.LITER, ST.DATE, ST.VERIFY].includes(i.status) || i.flags.rounding))] },
      { id: "dups", title: "Duplicate Transactions Report", desc: "Repeated invoices or LandBank references, excluded from receivable.", sheets: [itemsSheet("Duplicates", items.filter((i) => i.status === ST.DUP))] },
      { id: "receivables", title: "Outstanding DOE Subsidy Receivables", desc: "Reported vs validated vs approved vs reimbursed, per claim period.", sheets: [{ name: "Receivables", cols: RECV_COLS, rows: recv }, { name: "Reimbursements", cols: [{ h: "Date Received", f: (r) => r.dateReceived, w: 12 }, { h: "Station", f: (r) => r.station, w: 10 }, { h: "Period", f: (r) => r.period, w: 9 }, { h: "Amount", f: (r) => +r.amount, t: "p", w: 14 }, { h: "Reference", f: (r) => r.ref, w: 20 }, { h: "Remarks", f: (r) => r.remarks || "", w: 30 }, { h: "Voided", f: (r) => r.void ? "VOID – " + (r.voidReason || "") : "", w: 20 }, { h: "Recorded by", f: (r) => who(r) + " " + fmtTs(r.ts), w: 28 }], rows: S.receipts.filter((r) => inScope(r.station, r.period)) }, { name: "Daily LandBank reports", cols: [{ h: "Report Date", f: (d) => d.date, w: 12 }, { h: "Station", f: (d) => d.station, w: 10 }, { h: "LandBank File", f: (d) => d.files.join(", "), w: 28 }, { h: "Transactions", f: (d) => d.count, t: "n", w: 10 }, { h: "Liters", f: (d) => d.liters, t: "l", w: 12 }, { h: "LandBank Amount", f: (d) => d.amount, t: "p", w: 14 }, { h: "Reimbursement", f: (d) => d.status, w: 12 }, { h: "Date Received", f: (d) => d.payDate, w: 12 }, { h: "Bank Reference", f: (d) => d.refs, w: 20 }, { h: "Site vs LandBank", f: (d) => d.recon, w: 20 }], rows: dailyLbRows() }, { name: "Bank payments", cols: [{ h: "Date Received", f: (p) => p.date, w: 12 }, { h: "Bank Reference", f: (p) => p.ref, w: 20 }, { h: "Station", f: (p) => p.station, w: 10 }, { h: "Period From", f: (p) => p.from, w: 12 }, { h: "Period To", f: (p) => p.to, w: 12 }, { h: "Reports", f: (p) => p.days.length, t: "n", w: 8 }, { h: "Daily Reports Total", f: (p) => p.void ? null : p.daysTotal, t: "p", w: 14 }, { h: "Bank Amount", f: (p) => p.void ? null : p.bank, t: "p", w: 14 }, { h: "Difference", f: (p) => p.void ? null : p.diff, t: "p", w: 12 }, { h: "Difference Note", f: (p) => p.note, w: 30 }, { h: "Status", f: (p) => p.void ? "UNDONE – " + p.voidReason : "Active", w: 16 }], rows: bankPayments() }, { name: "Unpaid periods", cols: [{ h: "Station", f: (r) => r.station, w: 10 }, { h: "From", f: (r) => r.from, w: 12 }, { h: "To", f: (r) => r.to, w: 12 }, { h: "Reports", f: (r) => r.count, t: "n", w: 8 }, { h: "LandBank Amount", f: (r) => r.amount, t: "p", w: 14 }], rows: coverageGaps(dailyLbRows()).runs }, { name: "Missing LandBank reports", cols: [{ h: "Station", f: (r) => r.station, w: 10 }, { h: "From", f: (r) => r.from, w: 12 }, { h: "To", f: (r) => r.to, w: 12 }, { h: "Days", f: (r) => r.count, t: "n", w: 8 }], rows: coverageGaps(dailyLbRows()).missing }] },
      { id: "monthly", title: "Monthly Subsidy Reconciliation Report", desc: "Per station and month: volumes, amounts, matching and receivable status.", sheets: [{ name: "Monthly", cols: MCOLS, rows: monthlyRows }] }
    ];
  }
  function cellVal(c, r) { const v = c.f(r); return v == null ? "" : v; }
  function buildXlsx(def, overrideRows, overrideTitle) {
    const wb = XLSX.utils.book_new();
    for (const sh of def.sheets) {
      const head = [[overrideTitle || def.title], ["Scope: " + scopeText()], ["Generated: " + genBy()], []];
      let ws;
      if (sh.kv) {
        ws = XLSX.utils.aoa_to_sheet(head.concat([["Item", "Value"]]).concat(sh.kv.map((k) => [k[0], k[1]])));
        const zf = { p: "#,##0.00", l: "#,##0.000", n: "#,##0" };
        for (let i = 0; i < sh.kv.length; i++) { const cell = ws[XLSX.utils.encode_cell({ r: head.length + 1 + i, c: 1 })]; if (cell && typeof cell.v === "number" && zf[sh.kv[i][2]]) cell.z = zf[sh.kv[i][2]]; }
        ws["!cols"] = [{ wch: 62 }, { wch: 20 }];
      } else {
        const rows = overrideRows && sh.name !== "Summary" && sh.name !== "Status breakdown" ? overrideRows : sh.rows;
        const aoa = head.concat([sh.cols.map((c) => c.h)]).concat(rows.map((r) => sh.cols.map((c) => cellVal(c, r))));
        if (sh.cols.some((c) => c.t === "p")) aoa.push(sh.cols.map((c, j) => j === 0 ? "TOTAL" : c.t === "p" ? R.r2(rows.reduce((a, r) => a + (+c.f(r) || 0), 0)) : c.t === "l" ? R.r3(rows.reduce((a, r) => a + (+c.f(r) || 0), 0)) : ""));
        ws = XLSX.utils.aoa_to_sheet(aoa);
        const fmt = { p: "#,##0.00", l: "#,##0.000", n: "#,##0" };
        for (let ri = head.length + 1; ri < aoa.length; ri++) sh.cols.forEach((c, j) => { if (!fmt[c.t]) return; const cell = ws[XLSX.utils.encode_cell({ r: ri, c: j })]; if (cell && typeof cell.v === "number") cell.z = fmt[c.t]; });
        ws["!cols"] = sh.cols.map((c) => ({ wch: c.w || 12 }));
        ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: head.length, c: 0 }, e: { r: Math.max(head.length, aoa.length - 1), c: sh.cols.length - 1 } }) };
      }
      XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    }
    return wb;
  }
  function fileStem(title) { return title.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60) + "_" + (S.filter.station || "All") + "_" + (S.filter.period || "AllPeriods"); }
  async function exportReport(id, rows, title) {
    const defs = reportDefs();
    let def = defs.find((d) => d.id === id);
    if (id === "custom") def = { title: title || "Transactions", sheets: [{ name: "Transactions", cols: ITEM_COLS, rows }] };
    const wb = buildXlsx(def, id === "summary" ? rows : null, title);
    const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    await saveFile(fileStem(def.title) + ".xlsx", new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    await audit("EXPORT", "Exported \"" + def.title + "\" to Excel (" + scopeText() + ")");
  }
  async function exportPdf(id) {
    const def = reportDefs().find((d) => d.id === id);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const pdfTxt = (x) => String(x == null ? "" : x).replace(/₱/g, "PHP ").replace(/[−–—]/g, "-").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/↔/g, "<->").replace(/→/g, "->").replace(/≈/g, "~").replace(/≠/g, "!=");
    const pdfNum = (v, t) => { if (v === "" || v == null) return ""; const n = Number(v); const z = Math.abs(n) < 0.0005 ? 0 : n; return t === "p" ? (z < 0 ? "-" : "") + "PHP " + Math.abs(z).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : t === "l" ? z.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : t === "n" ? z.toLocaleString("en-US") : pdfTxt(v); };
    const header = () => { doc.setFontSize(14); doc.setTextColor(18, 53, 91); doc.text(pdfTxt(def.title), 36, 36); doc.setFontSize(9); doc.setTextColor(90); doc.text(pdfTxt("Scope: " + scopeText() + "    Generated: " + genBy()), 36, 52); };
    header(); let y = 66;
    for (const sh of def.sheets) {
      if (y > 480) { doc.addPage(); header(); y = 66; }
      doc.setFontSize(11); doc.setTextColor(20); doc.text(sh.name, 36, y + 12); y += 18;
      if (sh.kv) {
        doc.autoTable({ startY: y, head: [["Item", "Value"]], body: sh.kv.map(([k, v, t]) => [pdfTxt(k), t === "s" ? pdfTxt(v) : pdfNum(v, t)]), styles: { fontSize: 8.5, cellPadding: 3 }, headStyles: { fillColor: [31, 79, 134] }, columnStyles: { 1: { halign: "right" } }, margin: { left: 36, right: 36 }, tableWidth: 460 });
      } else {
        const cols = sh.pdfCols ? sh.pdfCols.map((k) => sh.cols[k]) : sh.cols;
        const body = sh.rows.map((r) => cols.map((c) => pdfNum(cellVal(c, r), c.t)));
        if (cols.some((c) => c.t === "p")) body.push(cols.map((c, j) => j === 0 ? "TOTAL" : c.t === "p" ? pdfNum(R.r2(sh.rows.reduce((a, r) => a + (+c.f(r) || 0), 0)), "p") : ""));
        const cs = {}; cols.forEach((c, j) => { if (c.t) cs[j] = { halign: "right" }; if (c.h === "Remarks") cs[j] = { cellWidth: 230 }; });
        doc.autoTable({ startY: y, head: [cols.map((c) => pdfTxt(c.h))], body: body.length ? body : [[{ content: "No records", colSpan: cols.length }]], styles: { fontSize: 7, cellPadding: 2.5, overflow: "linebreak" }, headStyles: { fillColor: [31, 79, 134], fontSize: 7 }, columnStyles: cs, margin: { left: 24, right: 24 }, didDrawPage: () => { doc.setFontSize(8); doc.setTextColor(140); doc.text("Page " + doc.internal.getNumberOfPages(), W - 70, doc.internal.pageSize.getHeight() - 16); } });
      }
      y = doc.lastAutoTable.finalY + 22;
    }
    await saveFile(fileStem(def.title) + ".pdf", doc.output("blob"));
    await audit("EXPORT", "Exported \"" + def.title + "\" to PDF (" + scopeText() + ")");
  }
  function vReports(el) {
    if (!S.result || !S.files.length) return emptyState(el);
    const defs = reportDefs();
    el.innerHTML = '<div class="banner info">Reports use the current scope: <b>' + esc(scopeText()) + "</b>. Change station or period in the top bar.</div>" +
      '<div class="grid g2 gap16">' + defs.map((d, i) => '<div class="card"><div class="hd">' + ic("reports").replace("<svg", '<svg style="width:18px;height:18px;color:#1f4f86"') + "<h3>" + (i + 1) + ". " + esc(d.title) + '</h3></div><div class="bd"><p class="small muted" style="margin-top:0">' + esc(d.desc) + " " + d.sheets.filter((s) => s.rows).map((s) => s.rows.length + " row(s)").join(", ") + '</p><div class="row"><button class="btn" data-xl="' + d.id + '">' + ic("dl") + 'Excel</button><button class="btn" data-pdf="' + d.id + '">' + ic("dl") + "PDF</button></div></div></div>").join("") + "</div>" +
      '<div class="card"><div class="bd row"><button class="btn primary" id="all-xl">' + ic("dl") + 'All reports in one Excel workbook</button><span class="small muted">One sheet per report, same scope.</span></div></div>';
    $$("[data-xl]", el).forEach((b) => b.addEventListener("click", () => exportReport(b.dataset.xl)));
    $$("[data-pdf]", el).forEach((b) => b.addEventListener("click", () => exportPdf(b.dataset.pdf)));
    $("#all-xl", el).addEventListener("click", async () => {
      const wb = XLSX.utils.book_new(); const used = new Set();
      for (const d of defs) { const one = buildXlsx(d); for (const n of one.SheetNames) { let nm = n; let k = 2; while (used.has(nm)) nm = n.slice(0, 28) + " " + k++; used.add(nm); XLSX.utils.book_append_sheet(wb, one.Sheets[n], nm); } }
      await saveFile(fileStem("DOE_Subsidy_Reconciliation_All_Reports") + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
      await audit("EXPORT", "Exported all reports workbook (" + scopeText() + ")");
    });
  }

  /* ======================= SETTINGS ======================= */
  function vSettings(el) {
    const tabs = [["rate", "Subsidy rate"], ["match", "Matching rules"], ["stations", "Stations & passwords"], ["user", S.profile ? "My account" : "User"], ["audit", S.profile ? "Activity log" : "Audit trail"], ["data", "Data & backup"]];
    el.innerHTML = '<div class="tabs">' + tabs.map(([k, l]) => '<button data-t="' + k + '" class="' + (S.setTab === k ? "on" : "") + '">' + l + "</button>").join("") + '</div><div id="st-body"></div>';
    $$("[data-t]", el).forEach((b) => b.addEventListener("click", () => { S.setTab = b.dataset.t; render(); }));
    const body = $("#st-body", el);
    ({ rate: sRate, match: sMatch, stations: sStations, user: sUser, audit: sAudit, data: sData })[S.setTab](body);
  }
  const adminNote = () => S.canAdmin ? "" : '<div class="banner info">Only editors of this app can change these settings.</div>';
  function sRate(el) {
    const rates = S.settings.rates.slice().sort((a, b) => b.effective.localeCompare(a.effective));
    el.innerHTML = adminNote() + '<div class="grid g2"><div class="card"><div class="hd"><h3>Rate history</h3><span class="sub">the rate in effect on each transaction date is used</span></div><div class="bd flush"><table class="t"><thead><tr><th>Effective from</th><th class="n">Rate / liter</th><th>Authorized by</th><th>Reason</th><th>Recorded</th></tr></thead><tbody>' +
      rates.map((r) => "<tr><td>" + esc(r.effective) + '</td><td class="n">₱' + N(r.rate, 2) + "</td><td>" + esc(r.by) + '</td><td class="small">' + esc(r.reason) + '</td><td class="small">' + (r.ts ? fmtTs(r.ts) : "default") + "</td></tr>").join("") + "</tbody></table></div></div>" +
      '<div class="card"><div class="hd"><h3>Add a new subsidy rate</h3></div><div class="bd"><div class="form"><label>New rate (₱ per liter)</label><input type="number" step="0.01" min="0" id="r-rate"><label>Effective from</label><input type="date" id="r-eff"><label>Authorized by</label><input type="text" id="r-by" placeholder="Name and position of approver"><label>Reason / reference</label><input type="text" id="r-why" placeholder="e.g. DOE memo no."></div><div class="row end" style="margin-top:12px"><button class="btn primary" id="r-save"' + (S.canAdmin ? "" : " disabled") + ">Add rate</button></div><p class=\"small muted\">Source amounts are never overwritten — the rate is used only for expected-subsidy checks and implied liters. Site rows whose Reference Code is DOE + a number (e.g. DOE10, DOE12) use that number as the rate; this setting applies to all other rows.</p></div></div></div>";
    $("#r-save", el).addEventListener("click", async () => {
      if (!canChange()) return;
      const rate = +$("#r-rate", el).value, eff = $("#r-eff", el).value, by = $("#r-by", el).value.trim(), why = $("#r-why", el).value.trim();
      if (!(rate > 0) || !eff || !by || !why) return toast("Fill in rate, effective date, authorizer and reason.", "err");
      const ok = await confirmBox("Change subsidy rate?", "<p>New rate <b>₱" + N(rate, 2) + "</b> per liter effective <b>" + esc(eff) + "</b>, authorized by " + esc(by) + ". Expected-subsidy checks for transactions on or after this date will use the new rate.</p>", "Confirm rate change");
      if (!ok) return;
      S.settings.rates.push(clean(Object.assign({ rate, effective: eff, by, reason: why }, { ts: nowIso(), userId: S.me.id || undefined })));
      if (await put("settings", "main", { data: S.settings })) await audit("RATE_CHANGE", "Subsidy rate ₱" + N(rate, 2) + "/L effective " + eff + " authorized by " + by + " — " + why);
      recompute(); render(); toast("Rate added.", "ok");
    });
  }
  function sMatch(el) {
    const s = S.settings;
    const offs = S.result ? Object.entries(S.result.offsets) : [];
    el.innerHTML = adminNote() + '<div class="card" style="max-width:820px"><div class="hd"><h3>Matching tolerances</h3></div><div class="bd"><div class="form">' +
      '<label>Amount tolerance (₱)</label><div class="row"><input type="number" step="0.01" min="0" id="m-amt" value="' + s.amountTol + '" style="width:110px"><span class="small muted">Differences up to this are treated as rounding (default ₱0.01).</span></div>' +
      '<label>Liter tolerance (L)</label><div class="row"><input type="number" step="0.001" min="0" id="m-lit" value="' + s.literTol + '" style="width:110px"><span class="small muted">Per transaction.</span></div>' +
      '<label>Time window (± minutes)</label><div class="row"><input type="number" step="1" min="0" id="m-win" value="' + s.timeWindowMin + '" style="width:110px"><span class="small muted">For Level 2/3 matching, after clock adjustment.</span></div>' +
      '<label>LandBank clock offset</label><div class="row"><select id="m-om"><option value="auto"' + (s.offsetMode === "auto" ? " selected" : "") + '>Auto-detect from invoice matches</option><option value="manual"' + (s.offsetMode === "manual" ? " selected" : "") + '>Manual</option></select><input type="number" step="0.1" id="m-off" value="' + s.offsetMin + '" style="width:90px"><span class="small muted">minutes (manual / fallback)</span></div>' +
      '<label>Date tolerance (days)</label><div class="row"><input type="number" step="1" min="0" id="m-dd" value="' + s.dateTolDays + '" style="width:110px"><span class="small muted">Larger differences on matched records → DATE MISMATCH.</span></div>' +
      '<label>Level 3 matches</label><label class="row small"><input type="checkbox" id="m-l3"' + (s.autoAcceptL3 ? " checked" : "") + "> Auto-accept unique amount + time matches (otherwise suggested for review)</label>" +
      '<label>Ambiguous dates</label><select id="m-do"><option value="MDY"' + (s.dateOrder === "MDY" ? " selected" : "") + '>MM/DD/YYYY</option><option value="DMY"' + (s.dateOrder === "DMY" ? " selected" : "") + ">DD/MM/YYYY</option></select>" +
      '</div><div class="small muted" style="margin-top:12px">' + offs.map(([st, o]) => esc(st) + ": detected " + (o.detected != null ? N(o.detected, 1) + " min from " + o.n + " matches" : "n/a") + ", using " + N(o.used, 1) + " min").join("<br>") + '</div><div class="row end" style="margin-top:12px"><button class="btn primary" id="m-save"' + (S.canAdmin ? "" : " disabled") + ">Save & re-run</button></div></div></div>";
    $("#m-save", el).addEventListener("click", async () => {
      if (!canChange()) return;
      const before = JSON.stringify({ a: s.amountTol, l: s.literTol, w: s.timeWindowMin, om: s.offsetMode, o: s.offsetMin, d: s.dateTolDays, l3: s.autoAcceptL3, do: s.dateOrder });
      Object.assign(s, { amountTol: Math.max(0, +$("#m-amt", el).value || 0), literTol: Math.max(0, +$("#m-lit", el).value || 0), timeWindowMin: Math.max(0, +$("#m-win", el).value || 0), offsetMode: $("#m-om", el).value, offsetMin: +$("#m-off", el).value || 0, dateTolDays: Math.max(0, Math.round(+$("#m-dd", el).value || 0)), autoAcceptL3: $("#m-l3", el).checked, dateOrder: $("#m-do", el).value });
      const after = JSON.stringify({ a: s.amountTol, l: s.literTol, w: s.timeWindowMin, om: s.offsetMode, o: s.offsetMin, d: s.dateTolDays, l3: s.autoAcceptL3, do: s.dateOrder });
      if (await put("settings", "main", { data: s })) await audit("SETTINGS_CHANGE", "Matching rules changed from " + before + " to " + after);
      recompute(); render(); toast("Saved — reconciliation re-run.", "ok");
    });
  }
  function sStations(el) {
    const saved = lsGet("doeRecon.passwords", {});
    el.innerHTML = '<div class="card gap16"><div class="hd"><h3>Stations</h3><span class="sub">links the Site Report site number to the LandBank station code</span><span class="grow"></span>' + (S.ro ? "" : '<button class="btn sm" id="st-add">Add station</button>') + '</div><div class="bd flush"><table class="t"><thead><tr><th>LandBank station code</th><th>Site Report site number</th><th>Name</th><th>File password (this device)</th><th></th></tr></thead><tbody>' +
      (S.stations.length ? S.stations.map((s) => "<tr><td><b>" + esc(s.code) + "</b></td><td>" + esc(s.siteNumber || "—") + "</td><td>" + esc(s.name) + "</td><td>" + (saved[s.code] ? '<span class="chip good">' + ic("check") + 'Saved</span> <button class="btn sm ghost" data-pwdel="' + esc(s.code) + '">Forget</button>' : '<span class="small muted">Not saved</span>') + ' <button class="btn sm" data-pwset="' + esc(s.code) + '">Set</button></td><td>' + (S.ro ? "" : '<button class="btn sm" data-sted="' + esc(s.id) + '">Edit</button> <button class="btn sm danger" data-stdel="' + esc(s.id) + '">Delete</button>') + "</td></tr>").join("") : '<tr><td colspan="5"><div class="empty small">Stations are linked automatically when one Site Report and one LandBank station are uploaded, or add them here.</div></td></tr>') +
      '</tbody></table></div></div><div class="card" style="max-width:820px"><div class="hd"><h3>LandBank file passwords</h3></div><div class="bd small"><p style="margin-top:0">Passwords are stored <b>only in this browser on this device</b>, never in shared storage. The station code is read from the file name (e.g. <code>43SH002_20260907.xlsx</code>).</p><div class="form"><label>Password pattern (optional)</label><input type="text" id="pw-tpl" value="' + esc(lsGet("doeRecon.pwTemplate", "")) + '" placeholder="e.g. PREFIX@{station}"></div><p class="muted">If your passwords follow a pattern, use <code>{station}</code> where the station code goes. Leave blank to be asked for each new station.</p><div class="row end"><button class="btn" id="pw-tpl-save">Save pattern on this device</button></div></div></div>';
    const add = $("#st-add", el); if (add) add.addEventListener("click", () => stationForm());
    $$("[data-sted]", el).forEach((b) => b.addEventListener("click", () => stationForm(S.stations.find((s) => s.id === b.dataset.sted))));
    $$("[data-stdel]", el).forEach((b) => b.addEventListener("click", async () => { const s = S.stations.find((x) => x.id === b.dataset.stdel); const ok = await confirmBox("Delete station " + s.code + "?", "<p>Records will no longer be linked to this station.</p>", "Delete", { danger: true, reason: "Reason" }); if (!ok) return; S.stations = S.stations.filter((x) => x !== s); await del("stations", s.id); await audit("STATION_DELETE", "Deleted station " + s.code + " (site " + s.siteNumber + "). Reason: " + ok.reason); recompute(); render(); }));
    $$("[data-pwset]", el).forEach((b) => b.addEventListener("click", async () => { const ans = await passwordPrompt("files of station " + b.dataset.pwset, b.dataset.pwset, ""); if (!ans || !ans.pw) return; saved[b.dataset.pwset] = ans.pw; lsSet("doeRecon.passwords", saved); render(); toast("Password saved on this device."); }));
    $$("[data-pwdel]", el).forEach((b) => b.addEventListener("click", () => { delete saved[b.dataset.pwdel]; lsSet("doeRecon.passwords", saved); render(); }));
    $("#pw-tpl-save", el).addEventListener("click", () => { lsSet("doeRecon.pwTemplate", $("#pw-tpl", el).value.trim()); toast("Pattern saved on this device."); });
  }
  function stationForm(s) {
    if (!canChange()) return;
    const m = modal('<div class="mh"><h3>' + (s ? "Edit" : "Add") + ' station</h3></div><div class="mb"><div class="form"><label>LandBank station code</label><input type="text" id="sf-code" value="' + esc(s ? s.code : "") + '" placeholder="e.g. 43SH002"><label>Site Report site number</label><input type="text" id="sf-num" value="' + esc(s ? s.siteNumber : "") + '" placeholder="e.g. 2012"><label>Name</label><input type="text" id="sf-name" value="' + esc(s ? s.name : "") + '" placeholder="e.g. LAPASAN"></div></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="sf-ok">Save</button></div>');
    $("#sf-ok", m.el).addEventListener("click", async () => {
      const code = $("#sf-code", m.el).value.trim().toUpperCase(), num = $("#sf-num", m.el).value.trim(), name = $("#sf-name", m.el).value.trim();
      if (!code) return toast("Enter the station code.", "err");
      if (S.stations.some((x) => x !== s && (x.code === code || (num && String(x.siteNumber) === num)))) return toast("That code or site number is already linked to another station.", "err");
      const rec = s || { id: safeId("st_" + code) };
      const before = s ? JSON.stringify({ code: s.code, siteNumber: s.siteNumber, name: s.name }) : "(new)";
      Object.assign(rec, { code, siteNumber: num, name });
      if (!s) S.stations.push(rec);
      await put("stations", rec.id, { code, siteNumber: num, name });
      await audit("STATION_SAVE", "Station " + before + " → " + JSON.stringify({ code, siteNumber: num, name }));
      m.close(); recompute(); render();
    });
  }
  function sUser(el) {
    if (S.profile) {
      const p = S.profile;
      el.innerHTML = '<div class="card" style="max-width:640px"><div class="hd"><h3>My account</h3></div><div class="bd"><dl class="kv"><dt>Name</dt><dd>' + esc(p.full_name || "") + "</dd><dt>Email</dt><dd>" + esc(p.email) + "</dd><dt>Role</dt><dd>" + esc(window.Auth.roleLabel(p.role)) + "</dd><dt>Site</dt><dd>" + (p.site ? esc(stationLabel(p.site)) : "All sites") + '</dd></dl><p class="small muted">Every change you make is recorded in the activity log under your account. Your name, role and site are managed by an administrator.</p><div class="row end"><button class="btn" id="u-pw">Change password</button></div></div></div>';
      $("#u-pw", el).addEventListener("click", changePasswordDialog);
      return;
    }
    if (S.store.mode === "shared" && !S.demo) { el.innerHTML = '<div class="card" style="max-width:640px"><div class="bd small">You are signed in as <b>' + esc(S.names[S.me.id] || "your claude.ai account") + "</b>. Every change is recorded in the audit trail under your account with a timestamp.</div></div>"; return; }
    el.innerHTML = '<div class="card" style="max-width:640px"><div class="hd"><h3>Your name for the audit trail</h3></div><div class="bd"><div class="form"><label>Name</label><input type="text" id="u-name" value="' + esc(S.me.name) + '" placeholder="e.g. J. Dela Cruz – Accounting"></div><p class="small muted">Stored in this browser and written on every change you make.</p><div class="row end"><button class="btn primary" id="u-save">Save</button></div></div></div>';
    $("#u-save", el).addEventListener("click", () => { S.me.name = $("#u-name", el).value.trim(); lsSet("doeRecon.userName", S.me.name); render(); toast("Saved."); });
  }
  function sAudit(el) {
    const q = (S.auditQ || "").toLowerCase();
    const AF = S.auditF || (S.auditF = { action: "", site: "", from: "", to: "" });
    const list = S.audit.slice().reverse().filter((a) => (!q || (a.action + " " + a.details + " " + who(a) + " " + (a.userEmail || "")).toLowerCase().includes(q)) && (!AF.action || a.action === AF.action) && (!AF.site || a.site === AF.site) && (!AF.from || (a.ts || "") >= AF.from) && (!AF.to || (a.ts || "").slice(0, 10) <= AF.to));
    el.innerHTML = '<div class="card"><div class="hd"><input type="search" id="au-q" placeholder="Search audit trail…" value="' + esc(S.auditQ || "") + '" style="width:280px"><span class="sub">' + N(S.audit.length) + ' entries · append-only</span><span class="grow"></span><button class="btn sm" id="au-xl">' + ic("dl") + 'Export</button></div><div class="bd flush"><div class="tbl-wrap" style="max-height:70vh"><table class="t"><thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody>' +
      (list.length ? list.slice(0, 500).map((a) => '<tr><td class="small" style="white-space:nowrap">' + fmtTs(a.ts) + '</td><td class="small">' + esc(who(a)) + '</td><td><span class="chip neutral">' + esc(a.action) + '</span></td><td class="small">' + esc(a.details) + "</td></tr>").join("") : '<tr><td colspan="4"><div class="empty small">No entries.</div></td></tr>') + "</tbody></table></div></div></div>";
    let t; $("#au-q", el).addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { S.auditQ = e.target.value; render(); const i = $("#au-q"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    $("#au-xl", el).addEventListener("click", async () => {
      const ws = XLSX.utils.aoa_to_sheet([["Audit trail — DOE Subsidy Reconciliation"], ["Generated: " + genBy()], [], ["Timestamp", "User", "Action", "Details", "Reference"]].concat(S.audit.map((a) => [fmtTs(a.ts), who(a), a.action, a.details, a.ref || ""])));
      ws["!cols"] = [{ wch: 20 }, { wch: 24 }, { wch: 18 }, { wch: 100 }, { wch: 30 }];
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Audit trail");
      await saveFile("Audit_Trail_" + new Date().toISOString().slice(0, 10) + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
    });
  }
  function sData(el) {
    el.innerHTML = '<div class="grid g2"><div class="card"><div class="hd"><h3>Storage</h3></div><div class="bd small">' +
      (S.demo ? "Demo mode — data lives in memory only." : S.store.mode === "shared" ? "Data is kept in this app's shared database: everyone you share the app with sees the same uploads, matches, notes and receivables. Original files' rows are stored exactly as uploaded." : "Data is kept in this browser's local storage (IndexedDB). Open the app from claude.ai to share it with your team.") +
      '<dl class="kv" style="margin-top:10px"><dt>Files</dt><dd>' + S.files.length + "</dd><dt>Transactions</dt><dd>" + N(S.site.length) + " site · " + N(S.lb.length) + " LandBank</dd><dt>Manual matches</dt><dd>" + S.ov.matches.length + "</dd><dt>Notes</dt><dd>" + S.ov.notes.length + "</dd><dt>Audit entries</dt><dd>" + S.audit.length + "</dd></dl></div></div>" +
      '<div class="card"><div class="hd"><h3>Backup</h3></div><div class="bd"><p class="small muted" style="margin-top:0">A JSON backup holds every uploaded row, mapping, setting, manual action, receivable entry and the audit trail.</p><div class="row"><button class="btn" id="bk-x">' + ic("dl") + "Download backup (.json)</button>" + (S.store.mode !== "shared" && !S.demo && (!S.profile || S.isAdmin) ? '<label class="btn">' + (S.store.mode === "cloud" ? "Import backup from a browser" : "Restore from backup") + '<input type="file" id="bk-i" accept=".json" class="hidden"></label>' : "") + "</div>" +
      (S.store.mode === "local" && !S.demo ? '<hr style="border:none;border-top:1px solid #e3e3de;margin:16px 0"><button class="btn danger" id="bk-clear">Delete all data in this browser…</button>' : "") + "</div></div></div>";
    $("#bk-x", el).addEventListener("click", async () => {
      const cols = ["files", "chunks", "mappings", "stations", "settings", "matches", "unmatches", "notes", "resolved", "audit", "receipts", "approvals", "finals", "banklines", "exceptions", "bankdec"];
      const data = {}; for (const c of cols) data[c] = await S.store.all(c);
      await saveFile("DOE_Recon_Backup_" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ app: "doe-subsidy-recon", version: 1, exportedAt: nowIso(), data }), "application/json");
      await audit("BACKUP", "Downloaded full backup.");
    });
    const bi = $("#bk-i", el);
    if (bi) bi.addEventListener("change", async () => {
      const f = bi.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text()); if (j.app !== "doe-subsidy-recon") throw new Error("Not a backup from this app.");
        const ok = await confirmBox("Restore backup?", "<p>Data from " + esc(j.exportedAt) + " will be merged into this browser's storage (records with the same ID are replaced).</p>", "Restore");
        if (!ok) return;
        if (S.store.mode === "cloud") await importToCloud(j);
        else for (const [c, arr] of Object.entries(j.data)) for (const d of arr) { const x = Object.assign({}, d); const id = x.id; delete x.id; delete x._k; await S.store.put(c, id, x); }
        await audit("RESTORE", "Restored backup exported " + j.exportedAt);
        await loadAll(); recompute(); render(); toast("Backup restored.", "ok");
      } catch (e) { toast("Restore failed: " + e.message, "err"); }
    });
    const bc = $("#bk-clear", el);
    if (bc) bc.addEventListener("click", async () => { const ok = await confirmBox("Delete all data?", "<p>All uploads, matches, notes, receivables and the audit trail in this browser will be erased. Download a backup first.</p>", "Delete everything", { danger: true, typed: "DELETE" }); if (!ok) return; await S.store.clearAll(); await loadAll(); recompute(); render(); toast("All local data deleted."); });
  }

  /* ======================= demo & samples ======================= */
  async function enterDemo() {
    if (S.demo) return;
    S.saved = { store: S.store, ro: S.ro, filter: Object.assign({}, S.filter) };
    S.demo = true; S.ro = false; S.store = window.ReconStore.makeMemory();
    S.staged = []; S.filter = { station: "", period: "" }; S.rc.sel.clear();
    await loadAll();
    S.settings.stations = [];
    const D = window.SampleData.build();
    for (const f of D.siteFiles.concat(D.lbFiles)) {
      const bytes = new Uint8Array(window.SampleData.toXlsx(XLSX, f));
      const st = await readUpload({ name: f.name }, f.aoa[0][0] === "MOP Reference Report" ? "site" : "lb", bytes);
      S.staged.push(st);
    }
    S.view = "upload"; render();
    await commitStaged(true);
    await audit("DEMO", "Loaded sample data for the fictional DEMO STATION (demo mode, not saved).");
    toast("Sample data loaded — explore the dashboard, reconciliation and discrepancy views.", "ok");
    go("dashboard");
  }
  async function exitDemo() {
    S.demo = false; S.store = S.saved.store; S.ro = S.saved.ro; S.filter = S.saved.filter; S.staged = []; S.rc = { q: "", status: "", from: "", to: "", sort: "date", dir: 1, page: 0, sel: new Set() };
    await loadAll(); recompute(); go("dashboard");
  }
  async function downloadSamples() {
    const D = window.SampleData.build();
    const cfb = XLSX.CFB.utils.cfb_new();
    for (const f of D.siteFiles.concat(D.lbFiles)) XLSX.CFB.utils.cfb_add(cfb, "/" + f.name, new Uint8Array(window.SampleData.toXlsx(XLSX, f)));
    const zip = XLSX.CFB.write(cfb, { type: "array", fileType: "zip" });
    await saveFile("DOE_Recon_Sample_Files.zip", new Blob([zip], { type: "application/zip" }));
  }

  /* ======================= boot ======================= */
  async function boot() {
    $("#app").innerHTML = '<div class="loading"><div class="spin"></div><div id="ld">Loading…</div></div>';
    let cloud = null;
    if (window.Auth) { try { cloud = await window.Auth.start($("#app")); } catch (e) { console.error(e); } }
    if (cloud) {
      const p = cloud.profile;
      S.profile = p; S.isAdmin = window.Auth.isAdmin(p); S.isCross = window.Auth.isCrossSite(p);
      try { S.sitesList = ((await window.Auth.rest("sites?select=code,name,site_number,active&order=name")).data || []).filter((x) => x.active); } catch (e) { S.sitesList = []; }
      $("#app").innerHTML = '<div class="loading"><div class="spin"></div><div id="ld">Loading your data…</div></div>';
      S.conn = { store: window.ReconStore.makeCloud(window.Auth, siteFor), user: null, userId: p.id, canWrite: true, canAdmin: S.isAdmin, cloud: true };
      S.store = S.conn.store; S.ro = false; S.canAdmin = S.isAdmin; S.me = { id: p.id, name: p.full_name || p.email };
      if (!S.isAdmin) S.filter.station = p.site;
      watchAccount();
    } else {
      S.conn = await window.ReconStore.connect((m) => { const l = $("#ld"); if (l) l.textContent = m; });
      S.store = S.conn.store; S.ro = !S.conn.canWrite; S.canAdmin = S.conn.canAdmin; S.me = { id: S.conn.userId, name: lsGet("doeRecon.userName", "") };
    }
    try { await loadAll(); } catch (e) { console.error(e); toast("Could not load saved data: " + e.message, "err"); }
    recompute();
    try { await monLoadSeen(); } catch (e) { S.notifSeen = {}; }
    if (cloud && S.isCross) { try { await retagFiles(); } catch (e) { console.warn(e); } }
    const h = (location.hash || "").slice(1);
    if (VIEWS.some((v) => v[0] === h)) S.view = h;
    render();
    if (S.conn.memoryOnly) toast("Browser storage is unavailable — data will be lost when you close this page.", "err");
    window.addEventListener("hashchange", () => { const v = location.hash.slice(1); if (VIEWS.some((x) => x[0] === v) && v !== S.view) { S.view = v; render(); } });
  }
  /* ======================= REPORT MONITORING ======================= */
  const MON_DEFAULT = { calStart: "2026-05-01", remStart: "2026-12-01", dueSite: "12:00", dueLb: "12:00", second: 1, every: 1, threshold: 3, responsible: {}, exceptions: [], verified: [] };
  const MON_T = { site: "Site Report", lb: "LandBank Report" };
  const MON_ST = { ok: ["Uploaded", "good"], miss: ["Not yet uploaded", "critical"], pv: ["Pending verification", "warn"], exc: ["Exception / holiday", "neutral"], notdue: ["Not due yet", "neutral"] };
  const MON_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monCfg = () => { const c = Object.assign({}, MON_DEFAULT, S.monitor || {}); c.exceptions = (c.exceptions || []).filter((x) => !x.hr).concat(((S.monitorHr && S.monitorHr.exceptions) || []).map((x) => Object.assign({}, x, { hr: true }))); return c; };
  // System and HR Administrators may mark reporting dates as exceptions / holidays (HR's marks are kept in their own list)
  const monCanExc = () => !S.profile || S.isAdmin || S.profile.role === "hr_admin";
  const phToday = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const monAdd = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  const monDue = (d, type, cfg) => Date.parse(monAdd(d, 1) + "T" + ((type === "site" ? cfg.dueSite : cfg.dueLb) || "12:00") + ":00+08:00");
  const monDate = (d) => MON_MON[+d.slice(5, 7) - 1] + " " + (+d.slice(8, 10)) + ", " + d.slice(0, 4);
  function monTs(iso) { if (!iso) return ""; const d = new Date(Date.parse(iso) + 8 * 3600000); let h = d.getUTCHours(); const ap = h < 12 ? "AM" : "PM"; h = h % 12 || 12; return MON_MON[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + h + ":" + String(d.getUTCMinutes()).padStart(2, "0") + " " + ap; }
  function monSpan(ms) { const h = Math.floor(ms / 3600000); if (h < 1) return Math.max(1, Math.round(ms / 60000)) + " min"; if (h < 24) return h + " h"; const d = Math.floor(h / 24); return d + " day" + (d === 1 ? "" : "s"); }
  function monSites() {
    if (isFocal()) return [S.profile.site];
    const a = (S.sitesList || []).map((s) => s.code);
    return a.length ? a : Array.from(new Set(S.stations.map((s) => s.code))).sort();
  }
  const monName = (code) => { const s = (S.sitesList || []).find((x) => x.code === code); return s ? s.name : stationLabel(code); };
  /** Every date written in a file name: 20260801, 08012026, "Aug 01, 2026" (a range like "20260507 to 20260517" gives two). */
  function monFileDates(name) {
    const out = new Set(), pad = (n) => String(n).padStart(2, "0"); let m;
    const re1 = /(?:^|[^0-9])(20\d{2})(\d{2})(\d{2})(?![0-9])/g; while ((m = re1.exec(name))) if (+m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) out.add(m[1] + "-" + m[2] + "-" + m[3]);
    const re2 = /(?:^|[^0-9])(\d{2})(\d{2})(20\d{2})(?![0-9])/g; while ((m = re2.exec(name))) if (+m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) out.add(m[3] + "-" + m[1] + "-" + m[2]);
    const re3 = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d{2})/gi; while ((m = re3.exec(name))) out.add(m[3] + "-" + pad(MON_MON.findIndex((x) => x.toLowerCase() === m[1].slice(0, 3).toLowerCase()) + 1) + "-" + pad(m[2]));
    return Array.from(out).sort();
  }
  /** Which site/date/report-type each uploaded file covers. The reporting date comes from the file's own data (or its file name), never the upload date. */
  function monIndex() {
    if (S._mon && S._mon.r === S.result && S._mon.nf === S.files.length && S._mon.cfg === S.monitor) return S._mon;
    const cfg = monCfg(), days = new Map(), idx = new Map(), unassigned = [];
    for (const [side, recs] of [["site", S.site], ["lb", S.lb]]) for (const r of recs) { if (!r.fileId || !r.station || !r.date) continue; let s = days.get(r.fileId); if (!s) days.set(r.fileId, (s = new Set())); s.add(r.station + "|" + r.date); }
    const verified = new Set(cfg.verified || []);
    for (const f of S.files) {
      if (f.excluded) continue;
      const recDays = days.get(f.id), fds = monFileDates(f.name || ""), fd = fds.length === 1 ? fds[0] : "", keys = [];
      let pending = "";
      if (recDays && recDays.size) {
        const recDates = new Set(Array.from(recDays).map((k) => k.split("|")[1]));
        if (fds.length > 1) { for (const k of recDays) { const d = k.split("|")[1]; if (d >= fds[0] && d <= fds[fds.length - 1]) keys.push(k); } if (!keys.length) { for (const k of recDays) keys.push(k); pending = "The dates in the file name are not in the file's data"; } }
        else if (fd && recDates.has(fd)) { const near = [monAdd(fd, -1), monAdd(fd, 1)]; for (const k of recDays) { const d = k.split("|")[1]; if (d === fd || !near.includes(d)) keys.push(k); } }
        else { for (const k of recDays) keys.push(k); if (fd) pending = "The date in the file name (" + monDate(fd) + ") is not in the file's data"; }
      } else {
        const st = (S.fileSite && S.fileSite[f.id] && S.fileSite[f.id] !== "unassigned" ? S.fileSite[f.id] : "") || (((f.name || "").match(/\d{2}SH\d{3}/i) || [""])[0]).toUpperCase();
        if (!st || !fd) { unassigned.push(f); continue; }
        keys.push(st + "|" + fd); pending = (f._missing && f._missing.length) ? "Column mapping not confirmed, so its data could not be read" : "No transactions could be read from the file";
      }
      if (pending && verified.has(f.id)) pending = "";
      for (const k of keys) {
        const key = k + "|" + f.side; let e = idx.get(key); if (!e) idx.set(key, (e = { files: [] }));
        e.files.push({ id: f.id, name: f.name, at: f.uploadedAt || "", by: who(f), pending });
      }
    }
    S._mon = { r: S.result, nf: S.files.length, cfg: S.monitor, idx, unassigned };
    return S._mon;
  }
  function monResp(site, type, cfg) {
    const r = ((cfg.responsible || {})[site] || {})[type];
    if (r && r.id) return r;
    const u = (S.monUsers || []).find((x) => x.role === "site_focal" && x.site === site && x.active);
    if (u) return { id: u.id, name: u.full_name || u.email };
    if (S.profile && S.profile.role === "site_focal" && S.profile.site === site) return { id: S.profile.id, name: S.profile.full_name || S.profile.email };
    return { id: "", name: "Site Focal" };
  }
  /** One row per site × reporting date × report type, with its status. */
  function monRows(o) {
    o = o || {}; const cfg = monCfg(), { idx } = monIndex(), now = Date.now(), today = phToday();
    const exc = new Map(); for (const x of cfg.exceptions || []) exc.set((x.site || "*") + "|" + x.date, x);
    const from = o.from && o.from > cfg.calStart ? o.from : cfg.calStart, to = o.to && o.to < today ? o.to : today, rows = [];
    for (const site of o.sites || monSites()) for (let d = from; d <= to; d = monAdd(d, 1)) for (const type of o.types || ["site", "lb"]) {
      const e = idx.get(site + "|" + d + "|" + type), due = monDue(d, type, cfg), x = exc.get(site + "|" + d) || exc.get("*|" + d);
      const good = e ? e.files.filter((f) => !f.pending) : [], first = good.slice().sort((a, b) => a.at.localeCompare(b.at))[0];
      let st = first ? "ok" : e ? "pv" : x ? "exc" : now > due ? "miss" : "notdue";
      if (x && !first) st = "exc";
      const late = first && d >= cfg.remStart && first.at ? Date.parse(first.at) - due : null;
      rows.push({ site, date: d, type, st, due, files: e ? e.files : [], first, late, exc: x, resp: monResp(site, type, cfg), overdue: st === "miss" ? now - due : 0, rem: d >= cfg.remStart });
    }
    return rows;
  }
  function monSummary(rows) {
    const exp = rows.filter((r) => r.st === "ok" || r.st === "miss" || r.st === "pv"), ok = exp.filter((r) => r.st === "ok").length;
    return { exp: exp.length, ok, miss: exp.filter((r) => r.st === "miss").length, pv: exp.filter((r) => r.st === "pv").length, pct: exp.length ? (ok / exp.length) * 100 : 100 };
  }
  const monPct = (s) => (s.exp ? (Math.round(s.pct * 10) / 10).toFixed(1).replace(/\.0$/, "") + "%" : "—");
  /** In-app notifications for the signed-in user, worked out from the current upload status. */
  function monNotifs() {
    const cfg = monCfg(), today = phToday(), from = cfg.remStart > monAdd(today, -60) ? cfg.remStart : monAdd(today, -60);
    if (today < cfg.remStart) return [];
    const rows = monRows({ from }), meId = S.me && S.me.id, out = [], admin = !S.profile || S.isAdmin, cross = !S.profile || S.isCross, now = Date.now();
    const mine = rows.filter((r) => r.st === "miss" && (!S.profile ? false : r.resp.id ? r.resp.id === meId : isFocal() && r.site === S.profile.site));
    const g = new Map(); for (const r of mine) { const k = r.site + "|" + r.date; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
    for (const [k, rs] of g) {
      const r = rs[0], days = Math.floor((now - Math.min.apply(null, rs.map((x) => x.due))) / 86400000);
      const round = days < (cfg.second || 1) ? 1 : 2 + Math.floor((days - (cfg.second || 1)) / Math.max(1, cfg.every || 1));
      out.push({ id: "m|" + k + "|" + round, kind: "miss", site: r.site, date: r.date, title: (rs.length > 1 ? "Site Report and LandBank Report" : MON_T[r.type]) + " missing", text: monName(r.site) + " · reporting date " + monDate(r.date), sub: "Overdue since " + monTs(new Date(Math.min.apply(null, rs.map((x) => x.due))).toISOString()) + " · reminder " + round, ts: now });
    }
    for (const r of rows) {
      if (r.st !== "ok" || !r.first || !r.first.at || now - Date.parse(r.first.at) > 7 * 86400000) continue;
      const lateTxt = r.late > 0 ? "late by " + monSpan(r.late) : "on time";
      if (isFocal() || (S.profile && r.resp.id === meId)) out.push({ id: "r|" + r.site + "|" + r.date + "|" + r.type, kind: "ok", site: r.site, date: r.date, title: MON_T[r.type] + " received ✓", text: monName(r.site) + " · reporting date " + monDate(r.date), sub: "Recognized " + monTs(r.first.at) + " · " + lateTxt + " · reminders stopped", ts: Date.parse(r.first.at) });
      else if (cross && r.late > 0) out.push({ id: "u|" + r.site + "|" + r.date + "|" + r.type, kind: "ok", site: r.site, date: r.date, title: "Previously missing, now uploaded", text: monName(r.site) + " · " + MON_T[r.type] + " · " + monDate(r.date), sub: "Uploaded " + monTs(r.first.at) + " by " + r.first.by + " · " + lateTxt, ts: Date.parse(r.first.at) });
    }
    if (cross) {
      const per = {}; for (const r of rows) if (r.st === "miss") (per[r.site] = per[r.site] || []).push(r);
      for (const s in per) if (per[s].length >= (cfg.threshold || 3)) out.push({ id: "t|" + s + "|" + today + "|" + per[s].length, kind: "alert", site: s, title: monName(s) + ": " + per[s].length + " reports outstanding", text: "Responsible: " + Array.from(new Set(per[s].map((r) => r.resp.name))).join(", "), sub: "Oldest: " + monDate(per[s][0].date), ts: now });
      if (admin) for (const r of rows) if (r.st === "pv") out.push({ id: "p|" + r.site + "|" + r.date + "|" + r.type, kind: "pv", site: r.site, date: r.date, title: "Upload needs verification", text: monName(r.site) + " · " + MON_T[r.type] + " · " + monDate(r.date), sub: r.files.map((f) => f.pending).filter(Boolean)[0] || "", ts: now });
    }
    const seen = (S.notifSeen || {});
    for (const n of out) n.unread = !seen[n.id];
    return out.sort((a, b) => (b.unread - a.unread) || b.ts - a.ts);
  }
  async function monLoadSeen() {
    S.notifSeen = {};
    if (S.profile) { try { const r = await window.Auth.rest("user_state?select=data&user_id=eq." + S.profile.id); S.notifSeen = (((r.data || [])[0] || {}).data || {}).seen || {}; } catch (e) { S.notifSeen = lsGet("doeRecon.seen." + S.profile.id, {}); } }
    else S.notifSeen = lsGet("doeRecon.seen", {});
  }
  async function monMarkSeen(ids) {
    const now = new Date().toISOString(); for (const id of ids) S.notifSeen[id] = now;
    const ks = Object.keys(S.notifSeen).sort((a, b) => S.notifSeen[b].localeCompare(S.notifSeen[a])); for (const k of ks.slice(800)) delete S.notifSeen[k];
    if (S.profile) { try { await window.Auth.rest("user_state?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { user_id: S.profile.id, data: { seen: S.notifSeen }, updated_at: now } }); } catch (e) { lsSet("doeRecon.seen." + S.profile.id, S.notifSeen); } }
    else lsSet("doeRecon.seen", S.notifSeen);
  }
  function openNotifs() {
    const ns = monNotifs(), cls = { miss: "critical", ok: "good", alert: "warn", pv: "warn" };
    const m = modal('<div class="mh"><h3>Notifications</h3><span class="spacer"></span>' + (ns.some((n) => n.unread) ? '<button class="btn sm" id="nt-all">Mark all read</button>' : "") + '</div><div class="mb" style="max-height:65vh;overflow:auto">' +
      (ns.length ? ns.map((n) => '<div class="ntf' + (n.unread ? " unread" : "") + '" data-nid="' + esc(n.id) + '" style="border:1px solid var(--line);border-left:4px solid var(--' + cls[n.kind] + ');border-radius:8px;padding:10px 12px;margin-bottom:8px;cursor:pointer;background:' + (n.unread ? "var(--surface)" : "var(--surface-2)") + '"><div class="row" style="gap:8px"><b>' + esc(n.title) + "</b>" + (n.unread ? '<span class="chip info">New</span>' : "") + '</div><div class="small">' + esc(n.text) + '</div><div class="small muted">' + esc(n.sub) + "</div></div>").join("") :
        '<div class="empty small">No notifications.' + (phToday() < monCfg().remStart ? " Reminders start " + monDate(monCfg().remStart) + "." : "") + "</div>") +
      '</div><div class="mf"><button class="btn" data-close>Close</button></div>');
    const all = $("#nt-all", m.el); if (all) all.addEventListener("click", async () => { await monMarkSeen(ns.map((n) => n.id)); m.close(); render(); });
    $$("[data-nid]", m.el).forEach((d) => d.addEventListener("click", async () => {
      const n = ns.find((x) => x.id === d.dataset.nid); await monMarkSeen([n.id]); m.close();
      S.mon = Object.assign(monState(), { tab: n.kind === "pv" ? "missing" : "overview", site: n.site || "", from: n.date || "", to: n.date || "" }); if (n.kind === "alert") { S.mon.from = monCfg().remStart; S.mon.to = ""; S.mon.tab = "missing"; }
      go("monitor");
    }));
  }
  const monState = () => (S.mon = S.mon || { tab: "overview", site: "", from: "", to: "", type: "", status: "", page: 0, month: phToday().slice(0, 7), sel: "" });
  function monChip(st, extra) { return '<span class="chip ' + MON_ST[st][1] + '">' + esc(MON_ST[st][0]) + (extra ? " · " + esc(extra) : "") + "</span>"; }
  function monTimely(r) { if (r.st !== "ok") return ""; if (!r.rem) return '<span class="small muted">Before go-live</span>'; return r.late > 0 ? '<span class="chip warn">Late · ' + monSpan(r.late) + "</span>" : '<span class="chip good">On time</span>'; }
  function vMonitor(el) {
    const M = monState(), cfg = monCfg(), today = phToday(), cross = !S.profile || S.isCross, admin = !S.profile || S.isAdmin;
    if (S.profile && S.isAdmin && !S.monUsers && !S._monUsersLoading) { S._monUsersLoading = true; window.Auth.admin("list").then((d) => { S.monUsers = (d && d.users) || d || []; S._mon = null; render(); }).catch(() => { S.monUsers = []; }); }
    const sites = monSites().filter((s) => !M.site || s === M.site);
    const all = monRows({ sites, from: M.from, to: M.to, types: M.type ? [M.type] : null });
    const sum = monSummary(all);
    const per = sites.map((s) => { const rs = all.filter((r) => r.site === s); return { s, site: monSummary(rs.filter((r) => r.type === "site")), lb: monSummary(rs.filter((r) => r.type === "lb")), both: monSummary(rs), resp: monResp(s, "site", cfg).name }; });
    const live = monRows({ sites, from: cfg.remStart }).filter((r) => r.st === "miss");
    const { unassigned } = monIndex();
    const tabs = [["overview", "Overview"], ["site", "Site Reports"], ["lb", "LandBank Reports"], ["calendar", "Calendar"], ["missing", "Missing only (" + N(sum.miss) + ")"]];
    const filt = '<div class="card gap16"><div class="bd row" style="gap:10px;flex-wrap:wrap;align-items:center">' +
      (cross ? '<label class="small muted">Site <select id="mn-site"><option value="">All sites</option>' + monSites().map((s) => '<option value="' + esc(s) + '"' + (M.site === s ? " selected" : "") + ">" + esc(monName(s)) + "</option>").join("") + "</select></label>" : '<span class="small"><b>' + esc(monName(S.profile.site)) + '</b> <span class="muted">(your branch)</span></span>') +
      '<label class="small muted">Reporting date <input type="date" id="mn-from" min="' + cfg.calStart + '" value="' + esc(M.from) + '"> – <input type="date" id="mn-to" value="' + esc(M.to) + '"></label>' +
      '<label class="small muted">Report type <select id="mn-type"><option value="">Both</option><option value="site"' + (M.type === "site" ? " selected" : "") + '>Site Report</option><option value="lb"' + (M.type === "lb" ? " selected" : "") + ">LandBank Report</option></select></label>" +
      '<label class="small muted">Status <select id="mn-status"><option value="">All</option>' + ["ok", "miss", "pv", "exc"].map((k) => '<option value="' + k + '"' + (M.status === k ? " selected" : "") + ">" + MON_ST[k][0] + "</option>").join("") + "</select></label>" +
      (M.from || M.to || M.site || M.type || M.status ? '<button class="btn sm ghost" id="mn-clr">Clear</button>' : "") + '<span class="grow"></span>' +
      (admin ? '<button class="btn sm" id="mn-set">' + ic("settings") + "Monitoring settings</button>" : "") + '<button class="btn sm" id="mn-xl">' + ic("dl") + "Export</button></div></div>";
    const banner = today < cfg.remStart ? '<div class="banner info">Reminders start ' + monDate(cfg.remStart) + ". Dates from " + monDate(cfg.calStart) + " are tracked on this page.</div>" :
      '<div class="banner ' + (live.length ? "err" : "info") + '"><b>Since go-live (' + monDate(cfg.remStart) + "):</b> " + (live.length ? N(live.length) + " report(s) overdue" + (cross ? " across " + new Set(live.map((r) => r.site)).size + " site(s)" : "") + ". Reminders are being sent to the responsible Site Focal." : "every report that is due has been uploaded.") + " Missing dates before " + monDate(cfg.remStart) + " are shown but send no reminders.</div>";
    let body = "";
    const rowsFor = (list) => list.filter((r) => !M.status || r.st === M.status);
    if (M.tab === "overview") {
      const miss = all.filter((r) => r.st === "miss").sort((a, b) => b.date.localeCompare(a.date) || a.site.localeCompare(b.site));
      body = '<div class="grid g4 gap16">' +
        '<div class="card kpi"><div class="lb">Site Reports uploaded</div><div class="v">' + N(per.reduce((a, p) => a + p.site.ok, 0)) + ' <span class="muted" style="font-size:15px">/ ' + N(per.reduce((a, p) => a + p.site.exp, 0)) + '</span></div><div class="s">' + (M.type === "lb" ? "filtered out" : "expected so far") + "</div></div>" +
        '<div class="card kpi"><div class="lb">LandBank Reports uploaded</div><div class="v">' + N(per.reduce((a, p) => a + p.lb.ok, 0)) + ' <span class="muted" style="font-size:15px">/ ' + N(per.reduce((a, p) => a + p.lb.exp, 0)) + '</span></div><div class="s">' + (M.type === "site" ? "filtered out" : "expected so far") + "</div></div>" +
        '<div class="card kpi"><div class="lb">Missing reports</div><div class="v" style="color:var(--critical-ink)">' + N(sum.miss) + '</div><div class="s">' + (sum.pv ? N(sum.pv) + " pending verification" : "on " + N(new Set(all.filter((r) => r.st === "miss").map((r) => r.date)).size) + " date(s)") + "</div></div>" +
        '<div class="card kpi"><div class="lb">Overall completeness</div><div class="v">' + monPct(sum) + '</div><div class="s">' + N(sum.ok) + " of " + N(sum.exp) + " expected reports</div></div></div>" +
        '<div class="grid g2 gap16"><div class="card"><div class="hd"><h3>Completeness by branch</h3><span class="sub">most pending first</span></div><div class="bd flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Site</th><th class="n">Site Reports</th><th class="n">LandBank Reports</th><th class="n">Missing</th><th>Responsible</th></tr></thead><tbody>' +
        per.slice().sort((a, b) => b.both.miss - a.both.miss).map((p) => "<tr><td>" + esc(monName(p.s)) + '</td><td class="n">' + monPct(p.site) + '</td><td class="n">' + monPct(p.lb) + '</td><td class="n">' + (p.both.miss ? "<b>" + N(p.both.miss) + "</b>" : "0") + "</td><td>" + esc(p.resp) + "</td></tr>").join("") + "</tbody></table></div></div></div>" +
        '<div class="card"><div class="hd"><h3>Missing reports</h3><span class="sub">latest first</span></div><div class="bd flush"><div class="tbl-wrap" style="max-height:360px"><table class="t"><thead><tr><th>Branch</th><th>Reporting date</th><th>Missing</th><th>Responsible</th><th class="n">Overdue</th>' + (monCanExc() ? "<th></th>" : "") + "</tr></thead><tbody>" +
        (miss.length ? miss.slice(0, 200).map((r) => "<tr><td>" + esc(monName(r.site)) + "</td><td>" + monDate(r.date) + '</td><td><span class="chip critical">' + MON_T[r.type] + "</span></td><td>" + esc(r.resp.name) + '</td><td class="n">' + monSpan(r.overdue) + (r.rem ? "" : ' <span class="muted small">· no reminder</span>') + "</td>" + (monCanExc() ? '<td><button class="btn sm ghost" data-mexc="' + esc(r.site + "|" + r.date) + '">Exception</button></td>' : "") + "</tr>").join("") : '<tr><td colspan="6"><div class="empty small">Nothing missing in this view.</div></td></tr>') +
        "</tbody></table></div></div></div></div>" +
        (admin && unassigned.length ? '<div class="banner info">' + N(unassigned.length) + " uploaded file(s) could not be linked to a site and reporting date (no station or date found): " + esc(unassigned.slice(0, 5).map((f) => f.name).join(", ")) + (unassigned.length > 5 ? "…" : "") + "</div>" : "") +
        monTable(rowsFor(all), M, admin, true);
    } else if (M.tab === "site" || M.tab === "lb") body = monTable(rowsFor(all.filter((r) => r.type === M.tab)), M, admin, false);
    else if (M.tab === "missing") body = monTable(all.filter((r) => r.st === "miss" || r.st === "pv"), M, admin, false);
    else body = monCalendar(M, cfg, admin);
    el.innerHTML = banner + filt + '<div class="tabs" style="margin-bottom:14px">' + tabs.map(([k, t]) => '<button data-mtab="' + k + '" class="' + (M.tab === k ? "on" : "") + '">' + esc(t) + "</button>").join("") + "</div>" + body;
    $$("[data-mtab]", el).forEach((b) => b.addEventListener("click", () => { M.tab = b.dataset.mtab; M.page = 0; render(); }));
    [["#mn-site", "site"], ["#mn-from", "from"], ["#mn-to", "to"], ["#mn-type", "type"], ["#mn-status", "status"]].forEach(([id, k]) => { const i = $(id, el); if (i) i.addEventListener("change", (e) => { M[k] = e.target.value; M.page = 0; render(); }); });
    const c = $("#mn-clr", el); if (c) c.addEventListener("click", () => { Object.assign(M, { site: "", from: "", to: "", type: "", status: "", page: 0 }); render(); });
    const st = $("#mn-set", el); if (st) st.addEventListener("click", monSettings);
    $$("[data-mexc]", el).forEach((b) => b.addEventListener("click", () => { const [s, d] = b.dataset.mexc.split("|"); monAddException(s, d); }));
    $$("[data-mver]", el).forEach((b) => b.addEventListener("click", () => monVerify(b.dataset.mver)));
    $$("[data-mpg]", el).forEach((b) => b.addEventListener("click", () => { M.page += +b.dataset.mpg; render(); }));
    $$("[data-mmon]", el).forEach((b) => b.addEventListener("click", () => { const d = new Date(Date.parse(M.month + "-01T00:00:00Z")); d.setUTCMonth(d.getUTCMonth() + +b.dataset.mmon); M.month = d.toISOString().slice(0, 7); M.sel = ""; render(); }));
    $$("[data-mday]", el).forEach((b) => b.addEventListener("click", () => { M.sel = b.dataset.mday; render(); }));
    $("#mn-xl", el).addEventListener("click", async () => {
      const rows = M.tab === "missing" ? all.filter((r) => r.st === "miss" || r.st === "pv") : M.tab === "site" || M.tab === "lb" ? rowsFor(all.filter((r) => r.type === M.tab)) : rowsFor(all);
      const ws = XLSX.utils.aoa_to_sheet([["Site", "Station code", "Reporting date", "Report type", "Status", "Uploaded by", "Uploaded at", "Timeliness", "Responsible", "Overdue (days)", "Files"]].concat(rows.map((r) => [monName(r.site), r.site, r.date, MON_T[r.type], MON_ST[r.st][0], r.first ? r.first.by : "", r.first ? monTs(r.first.at) : "", r.st === "ok" ? (!r.rem ? "Before go-live" : r.late > 0 ? "Late (" + monSpan(r.late) + ")" : "On time") : "", r.resp.name, r.st === "miss" ? Math.floor(r.overdue / 86400000) : "", r.files.map((f) => f.name).join("; ")])));
      ws["!cols"] = [{ wch: 14 }, { wch: 9 }, { wch: 11 }, { wch: 16 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 9 }, { wch: 40 }];
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Report monitoring");
      await saveFile("Report_Monitoring_" + today + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
    });
  }
  function monTable(rows, M, admin, compact) {
    const list = rows.slice().sort((a, b) => b.date.localeCompare(a.date) || a.site.localeCompare(b.site) || a.type.localeCompare(b.type));
    const PG = 100, pages = Math.max(1, Math.ceil(list.length / PG)); M.page = Math.min(Math.max(0, M.page || 0), pages - 1);
    return '<div class="card"><div class="hd"><h3>' + (compact ? "All reporting dates" : "Reporting dates") + '</h3><span class="sub">' + N(list.length) + ' row(s) · one per site, date and report type</span></div><div class="bd flush"><div class="tbl-wrap" style="max-height:62vh"><table class="t"><thead><tr><th>Site</th><th>Reporting date</th><th>Report type</th><th>Status</th><th>Uploaded by</th><th>Uploaded at</th><th>Timeliness</th><th>Responsible</th>' + (admin || monCanExc() ? "<th></th>" : "") + "</tr></thead><tbody>" +
      (list.length ? list.slice(M.page * PG, M.page * PG + PG).map((r) => "<tr><td>" + esc(monName(r.site)) + '</td><td style="white-space:nowrap">' + monDate(r.date) + "</td><td>" + MON_T[r.type] + "</td><td>" + monChip(r.st, r.st === "miss" ? monSpan(r.overdue) : "") + (r.st === "pv" ? '<div class="small muted">' + esc(r.files.map((f) => f.pending).filter(Boolean)[0] || "") + "</div>" : "") + (r.st === "exc" && r.exc.note ? '<div class="small muted">' + esc(r.exc.note) + "</div>" : "") + "</td><td>" + esc(r.first ? r.first.by : "") + '</td><td class="small" style="white-space:nowrap">' + esc(r.first ? monTs(r.first.at) : "") + "</td><td>" + monTimely(r) + "</td><td>" + esc(r.resp.name) + "</td>" +
        (admin || monCanExc() ? "<td>" + (r.st === "pv" && admin ? '<button class="btn sm" data-mver="' + esc(r.files.filter((f) => f.pending).map((f) => f.id).join(",")) + '">Verify</button>' : r.st === "miss" ? '<button class="btn sm ghost" data-mexc="' + esc(r.site + "|" + r.date) + '">Exception</button>' : "") + "</td>" : "") + "</tr>").join("") : '<tr><td colspan="9"><div class="empty small">No reporting dates in this view.</div></td></tr>') +
      "</tbody></table></div>" + (pages > 1 ? '<div class="row" style="padding:8px 12px;gap:8px"><button class="btn sm" data-mpg="-1"' + (M.page ? "" : " disabled") + '>Previous</button><span class="small muted">Page ' + (M.page + 1) + " of " + pages + '</span><button class="btn sm" data-mpg="1"' + (M.page < pages - 1 ? "" : " disabled") + ">Next</button></div>" : "") + "</div></div>";
  }
  function monCalendar(M, cfg, admin) {
    const first = M.month + "-01", start = new Date(Date.parse(first + "T00:00:00Z")), dim = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate(), lead = (start.getUTCDay() + 6) % 7;
    const sites = monSites().filter((s) => !M.site || s === M.site), rows = monRows({ sites, from: first, to: M.month + "-" + String(dim).padStart(2, "0") });
    const by = new Map(rows.map((r) => [r.site + "|" + r.date + "|" + r.type, r]));
    const col = { ok: "#2e9e3e", miss: "#d03b3b", pv: "#fab219", exc: "#bdbdb6", notdue: "#d9d9d3" };
    const pill = (r) => '<span style="flex:1;text-align:center;border-radius:3px;font-size:9.5px;font-weight:700;color:#fff;padding:1px 0;background:' + (r ? col[r.st] : "#ececE6") + '">' + (r && r.type === "lb" ? "L" : "S") + "</span>";
    const cal = (s) => { let h = ""; for (let i = 0; i < lead; i++) h += "<div></div>"; for (let d = 1; d <= dim; d++) { const ds = M.month + "-" + String(d).padStart(2, "0"), rs = by.get(s + "|" + ds + "|site"), rl = by.get(s + "|" + ds + "|lb"), bad = (rs && rs.st === "miss") || (rl && rl.st === "miss"), sel = M.sel === s + "|" + ds;
      h += '<button data-mday="' + s + "|" + ds + '" aria-label="' + esc(monName(s) + " " + monDate(ds)) + '" style="border:' + (sel ? "2px solid #12355b" : "1px solid " + (bad ? "#efc0c0" : "#ececE6")) + ";background:" + (bad ? "#fdf3f3" : "#fff") + ';border-radius:6px;padding:3px 4px;min-height:38px;cursor:pointer;text-align:left;font:inherit"><div style="font-size:11px;font-weight:600;color:#52514e">' + d + '</div><div style="display:flex;gap:3px;margin-top:3px">' + (rs || rl ? pill(rs || { st: "notdue", type: "site" }) + pill(rl || { st: "notdue", type: "lb" }) : "") + "</div></button>"; }
      const sm = monSummary(rows.filter((r) => r.site === s));
      return '<div class="card" style="padding:12px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + esc(monName(s)) + '</b><span class="small muted">' + (sm.miss ? N(sm.miss) + " missing" : sm.exp ? "All due reports in" : "") + '</span></div><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-size:11px;color:#7d7c76;text-align:center;margin-bottom:4px"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">' + h + "</div></div>"; };
    let detail = '<div class="empty small">Click a day to see its details.</div>';
    if (M.sel) { const [s, d] = M.sel.split("|"); detail = "<h3 style=\"margin:0 0 10px\">" + esc(monName(s)) + " · " + monDate(d) + "</h3>" + ["site", "lb"].map((t) => { const r = by.get(s + "|" + d + "|" + t); if (!r) return ""; return '<div style="border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:8px"><div class="row" style="justify-content:space-between"><b>' + MON_T[t] + "</b>" + monChip(r.st) + '</div><div class="small muted" style="margin-top:4px">' + (r.first ? "Uploaded " + esc(monTs(r.first.at)) + " by " + esc(r.first.by) + " · " + (r.rem ? (r.late > 0 ? "late by " + monSpan(r.late) : "on time") : "before go-live") : r.st === "miss" ? "Overdue " + monSpan(r.overdue) + " · responsible: " + esc(r.resp.name) + (r.rem ? "" : " · no reminders (before go-live)") : r.st === "notdue" ? "Due " + esc(monTs(new Date(r.due).toISOString())) : r.st === "exc" ? esc(r.exc.note || "Marked as exception") : "") + "</div>" + (r.files.length ? '<div class="small">' + r.files.map((f) => esc(f.name)).join("<br>") + "</div>" : "") + "</div>"; }).join("") + (monCanExc() && (by.get(s + "|" + d + "|site") || {}).st !== "exc" ? '<button class="btn sm ghost" data-mexc="' + esc(M.sel) + '">Mark as exception or holiday</button>' : ""); }
    return '<div class="row" style="gap:10px;margin-bottom:12px;flex-wrap:wrap"><button class="btn sm" data-mmon="-1">‹ Previous</button><b style="min-width:130px;text-align:center">' + MON_MON[start.getUTCMonth()] + " " + start.getUTCFullYear() + '</b><button class="btn sm" data-mmon="1">Next ›</button><span class="small muted">S = Site Report, L = LandBank Report · <span style="color:#2e9e3e">■</span> uploaded <span style="color:#d03b3b">■</span> not yet uploaded <span style="color:#fab219">■</span> pending verification <span style="color:#bdbdb6">■</span> exception / not due</span></div>' +
      '<div class="row" style="gap:16px;align-items:flex-start;flex-wrap:wrap"><div style="flex:999 1 620px;min-width:0;display:grid;grid-template-columns:repeat(' + (sites.length > 1 ? 2 : 1) + ',minmax(0,1fr));gap:16px">' + sites.map(cal).join("") + '</div><div class="card" style="flex:1 1 280px;padding:14px">' + detail + "</div></div>";
  }
  async function monSaveCfg(cfg, what) {
    const hrList = (cfg.exceptions || []).filter((x) => x.hr).map((x) => { const y = Object.assign({}, x); delete y.hr; return y; });
    const hrOld = (S.monitorHr && S.monitorHr.exceptions) || [];
    const own = Object.assign({}, cfg, { exceptions: (cfg.exceptions || []).filter((x) => !x.hr) });
    if (JSON.stringify(hrList) !== JSON.stringify(hrOld)) { if (!(await put("settings", "monitor_hr", { data: { exceptions: hrList } }))) return false; S.monitorHr = { exceptions: hrList }; }
    if (!S.isAdmin && S.profile) { S._mon = null; await audit("MONITOR_EXCEPTION", what); render(); return true; }
    S.monitor = own; S._mon = null;
    if (await put("settings", "monitor", { data: own })) { await audit("MONITOR_SETTINGS", what); render(); return true; }
    return false;
  }
  async function monAddException(site, date) {
    const p = confirmBox("Mark " + monDate(date) + " as an exception?", "<p>No report will be expected for this date, and it will not count as missing or send reminders.</p><label class=\"small muted\">Applies to</label><select id=\"mx-scope\" style=\"width:100%\"><option value=\"" + esc(site) + "\">" + esc(monName(site)) + " only</option><option value=\"*\">All sites (e.g. holiday)</option></select>", "Mark as exception", { reason: "Reason (e.g. station closed, holiday)" });
    let scope = site; const sel = document.querySelector("#mx-scope"); if (sel) sel.addEventListener("change", (e) => { scope = e.target.value; });
    const ok = await p; if (!ok) return;
    const cfg = monCfg();
    const mine = { date, site: scope, note: ok.reason || "" }; if (S.profile && !S.isAdmin) Object.assign(mine, { hr: true, by: S.profile.full_name || S.profile.email || "" });
    cfg.exceptions = (cfg.exceptions || []).filter((x) => !(x.date === date && (x.site || "*") === scope && !!x.hr === !!mine.hr)).concat([mine]);
    await monSaveCfg(cfg, "Marked " + monDate(date) + " as exception for " + (scope === "*" ? "all sites" : monName(scope)) + ": " + (ok.reason || ""));
  }
  async function monVerify(ids) {
    const fl = ids.split(",").map((id) => S.files.find((f) => f.id === id)).filter(Boolean);
    const ok = await confirmBox("Verify upload?", "<p>Count " + fl.map((f) => "<b>" + esc(f.name) + "</b>").join(", ") + " as uploaded for its reporting date even though the app could not confirm it from the file's data.</p>", "Verify");
    if (!ok) return; const cfg = monCfg(); cfg.verified = Array.from(new Set((cfg.verified || []).concat(fl.map((f) => f.id))));
    await monSaveCfg(cfg, "Verified upload " + fl.map((f) => f.name).join(", "));
  }
  function monSettings() {
    const cfg = monCfg(), sites = monSites(), users = (S.monUsers || []).filter((u) => u.active && u.role !== "hr_admin");
    const opt = (site, t) => { const cur = monResp(site, t, cfg); return '<select data-resp="' + site + "|" + t + '">' + users.map((u) => '<option value="' + esc(u.id) + '"' + (u.id === cur.id ? " selected" : "") + ">" + esc((u.full_name || u.email) + (u.site ? " · " + u.site : "")) + "</option>").join("") + (users.some((u) => u.id === cur.id) ? "" : '<option value="" selected>' + esc(cur.name) + "</option>") + "</select>"; };
    const m = modal('<div class="mh"><h3>Monitoring settings</h3></div><div class="mb"><style>.msform label{display:block;font-size:12.5px;color:var(--text-2);font-weight:500;margin-bottom:4px}.msform .grid input{width:100%;box-sizing:border-box}.msform td select{width:100%}</style><div class="msform">' +
      '<div class="grid g2" style="gap:10px"><div><label>Calendar &amp; monitoring start</label><input type="date" id="ms-cal" value="' + cfg.calStart + '"></div><div><label>Reminders start (go-live)</label><input type="date" id="ms-rem" value="' + cfg.remStart + '"></div>' +
      '<div><label>Site Report due (next day, time)</label><input type="time" id="ms-ds" value="' + cfg.dueSite + '"></div><div><label>LandBank Report due (next day, time)</label><input type="time" id="ms-dl" value="' + cfg.dueLb + '"></div>' +
      '<div><label>2nd reminder after (days)</label><input type="number" min="1" id="ms-2" value="' + cfg.second + '"></div><div><label>Then every (days)</label><input type="number" min="1" id="ms-e" value="' + cfg.every + '"></div>' +
      '<div><label>Alert admins and HR when a branch has at least</label><input type="number" min="1" id="ms-t" value="' + cfg.threshold + '"></div></div>' +
      '<h4 style="margin:16px 0 6px">Responsible person (gets reminders)</h4><table class="t"><thead><tr><th>Site</th><th>Site Report</th><th>LandBank Report</th></tr></thead><tbody>' + sites.map((s) => "<tr><td>" + esc(monName(s)) + "</td><td>" + opt(s, "site") + "</td><td>" + opt(s, "lb") + "</td></tr>").join("") + "</tbody></table>" +
      '<h4 style="margin:16px 0 6px">Exceptions &amp; holidays</h4>' + ((cfg.exceptions || []).length ? '<table class="t"><tbody>' + cfg.exceptions.slice().sort((a, b) => b.date.localeCompare(a.date)).map((x, i) => "<tr><td>" + monDate(x.date) + "</td><td>" + esc(x.site === "*" ? "All sites" : monName(x.site)) + '</td><td class="small">' + esc(x.note || "") + (x.hr ? ' <span class="muted">· marked by HR' + (x.by ? " (" + esc(x.by) + ")" : "") + "</span>" : "") + '</td><td><button class="btn sm ghost" data-xrm="' + esc(x.date + "|" + x.site) + '">Remove</button></td></tr>').join("") + "</tbody></table>" : '<div class="small muted">None. Use “Exception” on a missing date, or add one here:</div>') +
      '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input type="date" id="mx-d"><select id="mx-s"><option value="*">All sites</option>' + sites.map((s) => '<option value="' + esc(s) + '">' + esc(monName(s)) + "</option>").join("") + '</select><input type="text" id="mx-n" placeholder="Reason" style="flex:1"><button class="btn sm" id="mx-add">Add</button></div>' +
      '<p class="small muted" style="margin-top:12px">Notifications are in-app only. They are worked out each time someone opens or refreshes the app, from the actual upload status.</p></div></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="ms-ok">Save settings</button></div>', { wide: true });
    const exc = (cfg.exceptions || []).slice();
    $$("[data-xrm]", m.el).forEach((b) => b.addEventListener("click", () => { const [d, s] = b.dataset.xrm.split("|"); const i = exc.findIndex((x) => x.date === d && x.site === s); if (i >= 0) exc.splice(i, 1); b.closest("tr").remove(); }));
    $("#mx-add", m.el).addEventListener("click", () => { const d = $("#mx-d", m.el).value; if (!d) return toast("Choose a date.", "err"); exc.push({ date: d, site: $("#mx-s", m.el).value, note: $("#mx-n", m.el).value.trim() }); toast("Added " + monDate(d) + ". Save settings to keep it."); });
    $("#ms-ok", m.el).addEventListener("click", async () => {
      const resp = {}; $$("[data-resp]", m.el).forEach((s) => { const [site, t] = s.dataset.resp.split("|"); const u = users.find((x) => x.id === s.value); if (u) (resp[site] = resp[site] || {})[t] = { id: u.id, name: u.full_name || u.email }; });
      const n = Object.assign({}, cfg, { calStart: $("#ms-cal", m.el).value || cfg.calStart, remStart: $("#ms-rem", m.el).value || cfg.remStart, dueSite: $("#ms-ds", m.el).value || "12:00", dueLb: $("#ms-dl", m.el).value || "12:00", second: Math.max(1, +$("#ms-2", m.el).value || 1), every: Math.max(1, +$("#ms-e", m.el).value || 1), threshold: Math.max(1, +$("#ms-t", m.el).value || 3), responsible: resp, exceptions: exc });
      m.close(); await monSaveCfg(n, "Monitoring settings saved: calendar from " + n.calStart + ", reminders from " + n.remStart + ", due " + n.dueSite + "/" + n.dueLb + " next day, reminders after " + n.second + " day(s) then every " + n.every + ", alert at " + n.threshold + ", " + exc.length + " exception(s).");
    });
  }

  /* ======================= LANDBANK EXCEPTION MONITORING (System Administrator, HR Administrator) =======================
     One record per held transaction (LBP reference, else station + invoice + date). Processing status (from the reports
     and later LandBank reports) and payment status (from bank evidence only) are kept separate. Manual decisions win. */
  const excOverdue = () => Math.max(1, +((S.settings && S.settings.excOverdueDays) || 30));
  const canExc = () => !S.profile || S.isAdmin || S.profile.role === "hr_admin";
  const excAll = () => S.bank.exceptions || [];
  const excItems = () => excAll().filter((x) => !x.kind || x.kind === "item");
  const excFiles = () => excAll().filter((x) => x.kind === "file").sort((a, b) => (b.uploadedAt || "").localeCompare(a.uploadedAt || ""));
  const excFollows = () => excAll().filter((x) => x.kind === "followup").sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.ts || "").localeCompare(a.ts || ""));
  const todayIso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const dayDiff = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000);
  const cts = (v) => Math.round((+v || 0) * 100);
  const EXC_BANDS = [[0, 30, "0–30 days"], [31, 60, "31–60 days"], [61, 90, "61–90 days"], [91, 120, "91–120 days"], [121, 1e9, "Over 120 days"]];
  const excBand = (d) => (EXC_BANDS.find((b) => d >= b[0] && d <= b[1]) || EXC_BANDS[4])[2];
  const FU_STATUS = ["Not yet followed up", "Follow-up sent", "Awaiting LandBank response", "Resolved", "Escalated"];
  const PROC = ["For Validation", "Validated", "Disapproved", "Returned / Rejected", "For Review"];
  const PAY = ["Unpaid", "Partially Paid", "Fully Paid", "For Verification"];
  const PROC_CLS = { "For Validation": "serious", Validated: "good", Disapproved: "neutral", "Returned / Rejected": "neutral", "For Review": "info" };
  const PAY_CLS = { Unpaid: "warn", "Partially Paid": "warn", "Fully Paid": "good", "For Verification": "neutral", "Not collectible": "neutral" };
  const xchip = (t, cls) => '<span class="chip ' + (cls || "neutral") + '">' + esc(t) + "</span>";
  function procFromRemarks(s) {
    const t = String(s || "").toLowerCase().trim();
    if (!t || /for\s*validation|pending|on\s*hold/.test(t)) return "For Validation";
    if (/disapprov|denied/.test(t)) return "Disapproved";
    if (/reject|return/.test(t)) return "Returned / Rejected";
    if (/validated|approved/.test(t)) return "Validated";
    return "For Validation";
  }
  /** Every LandBank transaction on file, indexed by LBP reference and by station + invoice. */
  function excIndex() {
    if (S._excIdx && S._excIdx.res === S.result) return S._excIdx;
    const byInv = new Map(), byRef = new Map();
    for (const it of (S.result ? S.result.items : [])) {
      if (!it.lb || it.status === ST.DUP) continue;
      const l = it.lb;
      const rec = { key: l.station + "|" + l.date, station: l.station, date: l.date, invoice: l.invoice || "", ref: l.lbRef || "", amount: R.r2(l.subsidy), time: l.time || "", plate: l.plate || "", file: l.fileName || "", row: l.rowNo, siteMatched: !!it.site, siteInvoice: it.site ? it.site.invoice || "" : "" };
      if (l.invoice) { const k = l.station + "|" + window.Bank.invKey(l.invoice); if (!byInv.has(k)) byInv.set(k, []); byInv.get(k).push(rec); }
      if (l.lbRef) { if (!byRef.has(l.lbRef)) byRef.set(l.lbRef, []); byRef.get(l.lbRef).push(rec); }
    }
    S._excIdx = { res: S.result, byInv, byRef };
    return S._excIdx;
  }
  /** Match each exception item to the LandBank reports (all of them, not only its own date). */
  function excMatch() {
    const idx = excIndex(), items = excItems();
    const dupCount = new Map(); for (const x of items) { const k = x.station + "|" + window.Bank.invKey(x.inv) + "|" + x.date; dupCount.set(k, (dupCount.get(k) || 0) + 1); }
    return items.map((x) => {
      const flags = [];
      let cands = x.ref ? (idx.byRef.get(x.ref) || []) : [], how = cands.length ? "LBP reference" : "";
      if (!cands.length && x.inv) { cands = idx.byInv.get(x.station + "|" + window.Bank.invKey(x.inv)) || []; how = cands.length ? "invoice + station" : ""; }
      cands = cands.slice().sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
      let lb = null, later = [];
      if (cands.length) {
        // its own report is the first one it appears in on or after its transaction day (LandBank days run past midnight)
        const own = cands.filter((c) => c.date >= addDaysIso(x.date, -1));
        const first = own[0] || cands[0];
        const sameDay = cands.filter((c) => c.date === first.date);
        if (sameDay.length > 1) flags.push("Appears " + sameDay.length + " times in the LandBank report of " + first.date + " — possible duplicate");
        lb = first; later = cands.filter((c) => c.date > first.date);
        if (cts(lb.amount) !== cts(x.discount)) flags.push("Amounts disagree: exception report " + P(x.discount) + ", LandBank report " + P(lb.amount));
      } else if (x.inv && /[a-z]/i.test(x.inv) && !/^\d+[-/]?\d*$/.test(x.inv)) flags.push("Invoice “" + x.inv + "” doesn't look like an invoice number (a plate number?)");
      if ((dupCount.get(x.station + "|" + window.Bank.invKey(x.inv) + "|" + x.date) || 0) > 1) flags.push("Same station, invoice and date listed under another LBP reference — possible duplicate");
      return { x, lb, later, how, flags, dayKey: lb ? lb.key : x.station + "|" + x.date };
    });
  }
  function addDaysIso(d, n) { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 86400000); return t.toISOString().slice(0, 10); }
  /** Exception items for the bank matching engine: dated by the LandBank report day they belong to. */
  function excForBank() {
    return excMatch().map((m) => Object.assign({}, m.x, { date: m.lb ? m.lb.date : m.x.date }));
  }
  /** Full status of every exception item. Payment needs bank evidence (System Administrator); others see the last saved result. */
  function excRows() {
    const ms = excMatch(), today = todayIso(), od = excOverdue();
    const follows = excFollows();
    let res = null;
    const bankOk = S.isAdmin && S.bank.lines.length;
    if (bankOk) { try { res = bankResult(); } catch (e) { console.warn(e); } }
    const relBy = new Map(), shortBy = new Map();
    if (res) for (const r of res.credits) for (const h of r.held || []) if (h.exceptionId) {
      if (r.status === "release") relBy.set(h.exceptionId, r);
      else if (bkMatched(r)) shortBy.set(h.exceptionId, r);
    }
    const lastStmt = S.bank.lines.reduce((m, l) => (l.date > m ? l.date : m), "");
    return ms.map((m) => {
      const x = m.x, man = x.manual || {};
      // processing status
      const remarks = x.remarks || "";
      let proc = procFromRemarks(remarks), procWhy = remarks ? "Exception report remark “" + remarks + "”" : "Listed on the exception report (no remark)";
      if (proc === "For Validation" && m.later.length) { proc = "Validated"; procWhy = "Appears again in a later LandBank report (" + m.later[0].date + ")"; }
      if (m.flags.length && proc !== "Disapproved" && proc !== "Returned / Rejected") { proc = "For Review"; procWhy = m.flags.join("; "); }
      if (man.proc) { proc = man.proc; procWhy = "Set by " + (man.procBy || "administrator") + ": " + (man.procReason || ""); }
      const collectible = proc !== "Disapproved" && proc !== "Returned / Rejected";
      // payment status
      let pay = "For Verification", paid = 0, paidDate = "", payRef = "", payWhy = "";
      if (man.pay) {
        pay = man.pay; paid = man.pay === "Fully Paid" ? x.discount : R.r2(Math.min(+man.paidAmount || 0, x.discount)); paidDate = man.paidDate || ""; payRef = man.paidRef || ""; payWhy = "Recorded by " + (man.payBy || "administrator") + ": " + (man.payReason || "");
      } else if (res) {
        const rel = relBy.get(x.id), sh = shortBy.get(x.id);
        const dsOwn = m.lb ? res.dayStatus[m.lb.key] : null;
        const dsLater = m.later.map((c) => res.dayStatus[c.key]).find((d) => d && Math.abs(d.short) < 0.005);
        if (rel) { pay = "Fully Paid"; paid = x.discount; paidDate = rel.line.date; payRef = "Credit " + rel.line.date + " " + (rel.line.time || "").slice(0, 8) + " · " + P(rel.line.credit); payWhy = "A later bank credit equals exactly the held items it pays, including this one"; }
        else if (dsLater) { pay = "Fully Paid"; paid = x.discount; paidDate = dsLater.date; payRef = "Credit " + dsLater.date + " · " + P(dsLater.credit); payWhy = "Paid in full with the later LandBank report it reappeared in"; }
        else if (sh) { pay = "Unpaid"; payRef = "Credit " + sh.line.date + " " + (sh.line.time || "").slice(0, 8) + " · " + P(sh.line.credit); payWhy = "Withheld: the credit for its day was short by exactly the held items, including this one"; }
        else if (dsOwn && Math.abs(dsOwn.short) < 0.005) { pay = "Fully Paid"; paid = x.discount; paidDate = dsOwn.date; payRef = "Credit " + dsOwn.date + " · " + P(dsOwn.credit); payWhy = "Its day's credit paid the LandBank report in full, so it was not withheld"; }
        else if (dsOwn) { payRef = "Credit " + dsOwn.date + " · " + P(dsOwn.credit); payWhy = "Its day's credit was short by " + P(dsOwn.short) + ", but the shortfall can't be tied to this item yet"; }
        else payWhy = m.lb ? "No bank credit found yet for its LandBank day" + (lastStmt ? " (statement runs to " + lastStmt + ")" : "") : "Not found in any LandBank report, so its bank credit can't be identified";
      } else if (x.sys && x.sys.pay) { pay = x.sys.pay; paid = x.sys.paid || 0; paidDate = x.sys.paidDate || ""; payRef = x.sys.payRef || ""; payWhy = (x.sys.payWhy || "") + " (checked against the bank statement on " + String(x.sys.ts || "").slice(0, 10) + ")"; }
      else payWhy = "Bank evidence is checked when a System Administrator opens this page";
      if (!collectible && !man.pay) { pay = "Not collectible"; paid = 0; payWhy = proc + " by LandBank: not counted as a collectible"; }
      const balance = collectible ? R.r2(x.discount - paid) : 0;
      const age = x.date ? Math.max(0, dayDiff(x.date, today)) : 0;
      const fu = follows.find((f) => (f.items || []).includes(x.id)) || null;
      const fuStatus = fu ? fu.status : "Not yet followed up";
      const alerts = [];
      if (balance > 0.004) {
        if (age > od) alerts.push("Over " + od + " days");
        if (proc === "For Validation" && age > od) alerts.push("For Validation " + age + " days");
        if (proc === "Validated" && pay !== "Fully Paid") alerts.push("Validated, not yet reimbursed");
        if (pay === "Partially Paid") alerts.push("Partially reimbursed");
        if (!m.lb) alerts.push("Not in any LandBank report");
        if (m.flags.some((f) => /disagree/.test(f))) alerts.push("Conflicting amounts");
        if (age > od && (!fu || fu.status === "Not yet followed up")) alerts.push("Never followed up");
        else if (fu && fu.status !== "Resolved" && fu.next && fu.next < today) alerts.push("Follow-up due " + fu.next);
      }
      const urgent = balance > 0.004 && (age > od * 2 || (age > od && (!fu || fu.status === "Not yet followed up")));
      return { x, m, proc, procWhy, collectible, pay, paid, paidDate, payRef, payWhy, balance, age, band: excBand(age), fu, fuStatus, alerts, urgent };
    });
  }
  /** Save the bank-checked payment result on each item, so HR sees it too and changes are kept in the history. */
  async function excSyncPayments(rows) {
    if (!S.isAdmin || !S.bank.lines.length || S._excSync || S.ro) return;
    const now = nowIso(), changed = [];
    for (const r of rows) {
      if ((r.x.manual || {}).pay) continue;
      const sys = { pay: r.pay, paid: r.paid, paidDate: r.paidDate, payRef: r.payRef, payWhy: r.payWhy };
      const old = r.x.sys || {};
      if (old.pay === sys.pay && cts(old.paid) === cts(sys.paid) && (old.payRef || "") === (sys.payRef || "")) continue;
      const hist = (r.x.hist || []).concat(old.pay !== sys.pay ? [{ ts: now, change: "Payment → " + sys.pay + (sys.payRef ? " (" + sys.payRef + ")" : ""), source: "Bank statement check", by: "System" }] : []);
      changed.push([r.x, Object.assign({}, r.x, { sys: Object.assign({ ts: now }, sys), hist })]);
    }
    if (!changed.length) return;
    S._excSync = true;
    try {
      if (await bulkPut("exceptions", changed.map(([, n]) => { const d = Object.assign({}, n); delete d.id; delete d._site; return [n.id, clean(d)]; }))) for (const [o, n] of changed) Object.assign(o, n);
    } finally { S._excSync = false; }
  }
  async function uploadExceptionFile(file) {
    try {
      toast("Reading " + file.name + "…"); await tick();
      const sheets = await readSheetRows(file); if (!sheets) return;
      let p = null, raw = null; for (const aoa of sheets) { p = window.Bank.parseExceptions(aoa); if (p && p.items.length) { raw = aoa; break; } }
      if (!p || !p.items.length) return toast(file.name + ": no exception rows found. Expected the LandBank Exception Batch Transaction Report (Station Code, LBP Reference No., Computed Discount, Transaction Date).", "err");
      const total = R.r2(p.items.reduce((a, x) => a + x.discount, 0));
      const sig = p.items.map((x) => [x.id, x.remarks, x.discount].join("|")).sort().join("\n");
      let h1 = 0x811c9dc5, h2 = 0x1000193; for (let i = 0; i < sig.length; i++) { const c = sig.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); }
      const fid = "ef_" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
      if (excFiles().some((f) => f.id === fid)) return toast(file.name + " was already uploaded with the same contents — nothing new.", "warn");
      const now = nowIso(), who = (S.profile && (S.profile.full_name || S.profile.email)) || S.me.name || "";
      const stations = Array.from(new Set(p.items.map((x) => x.station)));
      const fileDoc = { kind: "file", name: file.name, station: stations.length === 1 ? stations[0] : "", stations, uploadedAt: now, by: who, count: p.items.length, total, rows: raw.slice(0, 2000).map((r) => (r || []).map((v) => (v == null ? "" : typeof v === "number" ? v : String(v)))) };
      const byId = new Map(excItems().map((x) => [x.id, x]));
      let added = 0, updated = 0, same = 0; const out = [];
      for (const it of p.items) {
        const o = byId.get(it.id);
        if (!o) {
          added++;
          out.push([it.id, Object.assign({}, it, { kind: "item", files: [fid], firstFile: file.name, firstSeen: now, lastSeen: now, remarksLog: [{ remarks: it.remarks, file: file.name, ts: now }], hist: [{ ts: now, change: "Added · " + (it.remarks || "no remark") + " · " + P(it.discount), source: "Exception report " + file.name, by: who }] })]);
        } else {
          const n = Object.assign({}, o, { files: Array.from(new Set((o.files || []).concat(fid))), lastSeen: now });
          const ch = [];
          if ((o.remarks || "") !== (it.remarks || "")) { ch.push("Remark “" + (o.remarks || "—") + "” → “" + (it.remarks || "—") + "”"); n.remarks = it.remarks; n.remarksLog = (o.remarksLog || []).concat([{ remarks: it.remarks, file: file.name, ts: now }]); }
          if (cts(o.discount) !== cts(it.discount)) { ch.push("Amount " + P(o.discount) + " → " + P(it.discount) + " (flagged for review)"); n.amountConflict = { was: o.discount, now: it.discount, file: file.name }; n.discount = it.discount; }
          if (ch.length) { updated++; n.hist = (o.hist || []).concat(ch.map((c) => ({ ts: now, change: c, source: "Exception report " + file.name, by: who }))); } else same++;
          out.push([it.id, n]);
        }
      }
      const docs = out.map(([id, d]) => { const c = Object.assign({}, d); delete c.id; delete c._site; return [id, clean(c)]; });
      if (!(await bulkPut("exceptions", docs.concat([[fid, clean(fileDoc)]])))) return;
      const map = new Map(excAll().map((x) => [x.id, x]));
      for (const [id, d] of out) map.set(id, Object.assign({ id }, d));
      map.set(fid, Object.assign({ id: fid }, fileDoc));
      S.bank.exceptions = Array.from(map.values());
      await audit("EXCEPTION_UPLOAD", file.name + ": " + p.items.length + " held transaction(s), " + P(total) + " (" + stations.map(stName).join(", ") + "); " + added + " new, " + updated + " changed, " + same + " already on file.");
      toast(file.name + ": " + added + " new, " + updated + " updated" + (same ? ", " + same + " already on file" : "") + ".", "ok");
    } catch (e) { console.error(e); toast("Could not read " + file.name + ": " + e.message, "err"); }
  }
  async function excSave(x, patch, histEntry) {
    const n = Object.assign({}, x, patch, { hist: (x.hist || []).concat(histEntry ? [Object.assign({ ts: nowIso(), by: (S.profile && (S.profile.full_name || S.profile.email)) || S.me.name || "" }, histEntry)] : []) });
    const d = Object.assign({}, n); delete d.id; delete d._site;
    if (!(await put("exceptions", x.id, clean(d)))) return false;
    Object.assign(x, n); return true;
  }
  function excFilter(rows) {
    const F = S.exc;
    const q = (F.q || "").trim().toLowerCase();
    return rows.filter((r) => {
      const x = r.x;
      if (S.filter.station && x.station !== S.filter.station) return false;
      if (F.from && x.date < F.from) return false;
      if (F.to && x.date > F.to) return false;
      if (F.rfrom && (x.firstSeen || "").slice(0, 10) < F.rfrom) return false;
      if (F.rto && (x.firstSeen || "").slice(0, 10) > F.rto) return false;
      if (F.proc && r.proc !== F.proc) return false;
      if (F.pay === "_open" && !(r.balance > 0.004)) return false;
      if (F.pay === "_unmatched" && r.m.lb) return false;
      if (F.pay === "_urgent" && !r.urgent) return false;
      if (F.pay && F.pay[0] !== "_" && r.pay !== F.pay) return false;
      if (q && ![x.inv, x.ref, x.plate, stName(x.station), x.station].some((v) => String(v || "").toLowerCase().includes(q))) return false;
      return true;
    });
  }
  const excSorts = { age: (a, b) => b.age - a.age || b.balance - a.balance, amount: (a, b) => b.balance - a.balance || b.age - a.age, date: (a, b) => a.x.date.localeCompare(b.x.date) || a.x.station.localeCompare(b.x.station), newest: (a, b) => b.x.date.localeCompare(a.x.date) };
  function excSummary(rows) {
    const sum = (f, g) => R.r2(rows.filter(f).reduce((a, r) => a + g(r), 0));
    const col = rows.filter((r) => r.collectible);
    const notPaidBal = (r) => r.balance;
    return {
      n: rows.length, total: sum(() => true, (r) => r.x.discount),
      forVal: R.r2(col.filter((r) => r.proc !== "Validated").reduce((a, r) => a + notPaidBal(r), 0)),
      validatedUnpaid: R.r2(col.filter((r) => r.proc === "Validated").reduce((a, r) => a + notPaidBal(r), 0)),
      reimbursed: sum(() => true, (r) => r.paid),
      unpaid: sum((r) => r.pay === "Unpaid", (r) => r.balance), verify: sum((r) => r.pay === "For Verification", (r) => r.balance),
      partial: sum((r) => r.pay === "Partially Paid", (r) => r.balance), partialN: rows.filter((r) => r.pay === "Partially Paid").length,
      unmatched: sum((r) => !r.m.lb, (r) => r.x.discount), unmatchedN: rows.filter((r) => !r.m.lb).length,
      outstanding: R.r2(col.reduce((a, r) => a + r.balance, 0)),
      overdue: sum((r) => r.balance > 0.004 && r.age > excOverdue(), (r) => r.balance), overdueN: rows.filter((r) => r.balance > 0.004 && r.age > excOverdue()).length,
      disapproved: sum((r) => !r.collectible, (r) => r.x.discount), disapprovedN: rows.filter((r) => !r.collectible).length,
      forValN: col.filter((r) => r.proc !== "Validated" && r.balance > 0.004).length, valN: col.filter((r) => r.proc === "Validated" && r.balance > 0.004).length, paidN: rows.filter((r) => r.paid > 0.004).length
    };
  }
  /** The three collectibles figures (main Dashboard and the top of Exception Monitoring). */
  function excThreeHtml(rows, link) {
    const s = excSummary(rows);
    const box = (n, t, v, sub, cls) => '<div class="card kpi ' + cls + '"><div class="lb">' + n + " · " + t + '</div><div class="v">' + P(v) + '</div><div class="s">' + sub + "</div></div>";
    return '<div class="card gap16"><div class="hd"><h3>DOE subsidy collectibles held by LandBank</h3><span class="sub">From uploaded Exception Batch Reports · ' + N(s.n) + " transaction(s)</span>" + (link ? '<span class="grow"></span><a href="#exc" data-nav="exc" class="btn sm">Open Exception Monitoring</a>' : "") + '</div><div class="bd"><div class="grid g3">' +
      box(1, "For Validation", s.forVal, "Still being processed or held · " + N(s.forValN), "") +
      box(2, "Validated but Unpaid", s.validatedUnpaid, "Accepted by LandBank, not yet credited · " + N(s.valN), "") +
      box(3, "Actually Reimbursed", s.reimbursed, "Proven by a bank credit or verified record · " + N(s.paidN), "good") + "</div>" +
      '<div class="row small" style="gap:18px;flex-wrap:wrap;margin-top:10px"><span>Total outstanding collectibles <b>' + P(s.outstanding) + "</b></span><span>Partially reimbursed (balance) <b>" + P(s.partial) + "</b></span><span>Overdue (over " + excOverdue() + " days) <b class=\"" + (s.overdue > 0.004 ? "neg" : "") + "\">" + P(s.overdue) + "</b></span><span>Disapproved / rejected <b>" + P(s.disapproved) + "</b></span><span>Exception transactions <b>" + N(s.n) + "</b></span></div>" +
      '<div class="xs muted" style="margin-top:6px">The three figures never overlap: 1 + 2 + 3 = ' + P(R.r2(s.forVal + s.validatedUnpaid + s.reimbursed)) + " (total exception amount, excluding disapproved / rejected). Validation is never counted as payment.</div></div></div>";
  }
  function excDashCard() {
    if (!canExc() || !excItems().length) return "";
    try { return excThreeHtml(excRows().filter((r) => !S.filter.station || r.x.station === S.filter.station), true); } catch (e) { console.warn(e); return ""; }
  }
  function vExc(el) {
    if (!canExc()) { el.innerHTML = '<div class="card"><div class="bd"><div class="empty">Exception Monitoring is available to System and HR Administrators.</div></div></div>'; return; }
    S.exc = S.exc || { tab: "tx", q: "", proc: "", pay: "", from: "", to: "", rfrom: "", rto: "", sort: "age", page: 0 };
    const F = S.exc;
    const all = excRows();
    excSyncPayments(all).catch((e) => console.warn(e));
    const scope = all.filter((r) => !S.filter.station || r.x.station === S.filter.station);
    const rows = excFilter(all).sort(excSorts[F.sort] || excSorts.age);
    const s = excSummary(rows);
    const kpi = (lb, v, sub, cls) => '<div class="card kpi ' + (cls || "") + '"><div class="lb">' + lb + '</div><div class="v">' + v + '</div><div class="s">' + sub + "</div></div>";
    const canUp = !S.ro;
    const inferred = (() => { if (!S.isAdmin || !S.bank.lines.length) return null; try { const res = bankResult(); const xs = res.credits.filter((r) => bkMatched(r) && r.short > 0.004 && r.heldSource !== "exception" && (!S.filter.station || (r.key || "").startsWith(S.filter.station + "|"))); return { n: xs.length, amt: R.r2(xs.reduce((a, r) => a + r.short, 0)) }; } catch (e) { return null; } })();
    const files = excFiles();
    const head = '<div class="card gap16"><div class="hd" style="flex-wrap:wrap;gap:8px"><h3>Exception Batch Reports</h3><span class="sub">' + N(files.length) + " file(s) · " + N(excItems().length) + " held transaction(s) on file</span><span class=\"grow\"></span>" +
      (canUp ? '<label class="btn primary">' + ic("file") + 'Upload Exception Batch Report<input type="file" id="ex-up" accept=".xlsx,.xls,.csv" multiple class="hidden"></label>' : "") +
      '<button class="btn" id="ex-xl">' + ic("dl") + "Export to Excel</button></div><div class=\"bd small muted\">Locked files open with the station code automatically. Re-uploading a report never counts a transaction twice; a changed remark (for example For Validation → Validated) is recorded in the item's history." + (S.isAdmin ? "" : " Payment status is checked against the bank statement whenever a System Administrator opens this page.") + "</div></div>";
    if (!excItems().length) {
      el.innerHTML = head + '<div class="card"><div class="bd"><div class="empty">No Exception Batch Reports uploaded yet. Upload LandBank\'s Exception Batch Transaction Reports (May 2026 onward) to see what LandBank is holding, what it has paid back, and what is still owed.</div></div></div>';
      return excBind(el, rows);
    }
    const tabs = [["tx", "Transactions"], ["aging", "Aging & collection"], ["fu", "Follow-ups"], ["files", "Uploaded reports"]];
    let body = "";
    if (F.tab === "tx") body = excTxHtml(rows);
    else if (F.tab === "aging") body = excAgingHtml(excFilter(all));
    else if (F.tab === "fu") body = excFuHtml(all);
    else body = excFilesHtml(files);
    el.innerHTML = head + excThreeHtml(scope, false) +
      '<div class="grid g4 gap16">' +
      kpi("Exception transactions", N(s.n), P(s.total) + " total exception amount") +
      kpi("Unpaid (withheld)", P(s.unpaid), "proven withheld from a bank credit") +
      kpi("For verification", P(s.verify), "no bank evidence either way yet") +
      kpi("Partially paid (balance)", P(s.partial), N(s.partialN) + " transaction(s)") +
      kpi("Unmatched", P(s.unmatched), N(s.unmatchedN) + " not in any LandBank report", s.unmatchedN ? "bad" : "") +
      kpi("Overdue", P(s.overdue), N(s.overdueN) + " over " + excOverdue() + " days", s.overdueN ? "bad" : "") +
      kpi("Disapproved / rejected", P(s.disapproved), N(s.disapprovedN) + " · not collectible") +
      kpi("Actually reimbursed", P(s.reimbursed), N(s.paidN) + " transaction(s)", "good") + "</div>" +
      (inferred && inferred.n ? '<div class="banner info">Not yet confirmed by an exception report: <b>' + N(inferred.n) + " bank credit(s)</b> came in short by <b>" + P(inferred.amt) + "</b> in total (Bank Statement › short). They are shown there only and are not added to the figures above until an exception report confirms them.</div>" : "") +
      '<div class="tabs gap16" style="margin-bottom:12px">' + tabs.map(([k, t]) => '<button data-ext="' + k + '" class="' + (F.tab === k ? "on" : "") + '">' + t + (k === "fu" ? " (" + excFollows().length + ")" : "") + "</button>").join("") + "</div>" + body;
    excBind(el, rows, all);
  }
  function excTxHtml(rows) {
    const F = S.exc;
    const PAGE = 100, pages = Math.max(1, Math.ceil(rows.length / PAGE)); if (F.page >= pages) F.page = 0;
    const view = rows.slice(F.page * PAGE, F.page * PAGE + PAGE);
    const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (cur === v ? " selected" : "") + ">" + esc(t) + "</option>";
    const sel = (S.exc.sel = S.exc.sel || new Set());
    return '<div class="card"><div class="hd" style="flex-wrap:wrap;gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;width:100%">' +
      '<input type="search" id="ex-q" placeholder="Invoice, LBP reference, plate" value="' + esc(F.q) + '" style="width:210px">' +
      '<label class="small muted">Transaction date <input type="date" id="ex-from" value="' + esc(F.from) + '"> – <input type="date" id="ex-to" value="' + esc(F.to) + '"></label>' +
      '<label class="small muted">Report uploaded <input type="date" id="ex-rfrom" value="' + esc(F.rfrom) + '"> – <input type="date" id="ex-rto" value="' + esc(F.rto) + '"></label>' +
      '<select id="ex-proc">' + opt("", "All processing", F.proc) + PROC.map((p) => opt(p, p, F.proc)).join("") + "</select>" +
      '<select id="ex-pay">' + opt("", "All payment", F.pay) + opt("_open", "Outstanding only", F.pay) + opt("_urgent", "Needs immediate follow-up", F.pay) + opt("_unmatched", "Not in any LandBank report", F.pay) + PAY.concat(["Not collectible"]).map((p) => opt(p, p, F.pay)).join("") + "</select>" +
      '<select id="ex-sort">' + opt("age", "Oldest first", F.sort) + opt("amount", "Largest balance first", F.sort) + opt("date", "Transaction date ↑", F.sort) + opt("newest", "Transaction date ↓", F.sort) + "</select>" +
      (F.q || F.from || F.to || F.rfrom || F.rto || F.proc || F.pay ? '<button class="btn sm ghost" id="ex-clr">Clear</button>' : "") + '<span class="grow"></span>' +
      (S.ro ? "" : '<button class="btn sm" id="ex-fu-sel"' + (sel.size ? "" : " disabled") + ">Record follow-up" + (sel.size ? " (" + sel.size + ")" : "") + "</button>") + "</div>" + '<div style="width:100%">' + legend() + "</div></div>" +
      '<div class="bd flush"><div class="tbl-wrap" style="max-height:62vh"><table class="t"><thead><tr><th><input type="checkbox" id="ex-all" title="Select all on this page"></th><th>Site</th><th>Txn date</th><th>Invoice</th><th>LBP reference</th><th>Batch</th><th class="n">Amount</th><th>Reason</th><th>Processing</th><th>Payment</th><th>Date paid</th><th class="n">Balance</th><th>Aging</th><th>Follow-up</th></tr></thead><tbody>' +
      (view.length ? view.map((r) => { const x = r.x; return '<tr data-exr="' + esc(x.id) + '" style="cursor:pointer"><td onclick="event.stopPropagation()"><input type="checkbox" data-exs="' + esc(x.id) + '"' + (sel.has(x.id) ? " checked" : "") + "></td><td class=\"small\">" + (r.urgent ? '<span title="Needs immediate follow-up" style="color:var(--critical)">●</span> ' : "") + esc(stName(x.station)) + '</td><td style="white-space:nowrap">' + esc(x.date) + '</td><td>' + esc(x.inv || "N/A") + '</td><td class="xs">' + esc(x.ref || "N/A") + '</td><td class="xs muted">N/A</td><td class="n">' + P(x.discount) + '</td><td class="small">' + esc(x.remarks || "N/A") + "</td><td>" + xchip(r.proc, PROC_CLS[r.proc]) + "</td><td>" + (!r.m.lb && r.balance > 0.004 && r.pay !== "Fully Paid" ? xchip("Unmatched", "critical") + " " : "") + xchip(r.pay, PAY_CLS[r.pay]) + '</td><td class="small">' + esc(r.paidDate || "") + '</td><td class="n">' + (r.collectible ? P(r.balance) : "—") + '</td><td class="small" style="white-space:nowrap">' + (r.balance > 0.004 ? esc(r.band) + " · " + r.age + " d" : "—") + '</td><td class="small">' + esc(r.fuStatus) + (r.alerts.length ? '<div class="xs" style="color:var(--critical-ink)">' + esc(r.alerts.slice(0, 2).join(" · ")) + "</div>" : "") + "</td></tr>"; }).join("") : '<tr><td colspan="14"><div class="empty small">No exception transactions match these filters.</div></td></tr>') +
      (rows.length ? '</tbody><tfoot><tr><td colspan="6">' + N(rows.length) + ' transaction(s)</td><td class="n">' + P(R.r2(rows.reduce((a, r) => a + r.x.discount, 0))) + '</td><td colspan="4"></td><td class="n">' + P(R.r2(rows.reduce((a, r) => a + r.balance, 0))) + '</td><td colspan="2"></td></tr></tfoot>' : "</tbody>") + "</table></div>" +
      (pages > 1 ? '<div class="row small" style="gap:8px;padding:8px 12px"><button class="btn sm" id="ex-prev"' + (F.page ? "" : " disabled") + ">‹ Prev</button><span>Page " + (F.page + 1) + " of " + pages + '</span><button class="btn sm" id="ex-next"' + (F.page < pages - 1 ? "" : " disabled") + ">Next ›</button></div>" : "") + "</div></div>";
    function legend() { return '<div class="row xs" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><span class="muted">Legend:</span>' + xchip("Fully Paid", "good") + xchip("Unpaid / pending", "warn") + xchip("For Validation", "serious") + xchip("Unmatched / unresolved", "critical") + xchip("For Review", "info") + '<span class="muted">● needs immediate follow-up · click a row for its evidence trail</span></div>'; }
  }
  function excAgingHtml(rows) {
    const open = rows.filter((r) => r.balance > 0.004);
    const bands = EXC_BANDS.map((b) => { const xs = open.filter((r) => r.band === b[2]); return [b[2], xs.length, R.r2(xs.reduce((a, r) => a + r.balance, 0))]; });
    const top = open.slice().sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || b.age - a.age || b.balance - a.balance).slice(0, 15);
    // monthly summary, May 2026 to this month
    const months = []; const t = todayIso().slice(0, 7); for (let y = 2026, m = 5; (y + "-" + String(m).padStart(2, "0")) <= t; m++) { if (m > 12) { m = 1; y++; } months.push(y + "-" + String(m).padStart(2, "0")); }
    const covered = (mo) => Array.from(new Set(rows.filter((r) => r.x.date.slice(0, 7) === mo).map((r) => stName(r.x.station))));
    const mrow = (mo) => { const xs = rows.filter((r) => r.x.date.slice(0, 7) === mo); if (!xs.length) return "<tr><td>" + monthName(mo) + '</td><td class="n muted">—</td><td class="n muted">—</td><td class="n muted">—</td><td class="n muted">—</td><td class="small muted">No exception report on file</td></tr>'; const c = xs.filter((r) => r.collectible); return "<tr><td>" + monthName(mo) + '</td><td class="n">' + P(R.r2(xs.reduce((a, r) => a + r.x.discount, 0))) + '</td><td class="n">' + P(R.r2(xs.reduce((a, r) => a + r.paid, 0))) + '</td><td class="n">' + P(R.r2(c.reduce((a, r) => a + r.balance, 0))) + '</td><td class="n">' + P(R.r2(c.filter((r) => r.proc !== "Validated").reduce((a, r) => a + r.balance, 0))) + '</td><td class="small">' + esc(covered(mo).join(", ")) + "</td></tr>"; };
    return '<div class="grid g2 gap16"><div class="card"><div class="hd"><h3>Collection aging</h3><span class="sub">Outstanding only · fully paid excluded · days from transaction date</span></div><div class="bd flush"><table class="t"><thead><tr><th>Age</th><th class="n">Transactions</th><th class="n">Outstanding</th></tr></thead><tbody>' +
      bands.map(([b, n, a]) => "<tr><td>" + b + '</td><td class="n">' + N(n) + '</td><td class="n">' + P(a) + "</td></tr>").join("") + '</tbody><tfoot><tr><td>Total outstanding</td><td class="n">' + N(open.length) + '</td><td class="n">' + P(R.r2(open.reduce((a, r) => a + r.balance, 0))) + "</td></tr></tfoot></table></div></div>" +
      '<div class="card"><div class="hd"><h3>Needs attention first</h3><span class="sub">Immediate follow-up, then oldest and largest</span></div><div class="bd flush"><div class="tbl-wrap" style="max-height:40vh"><table class="t"><thead><tr><th>Site</th><th>Invoice</th><th class="n">Balance</th><th class="n">Age</th><th>Why flagged</th></tr></thead><tbody>' +
      (top.length ? top.map((r) => '<tr data-exr="' + esc(r.x.id) + '" style="cursor:pointer"><td class="small">' + (r.urgent ? '<span style="color:var(--critical)">●</span> ' : "") + esc(stName(r.x.station)) + "</td><td>" + esc(r.x.inv || "N/A") + '</td><td class="n">' + P(r.balance) + '</td><td class="n">' + r.age + ' d</td><td class="small">' + esc(r.alerts.join(" · ") || r.proc) + "</td></tr>").join("") : '<tr><td colspan="5"><div class="empty small">Nothing outstanding.</div></td></tr>') + "</tbody></table></div></div></div></div>" +
      '<div class="card gap16"><div class="hd"><h3>Monthly collection summary</h3><span class="sub">By transaction month · ' + (S.filter.station ? esc(stName(S.filter.station)) : "all sites (consolidated)") + ' — use the Station filter at the top for one site</span></div><div class="bd flush"><table class="t"><thead><tr><th>Month</th><th class="n">Total exception amount</th><th class="n">Total paid</th><th class="n">Total unpaid</th><th class="n">For Validation</th><th>Sites with reports on file</th></tr></thead><tbody>' +
      months.map(mrow).join("") + '</tbody><tfoot><tr><td>Total</td><td class="n">' + P(R.r2(rows.reduce((a, r) => a + r.x.discount, 0))) + '</td><td class="n">' + P(R.r2(rows.reduce((a, r) => a + r.paid, 0))) + '</td><td class="n">' + P(R.r2(rows.filter((r) => r.collectible).reduce((a, r) => a + r.balance, 0))) + '</td><td class="n">' + P(R.r2(rows.filter((r) => r.collectible && r.proc !== "Validated").reduce((a, r) => a + r.balance, 0))) + '</td><td></td></tr></tfoot></table><div class="xs muted" style="padding:8px 12px">“—” means no exception report for that month is on file, so the figure is unknown, not zero.</div></div></div>';
  }
  function excFuHtml(all) {
    const fus = excFollows().filter((f) => !S.filter.station || (f.items || []).some((id) => { const r = all.find((x) => x.x.id === id); return r && r.x.station === S.filter.station; }));
    const cnt = {}; for (const r of all.filter((r) => r.balance > 0.004 && (!S.filter.station || r.x.station === S.filter.station))) cnt[r.fuStatus] = (cnt[r.fuStatus] || 0) + 1;
    return '<div class="card"><div class="hd" style="flex-wrap:wrap;gap:8px"><h3>LandBank follow-ups</h3><span class="sub">' + FU_STATUS.map((s) => esc(s) + " · " + N(cnt[s] || 0)).join("  |  ") + ' (outstanding transactions)</span><span class="grow"></span>' + (S.ro ? "" : '<button class="btn primary sm" id="ex-fu-new">Record follow-up</button>') + '</div><div class="bd flush"><div class="tbl-wrap" style="max-height:60vh"><table class="t"><thead><tr><th>Date</th><th>Transactions</th><th class="n">Amount</th><th>LandBank contact / dept.</th><th>Remarks</th><th>Latest response</th><th>Next follow-up</th><th>Responsible</th><th>Status</th><th>Recorded by</th></tr></thead><tbody>' +
      (fus.length ? fus.map((f) => { const xs = (f.items || []).map((id) => all.find((r) => r.x.id === id)).filter(Boolean); return '<tr data-exfu="' + esc(f.id) + '" style="cursor:pointer"><td style="white-space:nowrap">' + esc(f.date || "") + '</td><td class="small">' + N(xs.length) + " · " + esc(Array.from(new Set(xs.map((r) => stName(r.x.station)))).join(", ")) + '<div class="xs muted">' + esc(xs.slice(0, 4).map((r) => r.x.inv || r.x.ref).join(", ") + (xs.length > 4 ? " …" : "")) + '</div></td><td class="n">' + P(f.amount) + '</td><td class="small">' + esc(f.contact || "") + '</td><td class="small">' + esc(f.remarks || "") + '</td><td class="small">' + esc(f.response || "") + '</td><td class="small' + (f.status !== "Resolved" && f.next && f.next < todayIso() ? " neg" : "") + '">' + esc(f.next || "") + '</td><td class="small">' + esc(f.person || "") + "</td><td>" + xchip(f.status, f.status === "Resolved" ? "good" : f.status === "Escalated" ? "critical" : "warn") + '</td><td class="xs muted">' + esc(f.by || "") + "<br>" + esc(String(f.ts || "").slice(0, 10)) + "</td></tr>"; }).join("") : '<tr><td colspan="10"><div class="empty small">No follow-ups recorded yet. Select transactions on the Transactions tab and choose “Record follow-up”, or use the button above.</div></td></tr>') +
      '</tbody></table></div><div class="xs muted" style="padding:8px 12px">One follow-up can cover several transactions. Every follow-up is kept, so resolved items are not chased again. Click a follow-up to update its response or status (the earlier version stays in its history).</div></div></div>';
  }
  function excFilesHtml(files) {
    return '<div class="card"><div class="hd"><h3>Uploaded Exception Batch Reports</h3><span class="sub">The rows read from each file are kept exactly as uploaded, for audit</span></div><div class="bd flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Uploaded</th><th>File</th><th>Station(s)</th><th class="n">Transactions</th><th class="n">Total</th><th>By</th><th></th></tr></thead><tbody>' +
      (files.length ? files.map((f) => '<tr><td class="small" style="white-space:nowrap">' + esc(String(f.uploadedAt || "").slice(0, 16).replace("T", " ")) + "</td><td>" + esc(f.name) + '</td><td class="small">' + esc((f.stations || []).map(stName).join(", ")) + '</td><td class="n">' + N(f.count) + '</td><td class="n">' + P(f.total) + '</td><td class="small">' + esc(f.by || "") + '</td><td><button class="btn sm" data-exf="' + esc(f.id) + '">View rows</button></td></tr>').join("") : '<tr><td colspan="7"><div class="empty small">No files uploaded yet.</div></td></tr>') + "</tbody></table></div></div></div>";
  }
  function excBind(el, rows, all) {
    const F = S.exc;
    const up = $("#ex-up", el); if (up) up.addEventListener("change", async (e) => { for (const f of Array.from(e.target.files)) await uploadExceptionFile(f); S._excIdx = null; render(); });
    const xl = $("#ex-xl", el); if (xl) xl.addEventListener("click", () => excExport(rows));
    $$("[data-ext]", el).forEach((b) => b.addEventListener("click", () => { F.tab = b.dataset.ext; render(); }));
    const on = (id, k, ev) => { const e = $(id, el); if (e) e.addEventListener(ev || "change", (x) => { F[k] = x.target.value; F.page = 0; render(); if (ev === "input") { const n = $(id); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } }); };
    on("#ex-q", "q", "input"); on("#ex-from", "from"); on("#ex-to", "to"); on("#ex-rfrom", "rfrom"); on("#ex-rto", "rto"); on("#ex-proc", "proc"); on("#ex-pay", "pay"); on("#ex-sort", "sort");
    const clr = $("#ex-clr", el); if (clr) clr.addEventListener("click", () => { Object.assign(F, { q: "", from: "", to: "", rfrom: "", rto: "", proc: "", pay: "", page: 0 }); render(); });
    const pv = $("#ex-prev", el); if (pv) pv.addEventListener("click", () => { F.page--; render(); });
    const nx = $("#ex-next", el); if (nx) nx.addEventListener("click", () => { F.page++; render(); });
    $$("[data-exr]", el).forEach((tr) => tr.addEventListener("click", () => { const r = (all || rows).find((x) => x.x.id === tr.dataset.exr); if (r) excDetail(r); }));
    $$("[data-exs]", el).forEach((cb) => cb.addEventListener("change", () => { if (cb.checked) F.sel.add(cb.dataset.exs); else F.sel.delete(cb.dataset.exs); render(); }));
    const ea = $("#ex-all", el); if (ea) ea.addEventListener("change", () => { $$("[data-exs]", el).forEach((cb) => { if (ea.checked) F.sel.add(cb.dataset.exs); else F.sel.delete(cb.dataset.exs); }); render(); });
    const fs = $("#ex-fu-sel", el); if (fs) fs.addEventListener("click", () => excFollowForm(null, Array.from(F.sel), all || rows));
    const fn = $("#ex-fu-new", el); if (fn) fn.addEventListener("click", () => excFollowForm(null, [], all || rows));
    $$("[data-exfu]", el).forEach((tr) => tr.addEventListener("click", () => { const f = excFollows().find((x) => x.id === tr.dataset.exfu); if (f) excFollowForm(f, f.items || [], all || rows); }));
    $$("[data-exf]", el).forEach((b) => b.addEventListener("click", () => { const f = excFiles().find((x) => x.id === b.dataset.exf); if (!f) return; const rs = f.rows || []; modal('<div class="mh"><h3>' + esc(f.name) + '</h3></div><div class="mb"><div class="small muted" style="margin-bottom:8px">Uploaded ' + esc(String(f.uploadedAt || "").slice(0, 16).replace("T", " ")) + " by " + esc(f.by || "") + " · " + N(f.count) + ' transaction(s). Rows exactly as read from the file:</div><div class="tbl-wrap" style="max-height:60vh"><table class="t">' + rs.map((r, i) => "<tr>" + r.map((v) => (i === 0 ? "<th>" : "<td class=\"small\">") + esc(v) + (i === 0 ? "</th>" : "</td>")).join("") + "</tr>").join("") + '</table></div></div><div class="mf"><button class="btn" data-close>Close</button></div>', { wide: true }); }));
  }
  function excDetail(r) {
    const x = r.x, m = r.m, me = S.profile ? S.profile.full_name || S.profile.email : S.me.name;
    const step = (n, t, st, cls, body) => '<div style="display:flex;gap:10px;margin:8px 0"><div style="width:22px;height:22px;border-radius:50%;background:#f0f0ec;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex:none">' + n + '</div><div style="flex:1"><div><b>' + t + "</b> " + xchip(st, cls) + '</div><div class="small muted">' + body + "</div></div></div>";
    const lb = m.lb;
    const steps =
      step(1, "Site Report", lb && lb.siteMatched ? "Found" : lb ? "Not matched" : "—", lb && lb.siteMatched ? "good" : "neutral", lb ? (lb.siteMatched ? "Reconciliation matched this LandBank transaction to the Site Report" + (lb.siteInvoice ? " (invoice " + esc(lb.siteInvoice) + ")" : "") + "." : "Reconciliation did not match this LandBank transaction to a Site Report line.") : "Can't check without a LandBank match.") +
      step(2, "LandBank daily report", lb ? "Found" : "Not found", lb ? (m.flags.length ? "info" : "good") : "critical", lb ? esc(lb.file || "") + " · " + esc(lb.date) + " · " + P(lb.amount) + (lb.time ? " · " + esc(lb.time) : "") + (lb.plate ? " · plate " + esc(lb.plate) : "") + " · matched by " + esc(m.how) + "." + (m.later.length ? " Appears again in: " + m.later.map((c) => esc(c.date + " (" + (c.file || "") + ")")).join(", ") + "." : "") : "Searched every uploaded LandBank report by LBP reference and by station + invoice — no match.") +
      step(3, "Exception Batch Report", r.proc, PROC_CLS[r.proc], "LBP reference " + esc(x.ref || "N/A") + " · remark “" + esc(x.remarks || "—") + "” · first uploaded in " + esc(x.firstFile || "") + ((x.remarksLog || []).length > 1 ? " · remark history: " + x.remarksLog.map((l) => esc((l.remarks || "—") + " (" + l.file + ")")).join(" → ") : "") + "<br>" + esc(r.procWhy)) +
      step(4, "Bank evidence", r.pay, PAY_CLS[r.pay], esc(r.payWhy) + (r.payRef ? "<br>" + esc(r.payRef) : ""));
    const kv = (a, b) => "<dt>" + a + "</dt><dd>" + b + "</dd>";
    const fus = excFollows().filter((f) => (f.items || []).includes(x.id));
    const isAdmin = S.isAdmin && !S.ro, canEdit = !S.ro;
    const mdl = modal('<div class="mh"><h3>' + esc(stName(x.station)) + " · Invoice " + esc(x.inv || "N/A") + " · " + esc(x.date) + '</h3></div><div class="mb">' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">Processing ' + xchip(r.proc, PROC_CLS[r.proc]) + " Payment " + xchip(r.pay, PAY_CLS[r.pay]) + (r.balance > 0.004 ? ' <span class="chip neutral">' + esc(r.band) + " · " + r.age + " d</span>" : "") + (r.urgent ? ' <span class="chip critical">Needs immediate follow-up</span>' : "") + "</div>" +
      '<div class="grid g3" style="margin-bottom:10px"><div class="card kpi"><div class="lb">Original amount</div><div class="v">' + P(x.discount) + '</div><div class="s">computed discount held</div></div><div class="card kpi good"><div class="lb">Already paid</div><div class="v">' + P(r.paid) + '</div><div class="s">' + esc(r.paidDate ? "on " + r.paidDate : "no payment proven yet") + '</div></div><div class="card kpi ' + (r.balance > 0.004 ? "bad" : "") + '"><div class="lb">Remaining balance</div><div class="v">' + (r.collectible ? P(r.balance) : "—") + '</div><div class="s">' + (r.collectible ? "still owed" : "not collectible") + "</div></div></div>" +
      (r.alerts.length ? '<div class="banner err">' + esc(r.alerts.join(" · ")) + "</div>" : "") +
      "<h4>Evidence trail</h4>" + steps +
      '<h4>Exception report details</h4><dl class="kv">' + kv("Station", esc(x.name || "") + " · " + esc(x.station)) + kv("Plate number", esc(x.plate || "N/A")) + kv("Pump amount", P(x.pump)) + kv("Liters dispensed", x.liters == null ? "N/A" : N(x.liters, 3)) + kv("Computed discount", P(x.discount)) + kv("Amount paid (customer)", P(x.amountPaid)) + kv("Remaining subsidy", x.remaining == null ? "N/A" : P(x.remaining)) + kv("Transaction time", esc(x.time || "N/A")) + kv("Batch number", "N/A (not in report)") + kv("Reason", esc(x.remarks || "N/A")) + "</dl>" +
      (canEdit ? '<h4>Manual actions</h4><div class="row" style="gap:8px;flex-wrap:wrap">' + (isAdmin ? '<button class="btn sm" id="exd-pay">Record payment…</button>' : "") + '<button class="btn sm" id="exd-proc">Set processing status…</button>' + ((x.manual || {}).pay && isAdmin ? '<button class="btn sm ghost" id="exd-unpay">Remove recorded payment</button>' : "") + ((x.manual || {}).proc ? '<button class="btn sm ghost" id="exd-unproc">Back to automatic processing status</button>' : "") + '<button class="btn sm" id="exd-fu">Add follow-up</button></div><div class="xs muted" style="margin-top:4px">Each needs a reason and is kept in the history. Automatic updates never overwrite a manual decision.' + (isAdmin ? "" : " Recording a payment is limited to System Administrators (it needs the bank credit).") + "</div>" : "") +
      "<h4>Follow-ups</h4>" + (fus.length ? '<table class="t"><thead><tr><th>Date</th><th>Contact</th><th>Remarks / response</th><th>Next</th><th>Status</th></tr></thead><tbody>' + fus.map((f) => '<tr><td class="small">' + esc(f.date) + '</td><td class="small">' + esc(f.contact || "") + '</td><td class="small">' + esc([f.remarks, f.response].filter(Boolean).join(" — ")) + '</td><td class="small">' + esc(f.next || "") + "</td><td>" + esc(f.status) + "</td></tr>").join("") + "</tbody></table>" : '<div class="small muted">No follow-up recorded yet.</div>') +
      '<h4>Status history</h4><table class="t"><thead><tr><th>When</th><th>Change</th><th>Source</th><th>By</th></tr></thead><tbody>' + (x.hist || []).slice().reverse().map((h) => '<tr><td class="xs" style="white-space:nowrap">' + esc(String(h.ts || "").slice(0, 16).replace("T", " ")) + '</td><td class="small">' + esc(h.change) + '</td><td class="small">' + esc(h.source || "") + '</td><td class="small">' + esc(h.by || "") + "</td></tr>").join("") + "</tbody></table>" +
      '</div><div class="mf"><button class="btn" data-close>Close</button></div>', { wide: true });
    const b = (id, fn) => { const e = $(id, mdl.el); if (e) e.addEventListener("click", () => { mdl.close(); fn(); }); };
    b("#exd-fu", () => excFollowForm(null, [x.id], excRows()));
    b("#exd-proc", () => {
      const m2 = modal('<div class="mh"><h3>Set processing status</h3></div><div class="mb"><label class="small muted">Status</label><select id="ep-s" style="width:100%">' + PROC.filter((p) => p !== "For Review").map((p) => "<option" + (p === r.proc ? " selected" : "") + ">" + p + "</option>").join("") + '</select><label class="small muted" style="margin-top:8px;display:block">Reason / source (required)</label><textarea id="ep-r" placeholder="e.g. LandBank email of Dec 10 confirming validation"></textarea></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="ep-ok">Save</button></div>');
      $("#ep-ok", m2.el).addEventListener("click", async () => {
        const st = $("#ep-s", m2.el).value, why = $("#ep-r", m2.el).value.trim(); if (!why) return toast("Please enter a reason.", "err");
        if (!(await excSave(x, { manual: Object.assign({}, x.manual, { proc: st, procReason: why, procBy: me, procTs: nowIso() }) }, { change: "Processing → " + st + " (manual)", source: why }))) return;
        await audit("EXCEPTION_STATUS", stName(x.station) + " invoice " + (x.inv || x.ref) + ": processing set to " + st + " — " + why, x.id); m2.close(); toast("Saved.", "ok"); render();
      });
    });
    b("#exd-unproc", async () => { const ok = await confirmBox("Back to automatic processing status?", "<p>The status will follow the exception reports and LandBank reports again.</p>", "Confirm", { reason: "Reason" }); if (!ok) return; const mm = Object.assign({}, x.manual); delete mm.proc; delete mm.procReason; delete mm.procBy; delete mm.procTs; if (await excSave(x, { manual: mm }, { change: "Processing back to automatic", source: ok.reason })) { await audit("EXCEPTION_STATUS", stName(x.station) + " invoice " + (x.inv || x.ref) + ": processing back to automatic — " + ok.reason, x.id); render(); } });
    b("#exd-pay", () => {
      const m2 = modal('<div class="mh"><h3>Record payment</h3></div><div class="mb"><p class="small muted">Only with reliable evidence: a bank credit you can point to, or a verified reimbursement record. Being validated is not payment.</p><label class="small muted">Payment</label><select id="pp-s" style="width:100%"><option>Fully Paid</option><option>Partially Paid</option></select><div class="grid g3" style="margin-top:8px"><div><label class="small muted">Amount paid</label><input type="number" step="0.01" id="pp-a" value="' + x.discount + '" style="width:100%"></div><div><label class="small muted">Date paid</label><input type="date" id="pp-d" value="' + todayIso() + '" style="width:100%"></div><div><label class="small muted">Bank credit reference</label><input type="text" id="pp-ref" placeholder="e.g. Credit Dec 4 09:15 ₱1,250.10" style="width:100%"></div></div><label class="small muted" style="margin-top:8px;display:block">Reason / evidence (required)</label><textarea id="pp-r"></textarea></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="pp-ok">Save</button></div>');
      $("#pp-ok", m2.el).addEventListener("click", async () => {
        const st = $("#pp-s", m2.el).value, amt = R.r2(+$("#pp-a", m2.el).value || 0), dt = $("#pp-d", m2.el).value, ref = $("#pp-ref", m2.el).value.trim(), why = $("#pp-r", m2.el).value.trim();
        if (!ref || !why) return toast("Enter the bank credit reference and the reason.", "err");
        if (!(amt > 0) || amt > x.discount + 0.004) return toast("Amount must be between ₱0.01 and " + P(x.discount) + ".", "err");
        const pay = st === "Fully Paid" || cts(amt) === cts(x.discount) ? "Fully Paid" : "Partially Paid";
        if (!(await excSave(x, { manual: Object.assign({}, x.manual, { pay, paidAmount: amt, paidDate: dt, paidRef: ref, payReason: why, payBy: me, payTs: nowIso() }) }, { change: "Payment → " + pay + " " + P(amt) + " (manual, " + ref + ")", source: why }))) return;
        await audit("EXCEPTION_PAYMENT", stName(x.station) + " invoice " + (x.inv || x.ref) + ": " + pay + " " + P(amt) + " on " + dt + " (" + ref + ") — " + why, x.id); m2.close(); toast("Payment recorded.", "ok"); render();
      });
    });
    b("#exd-unpay", async () => { const ok = await confirmBox("Remove the recorded payment?", "<p>Payment status will follow the bank statement again. The record stays in the history.</p>", "Remove", { reason: "Reason" }); if (!ok) return; const mm = Object.assign({}, x.manual); ["pay", "paidAmount", "paidDate", "paidRef", "payReason", "payBy", "payTs"].forEach((k) => delete mm[k]); if (await excSave(x, { manual: mm }, { change: "Recorded payment removed", source: ok.reason })) { await audit("EXCEPTION_PAYMENT", stName(x.station) + " invoice " + (x.inv || x.ref) + ": recorded payment removed — " + ok.reason, x.id); render(); } });
  }
  function excFollowForm(f, ids, all) {
    const me = S.profile ? S.profile.full_name || S.profile.email : S.me.name;
    const open = all.filter((r) => r.balance > 0.004 && (!S.filter.station || r.x.station === S.filter.station)).sort((a, b) => a.x.station.localeCompare(b.x.station) || a.x.date.localeCompare(b.x.date));
    const chosen = new Set(ids);
    const listRows = Array.from(new Map(open.concat(all.filter((r) => chosen.has(r.x.id))).map((r) => [r.x.id, r])).values());
    const amt = () => R.r2(listRows.filter((r) => chosen.has(r.x.id)).reduce((a, r) => a + (r.collectible ? r.balance : 0), 0));
    const v = f || { date: todayIso(), contact: "", remarks: "", response: "", next: "", person: me, status: "Follow-up sent" };
    const m = modal('<div class="mh"><h3>' + (f ? "Update follow-up" : "Record follow-up") + '</h3></div><div class="mb">' +
      '<div class="grid g3"><div><label class="small muted">Date of follow-up</label><input type="date" id="fu-d" value="' + esc(v.date) + '" style="width:100%"></div><div><label class="small muted">Status</label><select id="fu-s" style="width:100%">' + FU_STATUS.slice(1).map((s) => "<option" + (s === v.status ? " selected" : "") + ">" + s + "</option>").join("") + '</select></div><div><label class="small muted">Next follow-up</label><input type="date" id="fu-n" value="' + esc(v.next || "") + '" style="width:100%"></div></div>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="small muted">LandBank contact / department</label><input type="text" id="fu-c" value="' + esc(v.contact || "") + '" style="width:100%"></div><div><label class="small muted">Person responsible</label><input type="text" id="fu-p" value="' + esc(v.person || "") + '" style="width:100%"></div></div>' +
      '<label class="small muted" style="display:block;margin-top:8px">Follow-up remarks</label><textarea id="fu-r">' + esc(v.remarks || "") + '</textarea><label class="small muted" style="display:block;margin-top:8px">Latest response from LandBank</label><textarea id="fu-x">' + esc(v.response || "") + "</textarea>" +
      '<div class="row" style="margin-top:10px;gap:8px"><b>Transactions covered</b> <span class="small muted" id="fu-amt"></span></div><div class="tbl-wrap" style="max-height:30vh;margin-top:4px"><table class="t"><tbody>' +
      listRows.map((r) => '<tr><td><input type="checkbox" data-fux="' + esc(r.x.id) + '"' + (chosen.has(r.x.id) ? " checked" : "") + '></td><td class="small">' + esc(stName(r.x.station)) + '</td><td class="small">' + esc(r.x.date) + "</td><td>" + esc(r.x.inv || r.x.ref) + '</td><td class="n">' + P(r.balance) + '</td><td class="small">' + esc(r.fuStatus) + "</td></tr>").join("") +
      '</tbody></table></div></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="fu-ok">Save</button></div>', { wide: true });
    const upd = () => { $("#fu-amt", m.el).textContent = chosen.size + " selected · " + P(amt()); };
    $$("[data-fux]", m.el).forEach((cb) => cb.addEventListener("change", () => { if (cb.checked) chosen.add(cb.dataset.fux); else chosen.delete(cb.dataset.fux); upd(); }));
    upd();
    $("#fu-ok", m.el).addEventListener("click", async () => {
      if (!chosen.size) return toast("Select at least one transaction.", "err");
      const doc = { kind: "followup", date: $("#fu-d", m.el).value, status: $("#fu-s", m.el).value, next: $("#fu-n", m.el).value, contact: $("#fu-c", m.el).value.trim(), person: $("#fu-p", m.el).value.trim(), remarks: $("#fu-r", m.el).value.trim(), response: $("#fu-x", m.el).value.trim(), items: Array.from(chosen), amount: amt(), by: me, ts: nowIso() };
      if (!doc.date) return toast("Enter the follow-up date.", "err");
      const id = f ? f.id : "fu_" + uid();
      if (f) doc.prev = (f.prev || []).concat([{ date: f.date, status: f.status, response: f.response, remarks: f.remarks, next: f.next, by: f.by, ts: f.ts }]);
      if (!(await put("exceptions", id, clean(doc)))) return;
      const ex = excAll().find((x) => x.id === id); if (ex) Object.assign(ex, doc); else S.bank.exceptions.push(Object.assign({ id }, doc));
      await audit("EXCEPTION_FOLLOWUP", (f ? "Updated" : "Recorded") + " LandBank follow-up " + doc.date + " (" + doc.status + ") for " + doc.items.length + " transaction(s), " + P(doc.amount) + (doc.contact ? " — " + doc.contact : ""), id);
      m.close(); S.exc && S.exc.sel && S.exc.sel.clear(); toast("Follow-up saved.", "ok"); render();
    });
  }
  async function excExport(rows) {
    const H = ["Site", "Station code", "Transaction date", "Time", "Invoice", "LBP reference", "Batch number", "Plate", "Amount (computed discount)", "Reason / remark", "First uploaded in", "Report uploaded", "LandBank daily report", "LandBank report day", "Matched by", "Processing status", "Why", "Payment status", "Payment evidence", "Bank credit", "Date paid", "Paid amount", "Remaining balance", "Age (days)", "Aging", "Follow-up status", "Alerts"];
    const data = rows.map((r) => [stName(r.x.station), r.x.station, r.x.date, r.x.time || "", r.x.inv || "N/A", r.x.ref || "N/A", "N/A", r.x.plate || "", r.x.discount, r.x.remarks || "", r.x.firstFile || "", String(r.x.firstSeen || "").slice(0, 10), r.m.lb ? r.m.lb.file : "Not found", r.m.lb ? r.m.lb.date : "", r.m.how, r.proc, r.procWhy, r.pay, r.payWhy, r.payRef, r.paidDate, r.paid, r.collectible ? r.balance : "", r.age, r.balance > 0.004 ? r.band : "", r.fuStatus, r.alerts.join("; ")]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([H].concat(data)); ws["!cols"] = H.map((h, i) => ({ wch: i === 16 || i === 18 ? 50 : Math.max(10, Math.min(28, h.length + 2)) }));
    XLSX.utils.book_append_sheet(wb, ws, "Exception monitoring");
    const s = excSummary(rows);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Figure", "Amount"], ["For Validation", s.forVal], ["Validated but Unpaid", s.validatedUnpaid], ["Actually Reimbursed", s.reimbursed], ["Total outstanding collectibles", s.outstanding], ["Partially reimbursed (balance)", s.partial], ["Overdue (over " + excOverdue() + " days)", s.overdue], ["Disapproved / rejected", s.disapproved], ["Unmatched (not in any LandBank report)", s.unmatched], ["Exception transactions", s.n], [], ["Filters", JSON.stringify({ station: S.filter.station || "all", from: S.exc.from, to: S.exc.to, processing: S.exc.proc, payment: S.exc.pay, search: S.exc.q })], ["Exported", nowIso()]]), "Summary");
    const fus = excFollows();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Date", "Status", "Transactions", "Amount", "LandBank contact", "Remarks", "Latest response", "Next follow-up", "Responsible", "Recorded by"]].concat(fus.map((f) => [f.date, f.status, (f.items || []).length, f.amount, f.contact, f.remarks, f.response, f.next, f.person, f.by]))), "Follow-ups");
    await saveFile("LandBank_Exception_Monitoring_" + todayIso() + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
    await audit("EXPORT", "Exported LandBank exception monitoring (" + rows.length + " transactions).");
  }

  /* ======================= BANK STATEMENT (System Administrator) ======================= */
  const BK = { exact: ["Matched exactly", "good"], shortConfirmed: ["Short — on exception report", "good"], shortInferred: ["Short — held items inferred", "warn"], shortBatch: ["Short — matched by LandBank batch", "warn"], manual: ["Matched by you", "good"], check: ["Matched — check (same amount twice)", "warn"], release: ["Release of held items", "good"], review: ["Needs review", "critical"], unmatched: ["Not matched", "critical"], awaiting: ["Awaiting LandBank report", "neutral"], notSubsidy: ["Not a subsidy credit", "neutral"], ignored: ["Ignored by you", "neutral"] };
  const BK_GROUPS = [["", "All"], ["matched", "Matched"], ["short", "Short (held by LandBank)"], ["review", "Needs review"], ["unmatched", "Not matched"], ["awaiting", "Awaiting report"], ["other", "Not subsidy / ignored"]];
  const bkGroup = (s) => ({ exact: "matched", manual: "matched", release: "matched", shortConfirmed: "short", shortInferred: "short", shortBatch: "short", check: "review", review: "review", unmatched: "unmatched", awaiting: "awaiting", notSubsidy: "other", ignored: "other" }[s] || "");
  const bkMatched = (r) => !!r.key && ["exact", "shortConfirmed", "shortInferred", "shortBatch", "manual"].includes(r.status);
  const stName = (code) => { const s = (S.sitesList || []).find((x) => x.code === code); return s ? s.name : stationLabel(code); };
  /** Daily LandBank report totals per station-day, with their transactions (what LandBank reimburses). */
  function bankDays() {
    const days = new Map();
    for (const it of (S.result ? S.result.items : [])) {
      if (!it.lb || it.status === ST.DUP) continue;
      const l = it.lb, k = l.station + "|" + l.date;
      let d = days.get(k); if (!d) { d = { key: k, station: l.station, date: l.date, period: l.date.slice(0, 7), amount: 0, tx: [] }; days.set(k, d); }
      d.amount += l.subsidy; d.tx.push({ invoice: l.invoice || "", ref: l.lbRef || "", amount: R.r2(l.subsidy), time: l.time || "", plate: l.plate || "" });
    }
    const out = Array.from(days.values()); out.forEach((d) => (d.amount = R.r2(d.amount))); return out.sort((a, b) => a.date.localeCompare(b.date) || a.station.localeCompare(b.station));
  }
  function bankResult() {
    const days = bankDays();
    const res = window.Bank.match(S.bank.lines, days, excForBank(), S.bank.decisions);
    res.days = days; res.dayBy = new Map(days.map((d) => [d.key, d]));
    res.posted = new Set(S.receipts.filter((r) => r.bankLine && !r.void).map((r) => r.bankLine));
    // days already recorded by hand in Receivables count as posted, so posting never pays a day twice
    res.manualKeys = new Set(S.receipts.filter((r) => r.lbKey && !r.bankLine && !r.void && !r.diffOf).map((r) => r.lbKey));
    res.isPosted = (r) => res.posted.has(r.line.id) || (!!r.key && res.manualKeys.has(r.key));
    // a credit posted under an earlier match whose day has since changed (e.g. corrected by batch matching)
    res.postedKey = new Map(); for (const x of S.receipts) if (x.bankLine && x.lbKey && !x.void && !x.diffOf) res.postedKey.set(x.bankLine, x.lbKey);
    res.repost = (r) => res.posted.has(r.line.id) && res.postedKey.has(r.line.id) && res.postedKey.get(r.line.id) !== (bkMatched(r) ? r.key : "");
    return res;
  }
  async function bulkPut(col, list) {
    if (!list.length) return true;
    if (S.store.putMany) { try { await S.store.putMany(col, list); return true; } catch (e) { storeErr(e); return false; } }
    for (const [id, obj] of list) if (!(await put(col, id, obj))) return false;
    return true;
  }
  async function readSheetRows(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let wb;
    if (window.OfficeDecrypt.isEncrypted(bytes)) {
      // LandBank locks its files with the station code: try our station codes first, then ask.
      let plain = null;
      const codes = Array.from(new Set((S.sitesList || []).map((x) => x.code).concat((S.stations || []).map((x) => x.code)).filter(Boolean)));
      for (const c of codes) { try { plain = window.OfficeDecrypt.decrypt(bytes, c); break; } catch (e) { if (e.code !== "BAD_PASSWORD") throw e; } }
      if (!plain) plain = await decryptFile(bytes, file.name);
      if (!plain) return null; wb = XLSX.read(plain, { type: "array", cellDates: false });
    }
    else if (/\.csv$/i.test(file.name)) wb = XLSX.read(new TextDecoder("utf-8").decode(bytes), { type: "string", raw: true });
    else wb = XLSX.read(bytes, { type: "array" });
    return wb.SheetNames.map((n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }));
  }
  async function uploadBankFile(file, kind) {
    try {
      toast("Reading " + file.name + "…"); await tick();
      const sheets = await readSheetRows(file); if (!sheets) return;
      if (kind === "statement") {
        let p = null; for (const aoa of sheets) { p = window.Bank.parseStatement(aoa); if (p && p.lines.length) break; }
        if (!p || !p.lines.length) return toast(file.name + ": no statement lines found. Expected columns Date, Description, Debit, Credit, Balance.", "err");
        const have = new Set(S.bank.lines.map((l) => l.id));
        const fresh = p.lines.filter((l) => !have.has(l.id)).map((l) => Object.assign({}, l, { file: file.name, uploadedAt: nowIso() }));
        if (!(await bulkPut("banklines", fresh.map((l) => [l.id, clean(Object.assign({}, l, stamp()))])))) return;
        S.bank.lines = S.bank.lines.concat(fresh);
        const ds = p.lines.map((l) => l.date).sort();
        await audit("BANK_STATEMENT_UPLOAD", file.name + ": " + p.lines.length + " lines (" + ds[0] + " to " + ds[ds.length - 1] + ") for account " + (p.account || "?") + "; " + fresh.length + " new, " + (p.lines.length - fresh.length) + " already on file (skipped).");
        toast(fresh.length + " new statement line(s) added" + (p.lines.length - fresh.length ? "; " + (p.lines.length - fresh.length) + " were already uploaded and skipped." : "."), "ok");
      }
      render();
    } catch (e) { console.error(e); toast("Could not read " + file.name + ": " + e.message, "err"); }
  }
  async function setBankDecision(line, dec) {
    const doc = clean(Object.assign({ lineId: line.id }, dec, stamp()));
    if (!(await put("bankdec", line.id, doc))) return;
    if (dec.action === "auto") delete S.bank.decisions[line.id]; else S.bank.decisions[line.id] = doc;
    const what = dec.action === "assign" ? "matched to " + dec.key.replace("|", " ") : dec.action === "auto" ? "returned to automatic matching" : dec.action === "notSubsidy" ? "marked not a subsidy credit" : "ignored";
    await audit("BANK_MATCH_SET", "Credit " + P(line.credit) + " of " + line.date + " " + line.time + " " + what + (dec.note ? " — " + dec.note : ""), line.id);
    render();
  }
  function bankChoose(r, res) {
    const l = r.line;
    const cands = res.days.filter((d) => { const lag = Math.round((Date.parse(l.date) - Date.parse(d.date)) / 86400000); const owner = res.dayStatus[d.key]; return lag >= 0 && lag <= 90 && (!owner || owner.lineId === l.id); })
      .map((d) => ({ d, diff: R.r2(d.amount - l.credit) })).sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff)).slice(0, 40);
    const m = modal('<div class="mh"><h3>Match credit ' + P(l.credit) + " of " + esc(l.date) + " " + esc(l.time) + '</h3></div><div class="mb"><p class="small muted">Daily LandBank reports not yet matched to another credit, up to 90 days before this credit, closest amount first.</p><div class="tbl-wrap" style="max-height:46vh"><table class="t"><thead><tr><th></th><th>Report day</th><th>Station</th><th class="n">Report total</th><th class="n">Short</th></tr></thead><tbody>' +
      (cands.length ? cands.map((c, i) => '<tr><td><input type="radio" name="bkc" value="' + esc(c.d.key) + '"' + ((r.key || r.suggest) === c.d.key ? " checked" : "") + '></td><td>' + esc(c.d.date) + "</td><td>" + esc(stName(c.d.station)) + '</td><td class="n">' + P(c.d.amount) + '</td><td class="n">' + (c.diff ? P(c.diff) : "—") + "</td></tr>").join("") : '<tr><td colspan="5"><div class="empty small">No unmatched daily reports in that window. Upload the missing LandBank report first.</div></td></tr>') +
      '</tbody></table></div><div class="form"><label>Note (required when short)</label><input type="text" id="bkc-note" placeholder="e.g. LandBank held 4 transactions for validation"></div></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn" id="bkc-ns">Not a subsidy credit</button><button class="btn primary" id="bkc-ok">Save match</button></div>', { wide: true });
    $("#bkc-ok", m.el).addEventListener("click", async () => {
      const sel = $('input[name="bkc"]:checked', m.el); if (!sel) return toast("Choose the report day this credit pays.", "err");
      const d = res.dayBy.get(sel.value), note = $("#bkc-note", m.el).value.trim();
      if (Math.abs(d.amount - l.credit) > 0.004 && !note) return toast("Add a note explaining the shortfall.", "err");
      m.close(); await setBankDecision(l, { action: "assign", key: sel.value, note });
    });
    $("#bkc-ns", m.el).addEventListener("click", async () => { m.close(); await setBankDecision(l, { action: "notSubsidy", note: $("#bkc-note", m.el).value.trim() }); });
  }
  async function undoWrongPostings(res) {
    const list = res.credits.filter(res.repost);
    const lines = list.map((r) => "<li>" + esc(r.line.date + " " + r.line.time.slice(0, 5)) + " · " + P(r.line.credit) + ": posted to <b>" + esc(stName(res.postedKey.get(r.line.id).split("|")[0]) + " " + res.postedKey.get(r.line.id).split("|")[1]) + "</b>, now matches <b>" + (bkMatched(r) ? esc(stName(r.key.split("|")[0]) + " " + r.key.split("|")[1]) : "no report yet") + "</b></li>").join("");
    const ok = await confirmBox("Undo " + list.length + " wrong posting(s)?", "<p>These postings will be voided in Receivables (kept in history, not deleted):</p><ul style=\"padding-left:18px\">" + lines + "</ul><p>Afterwards, press <b>Post to Receivables</b> to record them under the correct day.</p>", "Undo postings");
    if (!ok) return;
    const ids = new Set(list.map((r) => r.line.id)), now = nowIso();
    for (const x of S.receipts) {
      if (!x.bankLine || x.void || !ids.has(x.bankLine)) continue;
      Object.assign(x, { void: true, voidReason: "Re-matched by LandBank batch timing" + (ok.reason ? ": " + ok.reason : ""), voidTs: now, voidBy: S.me.id || S.me.name || "" });
      const save = Object.assign({}, x); delete save.id; delete save._k;
      if (!(await put("receipts", x.id, clean(save)))) return;
    }
    await audit("BANK_REPOST_UNDO", "Voided postings of " + list.length + " bank credit(s) that now match a different report day (LandBank batch matching).");
    toast(list.length + " posting(s) undone. Press Post to Receivables to record them under the correct day.", "ok"); render();
  }
  async function postBankMatches(res) {
    const todo = res.credits.filter((r) => (bkMatched(r) || r.status === "release") && !res.isPosted(r));
    if (!todo.length) return toast("Nothing new to post.");
    const tot = R.r2(todo.reduce((a, r) => a + r.line.credit, 0));
    const ok = await confirmBox("Post " + todo.length + " matched credit(s) to Receivables?", "<p>Each credit is recorded as a bank payment of its daily LandBank report (" + P(tot) + " in all). Short payments are recorded as a difference, listing the transactions LandBank held. You can undo any of them later under Receivables → Bank payments.</p>", "Post to Receivables");
    if (!ok) return;
    const list = [];
    for (const r of todo) {
      const l = r.line, batch = "bk_" + l.id;
      const base = (extra) => clean(Object.assign({ ref: "", dateReceived: l.date, batch, bankLine: l.id, remarks: "Bank statement " + l.date + " " + l.time + (l.desc ? " · " + l.desc : "") }, extra, stamp()));
      if (r.status === "release") { list.push([uid(), base({ station: r.station, period: (r.held[0] && r.held[0].date || l.date).slice(0, 7), amount: l.credit, remarks: "Release of held transactions: " + r.held.map((h) => (h.invoice || h.ref) + " " + P(h.amount)).join(", ") })]); continue; }
      const d = res.dayBy.get(r.key);
      list.push([uid(), base({ station: d.station, period: d.period, amount: d.amount, lbKey: d.key, lbDate: d.date, override: r.short ? "Short " + P(r.short) : "" })]);
      if (r.short > 0.004) list.push([uid(), base({ station: d.station, period: d.period, amount: -R.r2(r.short), diffOf: batch, remarks: "Held by LandBank (" + (r.heldSource === "exception" ? "exception report" : r.heldSource === "inferred" ? "inferred from amounts" : r.heldSource === "batch" ? "matched by LandBank batch; transactions not identified" : "per your note") + "): " + (r.held.length ? r.held.map((h) => (h.invoice || "(no invoice)") + " " + P(h.amount)).join(", ") : (S.bank.decisions[l.id] || {}).note || "unexplained") })]);
    }
    for (let i = 0; i < list.length; i += 200) { if (!(await bulkPut("receipts", list.slice(i, i + 200)))) return; }
    for (const [id, doc] of list) S.receipts.push(Object.assign({ id }, doc));
    await audit("BANK_POSTED", "Posted " + todo.length + " bank statement credit(s), " + P(tot) + ", to Receivables as bank payments.");
    toast(todo.length + " credit(s) posted to Receivables.", "ok"); render();
  }
  function vBank(el) {
    if (!window.Bank) { el.innerHTML = '<div class="banner err">Bank matching module did not load.</div>'; return; }
    const res = bankResult(), F = S.bank.f || (S.bank.f = { g: "", q: "", page: 0 });
    const cs = res.credits.filter((r) => !S.filter.station || (r.key ? r.key.split("|")[0] : r.station || r.suggest && r.suggest.split("|")[0]) === S.filter.station || !r.key && !r.station && !r.suggest);
    const cnt = (g) => cs.filter((r) => bkGroup(r.status) === g).length, amt = (g) => R.r2(cs.filter((r) => bkGroup(r.status) === g).reduce((a, r) => a + r.line.credit, 0));
    const breaks = window.Bank.balanceBreaks(S.bank.lines);
    const unposted = res.credits.filter((r) => (bkMatched(r) || r.status === "release") && !res.isPosted(r)).length;
    // separate filters: date range (credit date or report day), invoice, amount
    const fInv = (F.inv || "").trim().toLowerCase(), fAmt = (F.amt || "").replace(/[₱,\s]/g, "");
    const amtOk = (r) => { if (!fAmt) return true; const k = r.key || r.suggest, d = k ? res.dayBy.get(k) : null; return [r.line.credit, d && d.amount, r.short > 0.004 ? r.short : null].concat(r.held.map((h) => h.amount)).some((v) => v != null && (+v).toFixed(2).includes(fAmt)); };
    const dateOk = (r) => { if (!F.from && !F.to) return true; const k = r.key || r.suggest; const dt = F.dk === "report" ? (k ? k.split("|")[1] : "") : r.line.date; return !!dt && (!F.from || dt >= F.from) && (!F.to || dt <= F.to); };
    const invOk = (r) => !fInv || r.held.some((h) => String(h.invoice || "").toLowerCase().includes(fInv) || String(h.ref || "").toLowerCase().includes(fInv));
    const list = cs.filter((r) => (!F.g || bkGroup(r.status) === F.g) && dateOk(r) && invOk(r) && amtOk(r)).slice().reverse();
    const anyF = !!(F.from || F.to || fInv || fAmt);
    const PG = 100, pages = Math.max(1, Math.ceil(list.length / PG)); F.page = Math.min(F.page, pages - 1);
    const lastStmt = S.bank.lines.reduce((m, l) => (l.date > m ? l.date : m), "");
    const unpaidDays = res.days.filter((d) => !res.dayStatus[d.key] && (!S.filter.station || d.station === S.filter.station) && lastStmt && d.date <= lastStmtMinus(lastStmt, 10));
    const heldRows = [];
    for (const r of res.credits) if (bkMatched(r) && r.short > 0.004) { const d = res.dayBy.get(r.key); const rel = res.credits.find((x) => x.status === "release" && x.held.some((h) => r.held.some((k) => k.exceptionId && k.exceptionId === h.exceptionId))); (r.held.length ? r.held : [{ invoice: "(not itemized)", amount: r.short }]).forEach((h) => heldRows.push({ station: d.station, date: d.date, h, src: r.heldSource, credit: r.line, released: rel ? rel.line : null })); }
    const chipB = (s) => '<span class="chip ' + BK[s][1] + '">' + esc(BK[s][0]) + "</span>";
    el.innerHTML =
      '<div class="card gap16"><div class="hd"><h3>Upload</h3><span class="sub">LandBank account statement. Re-uploading the same lines is safe: duplicates are skipped.</span></div><div class="bd row" style="gap:10px;flex-wrap:wrap">' +
      '<label class="btn primary">' + ic("file") + 'Upload bank statement<input type="file" id="bk-st" accept=".xlsx,.xls,.csv" multiple class="hidden"></label>' +
      '<span class="small muted">' + N(S.bank.lines.length) + " statement lines on file" + (lastStmt ? " (to " + lastStmt + ")" : "") + " · daily LandBank reports up to " + (res.lastDay || "—") + "</span></div></div>" +
      (S.bank.lines.length ? (
      '<div class="grid g4 gap16">' +
        '<div class="card kpi"><div class="lb">Matched</div><div class="v">' + N(cnt("matched") + cnt("short")) + '</div><div class="s">' + P(R.r2(amt("matched") + amt("short"))) + " · " + N(cnt("short")) + " short-paid</div></div>" +
        '<div class="card kpi"><div class="lb">Needs review</div><div class="v">' + N(cnt("review") + cnt("unmatched")) + '</div><div class="s">' + P(R.r2(amt("review") + amt("unmatched"))) + "</div></div>" +
        '<div class="card kpi"><div class="lb">Awaiting LandBank report</div><div class="v">' + N(cnt("awaiting")) + '</div><div class="s">' + P(amt("awaiting")) + " · after " + (res.lastDay || "—") + "</div></div>" +
        '<div class="card kpi"><div class="lb">Statement balance check</div><div class="v">' + (breaks.length ? breaks.length + " gap(s)" : "OK") + '</div><div class="s">' + (breaks.length ? "Lines may be missing — upload the full statement" : "Every line follows from the one before") + "</div></div></div>" +
      (res.credits.some(res.repost) ? '<div class="banner err fx"><span><b>' + res.credits.filter(res.repost).length + " credit(s) were posted to Receivables under a day they don't pay.</b> Matching now follows LandBank's batches (credits sent together pay the same report day), which corrected them. Undo those postings, then post again.</span><span class=\"spacer\"></span><button class=\"btn sm\" id=\"bk-repost\">Undo wrong postings</button></div>" : "") +
      '<div class="card gap16"><div class="hd" style="flex-wrap:wrap;gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;width:100%"><label class="small muted">Date <select id="bk-dk"><option value="credit"' + (F.dk !== "report" ? " selected" : "") + '>Credit date</option><option value="report"' + (F.dk === "report" ? " selected" : "") + '>Report day</option></select> <input type="date" id="bk-from" value="' + esc(F.from || "") + '"> – <input type="date" id="bk-to" value="' + esc(F.to || "") + '"></label>' +
        '<input type="search" id="bk-inv" placeholder="Invoice no." value="' + esc(F.inv || "") + '" style="width:150px"><input type="search" id="bk-amt" placeholder="Amount (₱)" inputmode="decimal" value="' + esc(F.amt || "") + '" style="width:140px">' +
        (anyF ? '<button class="btn sm ghost" id="bk-clr">Clear</button><span class="small muted">' + N(list.length) + " credit(s) found</span>" : "") + '</div><div class="tabs" style="margin:0">' + BK_GROUPS.map(([g, t]) => '<button data-bg="' + g + '" class="' + (F.g === g ? "on" : "") + '">' + esc(t) + (g ? " (" + cnt(g) + ")" : "") + "</button>").join("") + '</div><span class="grow"></span>' +
        (unposted ? '<button class="btn primary" id="bk-post">Post ' + unposted + " to Receivables</button>" : '<span class="small muted">All matches posted</span>') + '<button class="btn" id="bk-xl">' + ic("dl") + "Export</button></div>" +
      '<div class="bd flush"><div class="tbl-wrap" style="max-height:62vh"><table class="t"><thead><tr><th>Credit date</th><th class="n">Credit</th><th>Result</th><th>Station</th><th>Report day</th><th class="n">Report total</th><th class="n">Short</th><th>Held transactions / note</th><th></th></tr></thead><tbody>' +
      (list.length ? list.slice(F.page * PG, F.page * PG + PG).map((r) => {
        const k = r.key || r.suggest || "", d = k ? res.dayBy.get(k) : null, posted = res.isPosted(r), byHand = posted && !res.posted.has(r.line.id);
        const note = r.status === "release" ? (r.held.length > 4 ? "Pays back " + r.held.length + " held transactions of " + stName(r.station) + " (" + (r.held[0].date || "") + " to " + (r.held[r.held.length - 1].date || "") + "): " + r.held.slice(0, 3).map((h) => (h.invoice || h.ref) + " " + P(h.amount)).join(", ") + " …" : "Pays held: " + r.held.map((h) => (h.invoice || h.ref) + " " + P(h.amount)).join(", ")) : r.held.length ? r.held.map((h) => (h.invoice || "(no invoice)") + " " + P(h.amount)).join(", ") + " · inferred from amounts" : r.status === "review" ? "Suggested: " + (d ? stName(d.station) + " " + d.date : "") + (r.alternatives ? " (" + r.alternatives + " other possible)" : "") : r.status === "awaiting" ? "Pays a day after the latest uploaded LandBank report" : r.status === "unmatched" ? (r.batchDay && r.missing && r.missing.length ? "Paid in the same LandBank batch as the other stations' " + r.batchDay + " — no LandBank report uploaded for " + r.missing.map(stName).join(", ") + " " + r.batchDay : "No daily LandBank report fits — is a report missing?") : r.status === "shortBatch" ? "Same LandBank batch as the other stations' " + (r.batchDay || "") + " payments; held transactions not identified — upload the Exception Batch Report to confirm" : r.status === "notSubsidy" || r.status === "ignored" ? esc(r.line.desc) : (S.bank.decisions[r.line.id] || {}).note || "";
        return '<tr><td class="small" style="white-space:nowrap">' + esc(r.line.date) + " " + esc(r.line.time.slice(0, 5)) + '</td><td class="n">' + P(r.line.credit) + "</td><td>" + chipB(r.status) + (posted ? (res.repost(r) ? ' <span class="chip warn" title="Posted to Receivables under ' + esc(res.postedKey.get(r.line.id)) + ', but it now matches a different day">posted to ' + esc(stName(res.postedKey.get(r.line.id).split("|")[0]) + " " + res.postedKey.get(r.line.id).split("|")[1]) + " · needs re-posting</span>" : ' <span class="tag" title="' + (byHand ? "This report day was already recorded by hand in Receivables" : "Recorded in Receivables") + '">' + (byHand ? "recorded by hand" : "posted") + "</span>") : "") + '</td><td class="small">' + (d ? esc(stName(d.station)) : r.station ? esc(stName(r.station)) : "") + '</td><td style="white-space:nowrap">' + (d ? esc(d.date) : "") + '</td><td class="n">' + (d ? P(d.amount) : "") + '</td><td class="n">' + (r.short > 0.004 ? P(r.short) : "") + '</td><td class="small">' + esc(note) + '</td><td class="row" style="flex-wrap:nowrap">' +
          (posted ? "" : (r.status === "review" || r.status === "check" ? '<button class="btn sm primary" data-bka="' + r.line.id + '">Accept</button>' : "") + '<button class="btn sm" data-bkc="' + r.line.id + '">' + (r.key ? "Change" : "Match…") + "</button>" + (S.bank.decisions[r.line.id] ? '<button class="btn sm ghost" data-bkr="' + r.line.id + '" title="Back to automatic matching">Reset</button>' : "")) + "</td></tr>";
      }).join("") : '<tr><td colspan="9"><div class="empty small">No credits in this view.</div></td></tr>') + "</tbody></table></div>" +
      (pages > 1 ? '<div class="row" style="padding:8px 12px;gap:8px"><button class="btn sm" id="bk-prev"' + (F.page ? "" : " disabled") + ">Previous</button><span class=\"small muted\">Page " + (F.page + 1) + " of " + pages + " · " + N(list.length) + ' credits</span><button class="btn sm" id="bk-next"' + (F.page < pages - 1 ? "" : " disabled") + ">Next</button></div>" : "") + "</div></div>" +
      '<div class="grid g2 gap16"><div class="card"><div class="hd"><h3>Held by LandBank</h3><span class="sub">Shortfalls traced to transactions</span></div><div class="bd flush"><div class="tbl-wrap" style="max-height:40vh"><table class="t"><thead><tr><th>Report day</th><th>Station</th><th>Invoice</th><th class="n">Subsidy</th><th>Source</th><th>Status</th></tr></thead><tbody>' +
        (heldRows.length ? heldRows.slice().reverse().map((x) => "<tr><td>" + esc(x.date) + '</td><td class="small">' + esc(stName(x.station)) + "</td><td>" + esc(x.h.invoice || "") + '</td><td class="n">' + P(x.h.amount) + '</td><td class="small">' + (x.src === "inferred" ? "Inferred from amounts" : "Your note") + '</td><td class="small">' + (x.released ? "Released " + esc(x.released.date) : "Outstanding") + "</td></tr>").join("") : '<tr><td colspan="6"><div class="empty small">No short payments.</div></td></tr>') + "</tbody></table></div></div></div>" +
      '<div class="card"><div class="hd"><h3>Daily reports not yet paid</h3><span class="sub">At least 10 days before the latest statement line</span></div><div class="bd flush"><div class="tbl-wrap" style="max-height:40vh"><table class="t"><thead><tr><th>Report day</th><th>Station</th><th class="n">Report total</th></tr></thead><tbody>' +
        (unpaidDays.length ? unpaidDays.map((d) => "<tr><td>" + esc(d.date) + '</td><td class="small">' + esc(stName(d.station)) + '</td><td class="n">' + P(d.amount) + "</td></tr>").join("") : '<tr><td colspan="3"><div class="empty small">Every daily report in that period has a matching credit.</div></td></tr>') + "</tbody></table></div></div></div></div>"
      ) : '<div class="card gap16"><div class="bd"><div class="empty">Upload a LandBank account statement to match its credits to the daily LandBank reports.</div></div></div>');
    $("#bk-st", el).addEventListener("change", async (e) => { for (const f of Array.from(e.target.files)) await uploadBankFile(f, "statement"); });
    if (!S.bank.lines.length) return;
    let t; [["#bk-inv", "inv"], ["#bk-amt", "amt"]].forEach(([id, k]) => $(id, el).addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { F[k] = e.target.value; F.page = 0; render(); const i = $(id); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); }));
    [["#bk-from", "from"], ["#bk-to", "to"], ["#bk-dk", "dk"]].forEach(([id, k]) => $(id, el).addEventListener("change", (e) => { F[k] = e.target.value; F.page = 0; render(); }));
    const clr = $("#bk-clr", el); if (clr) clr.addEventListener("click", () => { Object.assign(F, { from: "", to: "", inv: "", amt: "", page: 0 }); render(); });
    $$("[data-bg]", el).forEach((b) => b.addEventListener("click", () => { F.g = b.dataset.bg; F.page = 0; render(); }));
    const byId = (id) => res.credits.find((r) => r.line.id === id);
    $$("[data-bka]", el).forEach((b) => b.addEventListener("click", () => { const r = byId(b.dataset.bka); if (r.status === "check") setBankDecision(r.line, { action: "assign", key: r.key, note: "Confirmed by administrator" }); else bankChoose(r, res); }));
    $$("[data-bkc]", el).forEach((b) => b.addEventListener("click", () => bankChoose(byId(b.dataset.bkc), res)));
    $$("[data-bkr]", el).forEach((b) => b.addEventListener("click", () => setBankDecision(byId(b.dataset.bkr).line, { action: "auto" })));
    const pb = $("#bk-post", el); if (pb) pb.addEventListener("click", () => postBankMatches(res));
    const rp = $("#bk-repost", el); if (rp) rp.addEventListener("click", () => undoWrongPostings(res));
    const pv = $("#bk-prev", el); if (pv) pv.addEventListener("click", () => { F.page--; render(); });
    const nx = $("#bk-next", el); if (nx) nx.addEventListener("click", () => { F.page++; render(); });
    $("#bk-xl", el).addEventListener("click", async () => {
      const wb = XLSX.utils.book_new();
      const rows = res.credits.map((r) => { const d = r.key || r.suggest ? res.dayBy.get(r.key || r.suggest) : null; return [r.line.date + " " + r.line.time, r.line.credit, BK[r.status][0], d ? stName(d.station) : r.station || "", d ? d.station : "", d ? d.date : "", d ? d.amount : "", r.short > 0.004 ? r.short : "", r.held.map((h) => (h.invoice || h.ref) + " " + h.amount).join("; "), r.heldSource || "", res.isPosted(r) ? "Yes" : "", r.line.desc]; });
      const ws1 = XLSX.utils.aoa_to_sheet([["Credit date/time", "Credit", "Result", "Station", "Station code", "Report day", "Report total", "Short", "Held transactions", "Held source", "Posted", "Description"]].concat(rows)); ws1["!cols"] = [{ wch: 19 }, { wch: 12 }, { wch: 30 }, { wch: 18 }, { wch: 10 }, { wch: 11 }, { wch: 12 }, { wch: 10 }, { wch: 50 }, { wch: 10 }, { wch: 7 }, { wch: 26 }];
      XLSX.utils.book_append_sheet(wb, ws1, "Bank credits");
      const ws2 = XLSX.utils.aoa_to_sheet([["Report day", "Station", "Invoice", "LBP reference", "Subsidy", "Source", "Credit date", "Credit", "Status"]].concat(heldRows.map((x) => [x.date, stName(x.station), x.h.invoice || "", x.h.ref || "", x.h.amount, x.src, x.credit.date, x.credit.credit, x.released ? "Released " + x.released.date : "Outstanding"])));
      XLSX.utils.book_append_sheet(wb, ws2, "Held by LandBank");
      const ws3 = XLSX.utils.aoa_to_sheet([["Report day", "Station", "Station code", "Report total", "Payment"]].concat(res.days.map((d) => { const s = res.dayStatus[d.key]; return [d.date, stName(d.station), d.station, d.amount, s ? BK[s.status][0] + " " + s.date + (s.short ? " (short " + s.short + ")" : "") : "No credit found"]; })));
      XLSX.utils.book_append_sheet(wb, ws3, "Daily reports");
      await saveFile("Bank_Statement_Match_" + new Date().toISOString().slice(0, 10) + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
      await audit("EXPORT", "Exported bank statement matching to Excel.");
    });
  }
  function lastStmtMinus(d, n) { const t = new Date(Date.parse(d + "T00:00:00Z") - n * 86400000); return t.toISOString().slice(0, 10); }

  /* ======================= secure cloud: account, users, import ======================= */
  /** Re-check the signed-in account every 2 minutes and on focus: deactivation or a role/site change ends the session view. */
  function watchAccount() {
    let last = 0;
    const check = async () => {
      if (Date.now() - last < 20000) return; last = Date.now();
      try {
        const r = await window.Auth.rest("profiles?id=eq." + encodeURIComponent(S.profile.id) + "&select=active,role,site,tabs");
        const p = r.data && r.data[0];
        const changed = !p || !p.active || p.role !== S.profile.role || p.site !== S.profile.site || JSON.stringify(p.tabs || []) !== JSON.stringify(S.profile.tabs || []);
        if (changed) {
          document.body.innerHTML = '<div class="auth-wrap"><div class="auth-card"><h2>Your access has changed</h2><p>' + (!p || !p.active ? "Your account has been deactivated." : "An administrator changed your role, site or tab access.") + '</p><button class="btn primary" style="width:100%" onclick="location.reload()">Continue</button></div></div>';
          if (!p || !p.active) await window.Auth.signOut(true);
        }
      } catch (e) { if (e.code === "signed_out") location.reload(); }
    };
    setInterval(check, 120000);
    window.addEventListener("focus", check);
  }
  function changePasswordDialog() {
    const m = modal('<div class="mh"><h3>Change password</h3></div><div class="mb"><div class="form"><label>New password</label><input type="password" id="pw1" autocomplete="new-password"><label>Confirm</label><input type="password" id="pw2" autocomplete="new-password"></div><p class="small muted">At least 10 characters, with letters and numbers.</p></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="pw-ok">Save</button></div>');
    $("#pw-ok", m.el).addEventListener("click", async () => {
      const a = $("#pw1", m.el).value, b = $("#pw2", m.el).value;
      if (a.length < 10 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) return toast("Use at least 10 characters with letters and numbers.", "err");
      if (a !== b) return toast("The two passwords don't match.", "err");
      try { await window.Auth.changePassword(a); m.close(); toast("Password changed.", "ok"); } catch (e) { toast("Could not change password: " + e.message, "err"); }
    });
  }
  /** Import a backup downloaded from a browser copy of the app into the secure database, tagging each record's site. */
  async function importToCloud(j) {
    const D = j.data || {};
    const status = (t) => toast(t);
    for (const s of D.stations || []) if (!S.stations.some((x) => x.code === s.code)) S.stations.push({ id: s.id, code: s.code, siteNumber: s.siteNumber, name: s.name || "" });
    for (const m of D.mappings || []) if (!S.mappings[m.id]) S.mappings[m.id] = m.map;
    const rowsBy = {}; for (const c of D.chunks || []) (rowsBy[c.fileId] = rowsBy[c.fileId] || []).push(...(c.rows || []));
    for (const f of D.files || []) S.fileSite[f.id] = fileStation(f, rowsBy[f.id]) || "unassigned";
    const strip = (d) => { const x = Object.assign({}, d); const id = x.id; delete x.id; delete x._k; delete x._site; return [id, x]; };
    const phase1 = ["stations", "settings", "mappings", "files", "chunks"];
    for (const c of phase1) if ((D[c] || []).length) { status("Importing " + c + " (" + D[c].length + ")…"); await S.store.putMany(c, D[c].map(strip)); }
    await loadAll(); recompute();
    for (const c of ["matches", "unmatches", "notes", "resolved", "receipts", "approvals", "finals", "banklines", "exceptions", "bankdec"]) if ((D[c] || []).length) { status("Importing " + c + " (" + D[c].length + ")…"); await S.store.putMany(c, D[c].map(strip)); }
    if ((D.audit || []).length) {
      status("Importing " + D.audit.length + " audit entries…");
      await S.store.putMany("audit", D.audit.map((a) => ({ action: a.action, details: "[Imported from browser backup — originally " + (a.ts || "?") + " by " + (a.userName || a.userId || "unknown") + "] " + (a.details || ""), ref: a.ref || "" })));
    }
    const un = Object.values(S.fileSite).filter((v) => v === "unassigned").length;
    if (un) toast(un + " imported file(s) have no identifiable station yet — link stations in Settings → Stations, then reload to assign them.", "err");
  }

  function vUsers(el) {
    if (!S.profile || !S.isAdmin) { el.innerHTML = '<div class="banner err">Administrators only.</div>'; return; }
    el.innerHTML = '<div class="card"><div class="bd"><div class="loading" style="min-height:120px"><div class="spin"></div><div>Loading users…</div></div></div></div>';
    window.Auth.admin("list").then((d) => { S.um = Object.assign({ q: "", role: "", site: "", status: "" }, S.um || {}); S.umData = d; drawUsers(el); })
      .catch((e) => { el.innerHTML = '<div class="banner err">Could not load users: ' + esc(e.message) + "</div>"; });
  }
  function userStatus(u) { return !u.active ? "Inactive" : !u.confirmed ? "Invited" : "Active"; }
  function siteName(code) { const s = (S.umData && S.umData.sites || []).find((x) => x.code === code); return s ? s.name + " (" + s.code + ")" : code || ""; }
  function drawUsers(el) {
    const d = S.umData, F = S.um, A = window.Auth;
    const tabName = (k) => (A.TABS.find((t) => t[0] === k) || [k, k])[1];
    const list = d.users.filter((u) => (!F.q || (u.full_name + " " + u.email).toLowerCase().includes(F.q.toLowerCase())) && (!F.role || u.role === F.role) && (!F.site || u.site === F.site) && (!F.status || userStatus(u) === F.status));
    const cnt = (st) => d.users.filter((u) => userStatus(u) === st).length;
    el.innerHTML = '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="lb">Users</div><div class="v">' + d.users.length + '</div></div><div class="card kpi"><div class="lb">Active</div><div class="v">' + cnt("Active") + '</div></div><div class="card kpi"><div class="lb">Invited (not yet signed in)</div><div class="v">' + cnt("Invited") + '</div></div><div class="card kpi"><div class="lb">Inactive</div><div class="v">' + cnt("Inactive") + "</div></div></div>" +
      '<div class="card gap16"><div class="hd"><input type="search" id="um-q" placeholder="Search name or email…" value="' + esc(F.q) + '" style="width:220px">' +
      '<select id="um-role"><option value="">All roles</option>' + ["admin", "hr_admin", "site_focal"].map((r) => '<option value="' + r + '"' + (F.role === r ? " selected" : "") + ">" + A.roleLabel(r) + "</option>").join("") + "</select>" +
      '<select id="um-site"><option value="">All sites</option>' + d.sites.map((s) => '<option value="' + esc(s.code) + '"' + (F.site === s.code ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + "</select>" +
      '<select id="um-status"><option value="">Any status</option>' + ["Active", "Invited", "Inactive"].map((x) => "<option" + (F.status === x ? " selected" : "") + ">" + x + "</option>").join("") + "</select>" +
      '<span class="grow"></span><button class="btn primary" id="um-add">Add user</button></div><div class="bd flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Assigned site</th><th>Tab access</th><th>Status</th><th>Last sign-in</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map((u) => {
        const st = userStatus(u), me = u.id === S.profile.id;
        return "<tr><td><b>" + esc(u.full_name || "—") + "</b>" + (me ? ' <span class="tag">you</span>' : "") + '</td><td class="small">' + esc(u.email) + "</td><td>" + esc(A.roleLabel(u.role)) + '</td><td class="small">' + (u.role === "site_focal" ? esc(siteName(u.site)) : "All sites") + '</td><td class="small">' + (u.role !== "admin" ? esc((u.tabs || []).map(tabName).join(", ") || "None") : "All tabs") + '</td><td><span class="chip ' + (st === "Active" ? "good" : st === "Invited" ? "warn" : "neutral") + '">' + st + '</span></td><td class="small">' + (u.last_login ? fmtTs(u.last_login) : "Never") + '</td><td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-ued="' + u.id + '">Edit</button>' +
          (me ? "" : '<button class="btn sm" data-uact="' + u.id + '">' + (u.active ? "Deactivate" : "Activate") + "</button>") +
          '<button class="btn sm ghost" data-ulink="' + u.id + '">' + (st === "Invited" ? "Invite link" : "Reset link") + "</button></td></tr>";
      }).join("") : '<tr><td colspan="8"><div class="empty small">No users match.</div></td></tr>') + "</tbody></table></div></div></div>" +
      '<div class="card"><div class="hd"><h3>Sites</h3><span class="sub">LandBank station code = site key for access control</span><span class="grow"></span><button class="btn sm" id="um-site-add">Add site</button></div><div class="bd flush"><table class="t"><thead><tr><th>Code</th><th>Name</th><th>Site Report site no.</th><th>Status</th><th>Site Focals</th><th></th></tr></thead><tbody>' +
      d.sites.map((s) => "<tr><td>" + esc(s.code) + "</td><td>" + esc(s.name) + "</td><td>" + esc(s.site_number || "—") + "</td><td>" + (s.active ? "Active" : "Inactive") + '</td><td class="small">' + esc(d.users.filter((u) => u.site === s.code && u.role === "site_focal").map((u) => u.full_name || u.email).join(", ") || "—") + '</td><td><button class="btn sm" data-sed="' + esc(s.code) + '">Edit</button></td></tr>').join("") + "</tbody></table></div></div>";
    let t;
    $("#um-q", el).addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value; drawUsers(el); const i = $("#um-q", el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    [["um-role", "role"], ["um-site", "site"], ["um-status", "status"]].forEach(([id, k]) => $("#" + id, el).addEventListener("change", (e) => { F[k] = e.target.value; drawUsers(el); }));
    const reload = async () => { S.umData = await window.Auth.admin("list"); drawUsers(el); };
    $("#um-add", el).addEventListener("click", () => userForm(null, reload));
    $$("[data-ued]", el).forEach((b) => b.addEventListener("click", () => userForm(d.users.find((u) => u.id === b.dataset.ued), reload)));
    $$("[data-uact]", el).forEach((b) => b.addEventListener("click", async () => {
      const u = d.users.find((x) => x.id === b.dataset.uact);
      const ok = await confirmBox((u.active ? "Deactivate " : "Activate ") + (u.full_name || u.email) + "?", u.active ? "<p>The user is signed out of the data immediately: every request from their open session is refused, and they cannot sign in again until reactivated. Their past work and activity log stay.</p>" : "<p>The user will be able to sign in again with their existing password.</p>", u.active ? "Deactivate" : "Activate", { danger: u.active, reason: "Reason", reasonRequired: !!u.active });
      if (!ok) return;
      try { await window.Auth.admin("set_active", { id: u.id, active: !u.active, reason: ok.reason }); toast((u.active ? "Deactivated " : "Activated ") + (u.full_name || u.email) + ".", "ok"); await reload(); } catch (e) { toast(e.message, "err"); }
    }));
    $$("[data-ulink]", el).forEach((b) => b.addEventListener("click", async () => {
      const u = d.users.find((x) => x.id === b.dataset.ulink), inv = userStatus(u) === "Invited";
      try { const r = await window.Auth.admin(inv ? "invite_link" : "reset_link", { id: u.id }); linkDialog(r.link, u, inv); } catch (e) { toast(e.message, "err"); }
    }));
    const siteBtn = (s) => siteForm(s, reload);
    $("#um-site-add", el).addEventListener("click", () => siteBtn(null));
    $$("[data-sed]", el).forEach((b) => b.addEventListener("click", () => siteBtn(d.sites.find((s) => s.code === b.dataset.sed))));
  }
  function linkDialog(link, u, invite) {
    const m = modal('<div class="mh"><h3>' + (invite ? "Invitation link" : "Password reset link") + " for " + esc(u.full_name || u.email) + '</h3></div><div class="mb"><p class="small">Send this link to <b>' + esc(u.email) + "</b> by email or chat. Opening it lets them " + (invite ? "set their own password and sign in" : "choose a new password") + '. Send it straight to them and don\'t open it yourself: opening it and clicking Continue signs that browser in as them. It expires 1 hour after it is made; you can create a new one any time.</p><textarea id="lk" readonly style="width:100%;height:90px;font-family:monospace;font-size:12px">' + esc(link || "") + '</textarea></div><div class="mf"><button class="btn" data-close>Close</button><button class="btn primary" id="lk-copy">' + ic("copy") + "Copy link</button></div>", { wide: true });
    $("#lk-copy", m.el).addEventListener("click", async () => { const ta = $("#lk", m.el); ta.select(); try { await navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand("copy"); } toast("Link copied.", "ok"); });
  }
  function userForm(u, reload) {
    const A = window.Auth, d = S.umData, isNew = !u, me = u && u.id === S.profile.id;
    u = u || { full_name: "", email: "", role: "site_focal", site: "", tabs: A.FOCAL_DEFAULT_TABS.slice() };
    const m = modal('<div class="mh"><h3>' + (isNew ? "Add user" : "Edit " + esc(u.full_name || u.email)) + '</h3></div><div class="mb"><div class="form">' +
      '<label>Full name</label><input type="text" id="uf-name" value="' + esc(u.full_name) + '">' +
      '<label>Email</label><input type="email" id="uf-email" value="' + esc(u.email) + '"' + (isNew ? "" : " disabled") + ">" +
      '<label>Role</label><select id="uf-role"' + (me ? " disabled" : "") + ">" + ["site_focal", "admin", "hr_admin"].map((r) => '<option value="' + r + '"' + (u.role === r ? " selected" : "") + ">" + A.roleLabel(r) + "</option>").join("") + "</select>" +
      '<label class="uf-s">Assigned site</label><select id="uf-site" class="uf-s"><option value="">— choose —</option>' + d.sites.filter((s) => s.active || s.code === u.site).map((s) => '<option value="' + esc(s.code) + '"' + (u.site === s.code ? " selected" : "") + ">" + esc(s.name + " (" + s.code + ")") + "</option>").join("") + "</select>" +
      '<label class="uf-t">Tab access</label><div class="uf-t" id="uf-tabs">' + A.TABS.map(([k, l]) => '<label class="row small" style="gap:6px;margin:2px 0"><input type="checkbox" value="' + k + '"' + ((u.tabs || []).includes(k) ? " checked" : "") + "> " + esc(l) + "</label>").join("") + "</div>" +
      '</div><p class="small muted" id="uf-note"></p>' + (me ? '<p class="small muted">You can\'t change your own role; ask another administrator.</p>' : "") + '</div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="uf-ok">' + (isNew ? "Create & get invite link" : "Save changes") + "</button></div>");
    const sync = () => {
      const role = $("#uf-role", m.el).value, focal = role === "site_focal", hr = role === "hr_admin";
      $$(".uf-s", m.el).forEach((x) => (x.style.display = focal ? "" : "none"));
      $$(".uf-t", m.el).forEach((x) => (x.style.display = focal || hr ? "" : "none"));
      $$("#uf-tabs input", m.el).forEach((x) => { const ok = !hr || A.HR_TABS.includes(x.value); x.disabled = !ok; if (!ok) x.checked = false; });
      $("#uf-note", m.el).textContent = focal ? "A Site Focal can only see and change data for the assigned site — the database enforces this." : hr ? "An HR Administrator works in the chosen tabs across all sites (upload, reconciliation, discrepancies). No user management, settings or bank statement reconciliation." : "A System Administrator has every tab and site, including User Management, settings, receivables and the activity log.";
    };
    $("#uf-role", m.el).addEventListener("change", sync); sync();
    $("#uf-ok", m.el).addEventListener("click", async () => {
      const body = { full_name: $("#uf-name", m.el).value.trim(), role: $("#uf-role", m.el).value, site: $("#uf-site", m.el).value || null, tabs: $$("#uf-tabs input:checked", m.el).map((x) => x.value) };
      if (!body.full_name) return toast("Enter the user's name.", "err");
      if (body.role === "site_focal" && !body.site) return toast("Choose the site this focal is assigned to.", "err");
      if (body.role !== "admin" && !body.tabs.length) return toast("Give this user at least one tab.", "err");
      const btn = $("#uf-ok", m.el); btn.disabled = true;
      try {
        if (isNew) {
          body.email = $("#uf-email", m.el).value.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) { btn.disabled = false; return toast("Enter a valid email address.", "err"); }
          const r = await window.Auth.admin("create", body);
          m.close(); await reload(); linkDialog(r.link, body, true);
        } else {
          body.id = u.id; if (me) delete body.role;
          await window.Auth.admin("update", body); m.close(); toast("Saved.", "ok"); await reload();
        }
      } catch (e) { btn.disabled = false; toast(e.message, "err"); }
    });
  }
  function siteForm(s, reload) {
    const isNew = !s; s = s || { code: "", name: "", site_number: "", active: true };
    const m = modal('<div class="mh"><h3>' + (isNew ? "Add site" : "Edit site " + esc(s.code)) + '</h3></div><div class="mb"><div class="form"><label>LandBank station code</label><input type="text" id="sf-code" value="' + esc(s.code) + '"' + (isNew ? ' placeholder="e.g. 47SH006"' : " disabled") + '><label>Site name</label><input type="text" id="sf-name" value="' + esc(s.name) + '"><label>Site Report site no. (optional)</label><input type="text" id="sf-num" value="' + esc(s.site_number || "") + '"><label>Status</label><select id="sf-act"><option value="1"' + (s.active ? " selected" : "") + '>Active</option><option value="0"' + (s.active ? "" : " selected") + ">Inactive</option></select></div></div>" +
      '<div class="mf"><button class="btn" data-close>Cancel</button><button class="btn primary" id="sf-ok">Save</button></div>');
    $("#sf-ok", m.el).addEventListener("click", async () => {
      try { await window.Auth.admin("save_site", { code: $("#sf-code", m.el).value, name: $("#sf-name", m.el).value, site_number: $("#sf-num", m.el).value, active: $("#sf-act", m.el).value === "1" }); m.close(); toast("Site saved.", "ok"); await reload(); }
      catch (e) { toast(e.message, "err"); }
    });
  }

  window.__recon = S; // for diagnostics
  boot();
})();
