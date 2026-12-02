/* Storage layer: shared artifact database when available (team-wide, durable),
   otherwise this browser's IndexedDB, or in-memory for demo mode. */
(function (root) {
  "use strict";
  const DB_NAME = "doe-subsidy-recon", STORE = "docs";

  function idbOpen() {
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  }

  function makeIdb(db) {
    const tx = (mode) => db.transaction(STORE, mode).objectStore(STORE);
    const p = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    return {
      mode: "local",
      put: (col, id, obj) => p(tx("readwrite").put(Object.assign({ id }, obj), col + "/" + id)),
      del: (col, id) => p(tx("readwrite").delete(col + "/" + id)),
      all: async (col) => (await p(tx("readonly").getAll(IDBKeyRange.bound(col + "/", col + "/￿")))) || [],
      clearAll: () => p(tx("readwrite").clear())
    };
  }

  function makeMemory() {
    const m = new Map();
    return {
      mode: "demo",
      put: async (col, id, obj) => { m.set(col + "/" + id, JSON.parse(JSON.stringify(Object.assign({ id }, obj)))); },
      del: async (col, id) => { m.delete(col + "/" + id); },
      all: async (col) => Array.from(m.entries()).filter(([k]) => k.startsWith(col + "/")).map(([, v]) => v),
      clearAll: async () => m.clear()
    };
  }

  function makeShared(db) {
    const retry = async (fn) => {
      try { return await fn(); }
      catch (e) {
        if (e && e.code === "unavailable") { await new Promise((r) => setTimeout(r, 400 + Math.random() * 600)); return fn(); }
        throw e;
      }
    };
    return {
      mode: "shared",
      put: (col, id, obj) => retry(() => db.collection(col).doc(id).set(Object.assign({ id, _k: id }, obj))),
      del: (col, id) => retry(() => db.collection(col).doc(id).delete()),
      all: async (col) => {
        const out = []; let last = null;
        for (let guard = 0; guard < 200; guard++) {
          let q = db.collection(col).orderBy("_k");
          if (last != null) q = q.where("_k", ">", last);
          const snap = await retry(() => q.limit(500).get());
          for (const d of snap.docs) out.push(d.data());
          if (snap.size < 500) break;
          last = snap.docs[snap.docs.length - 1].data()._k;
        }
        return out;
      },
      clearAll: null
    };
  }


  /* Secure cloud storage (Supabase). Every record carries a site tag; the database's access
     rules decide what each signed-in user may read or change. siteFor(col, id, obj) gives the tag. */
  function makeCloud(auth, siteFor) {
    const enc = encodeURIComponent;
    const PAGE = 500, CHUNK_PAGE = 8;
    return {
      mode: "cloud",
      put: async (col, id, obj) => {
        if (col === "audit") {
          await auth.rest("activity_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: { action: String(obj.action || "").slice(0, 60), details: obj.details || "", ref: obj.ref || "" } });
          return;
        }
        const data = Object.assign({}, obj); delete data._site; delete data._k; delete data.id;
        await auth.rest("docs?on_conflict=col,id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { col, id: String(id), site: siteFor(col, id, obj) || "unassigned", data } });
      },
      putMany: async (col, list) => {
        if (col === "audit") {
          for (let i = 0; i < list.length; i += 200) await auth.rest("activity_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: list.slice(i, i + 200).map((o) => ({ action: String(o.action || "").slice(0, 60), details: o.details || "", ref: o.ref || "" })) });
          return;
        }
        const n = col === "chunks" ? 1 : 100;
        for (let i = 0; i < list.length; i += n) await auth.rest("docs?on_conflict=col,id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: list.slice(i, i + n).map(([id, obj]) => { const data = Object.assign({}, obj); delete data._site; delete data._k; delete data.id; return { col, id: String(id), site: siteFor(col, id, obj) || "unassigned", data }; }) });
      },
      del: async (col, id) => { await auth.rest("docs?col=eq." + enc(col) + "&id=eq." + enc(id), { method: "DELETE", headers: { Prefer: "return=minimal" } }); },
      all: async (col) => {
        const out = [];
        if (col === "audit") {
          for (let from = 0; from < 200000; from += PAGE) {
            const r = await auth.rest("activity_log?select=id,ts,user_id,user_email,user_name,role,site,action,details,ref&order=id.asc", { headers: { Range: from + "-" + (from + PAGE - 1), "Range-Unit": "items" } });
            for (const a of r.data) out.push({ id: "L" + a.id, ts: a.ts, userId: a.user_id, userName: a.user_name || a.user_email || (a.user_id ? "" : "(not signed in)"), userEmail: a.user_email, role: a.role, site: a.site, action: a.action, details: a.details, ref: a.ref });
            if (r.data.length < PAGE) break;
          }
          return out;
        }
        const pg = col === "chunks" ? CHUNK_PAGE : PAGE;
        const base = "docs?col=eq." + enc(col) + "&select=id,site,data&order=id.asc";
        const page = (from) => auth.rest(base, { headers: { Range: from + "-" + (from + pg - 1), "Range-Unit": "items", Prefer: "count=exact" } });
        const add = (r) => { for (const d of r.data) out.push(Object.assign({}, d.data, { id: d.id, _site: d.site })); };
        const first = await page(0); add(first);
        const cr = first.headers && first.headers.get("content-range");
        const total = cr && /\/(\d+)$/.test(cr) ? +cr.split("/")[1] : null;
        if (total != null) {
          const froms = []; for (let f = pg; f < total; f += pg) froms.push(f);
          for (let i = 0; i < froms.length; i += 6) (await Promise.all(froms.slice(i, i + 6).map(page))).forEach(add);
        } else if (first.data.length === pg) {
          for (let from = pg; from < 1000000; from += pg) { const r = await page(from); add(r); if (r.data.length < pg) break; }
        }
        return out;
      },
      clearAll: null
    };
  }

  /** Resolve the best available store. Returns {store, user, canWrite, canAdmin, userId} */
  async function connect(onStatus) {
    let user = null, dbNs = null;
    if (root.claude && typeof root.claude.use === "function") {
      onStatus && onStatus("Connecting to shared storage…");
      const timeout = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
      try { [dbNs, user] = await Promise.all([Promise.race([root.claude.use("db"), timeout(10000)]), Promise.race([root.claude.use("user"), timeout(10000)])]); }
      catch (e) { dbNs = null; }
    }
    if (dbNs) {
      let userId = null, canWrite = null, canAdmin = false;
      try { userId = user ? await user.id() : null; } catch (e) { /* ignore */ }
      try { canWrite = user ? await user.can("data.write") : null; } catch (e) { canWrite = null; }
      try { canAdmin = user ? !!(await user.canEdit()) : false; } catch (e) { canAdmin = false; }
      return { store: makeShared(dbNs), user, userId, canWrite: canWrite !== false, canAdmin };
    }
    try { const idb = await idbOpen(); return { store: makeIdb(idb), user: null, userId: null, canWrite: true, canAdmin: true }; }
    catch (e) { return { store: makeMemory(), user: null, userId: null, canWrite: true, canAdmin: true, memoryOnly: true }; }
  }

  root.ReconStore = { connect, makeMemory, makeCloud };
})(typeof window !== "undefined" ? window : globalThis);
