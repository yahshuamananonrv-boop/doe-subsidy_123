/* Bank statement ⇄ daily LandBank report matching (DOE Subsidy Recon).
   Pure functions, no DOM. window.Bank = { parseStatement, parseExceptions, match, isSubsidyCredit }.

   How LandBank pays: each credit ("CM WE-ACCESS AUTO CRD") reimburses ONE station's ONE day of LandBank
   transactions, usually 3–8 days later, often several stations in one batch. When LandBank holds
   transactions "For Validation", the credit is short by exactly their computed discount; those
   transactions appear on the Exception Batch Transaction Report and are paid later. */
(function (root) {
  "use strict";
  const cents = (v) => Math.round((+v || 0) * 100);
  const r2 = (v) => Math.round((+v || 0) * 100) / 100;
  const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const num = (v) => { if (v == null || v === "") return null; if (typeof v === "number") return v; const t = String(v).replace(/[₱,\s]/g, ""); if (t === "-" || t === "") return null; const n = Number(t); return isFinite(n) ? n : null; };
  const pad = (n) => String(n).padStart(2, "0");
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

  /** "11/12/2026 09:32:38", Excel serial, Date, "June 22, 2026", "2026-06-22" → {date:"YYYY-MM-DD", time:"HH:MM:SS"|""} */
  function parseDT(v) {
    if (v == null || v === "") return null;
    if (v instanceof Date && !isNaN(v)) return { date: v.getFullYear() + "-" + pad(v.getMonth() + 1) + "-" + pad(v.getDate()), time: pad(v.getHours()) + ":" + pad(v.getMinutes()) + ":" + pad(v.getSeconds()) };
    if (typeof v === "number" && v > 20000 && v < 80000) {
      const ms = Math.round((v - 25569) * 86400000); const d = new Date(ms);
      return { date: d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()), time: v % 1 ? pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + ":" + pad(d.getUTCSeconds()) : "" };
    }
    const s = String(v).trim();
    let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?)?$/i.exec(s);
    if (m) { let h = +(m[4] || 0); if (m[7]) { const pm = /p/i.test(m[7]); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; } return { date: m[3] + "-" + pad(m[1]) + "-" + pad(m[2]), time: m[4] ? pad(h) + ":" + m[5] + ":" + (m[6] || "00") : "" }; }
    m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
    if (m) return { date: m[1] + "-" + m[2] + "-" + m[3], time: m[4] ? m[4] + ":" + m[5] + ":" + (m[6] || "00") : "" };
    m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(s);
    if (m && MONTHS[m[1].slice(0, 3).toLowerCase()]) return { date: m[3] + "-" + pad(MONTHS[m[1].slice(0, 3).toLowerCase()]) + "-" + pad(m[2]), time: "" };
    m = /^(\d{1,2})[-\s]([A-Za-z]{3})[-\s](\d{2,4})$/.exec(s);
    if (m && MONTHS[m[2].toLowerCase()]) return { date: (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + pad(MONTHS[m[2].toLowerCase()]) + "-" + pad(m[1]), time: "" };
    return null;
  }
  function parseTime(v) {
    if (v == null || v === "") return "";
    if (typeof v === "number" && v < 1) { const t = Math.round(v * 86400); return pad(Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60) + ":" + pad(t % 60); }
    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?$/i.exec(String(v).trim());
    if (!m) return String(v).trim();
    let h = +m[1]; if (m[4]) { const pm = /p/i.test(m[4]); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    return pad(h) + ":" + m[2] + ":" + (m[3] || "00");
  }
  function hash(s) { let h1 = 0x811c9dc5, h2 = 0x1000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }

  function findHeader(aoa, must) {
    for (let i = 0; i < Math.min(aoa.length, 40); i++) {
      const row = (aoa[i] || []).map(norm);
      if (must.every((alts) => alts.some((a) => row.some((c) => c === a || c.startsWith(a))))) return i;
    }
    return -1;
  }
  const colOf = (hdr, alts) => { for (const a of alts) { const i = hdr.findIndex((c) => c === a); if (i >= 0) return i; } for (const a of alts) { const i = hdr.findIndex((c) => c.startsWith(a)); if (i >= 0) return i; } return -1; };

  /** LandBank account statement (Date, Description, Debit, Credit, Balance, Branch, Cheque Number). */
  function parseStatement(aoa) {
    const h = findHeader(aoa, [["date", "transactiondate", "postingdate"], ["credit", "deposit"], ["balance", "runningbalance"]]);
    if (h < 0) return null;
    const hdr = aoa[h].map(norm);
    const c = { date: colOf(hdr, ["date", "transactiondate", "postingdate", "valuedate"]), desc: colOf(hdr, ["description", "particulars", "transactiondescription", "details"]), debit: colOf(hdr, ["debit", "withdrawal"]), credit: colOf(hdr, ["credit", "deposit"]), bal: colOf(hdr, ["balance", "runningbalance"]), branch: colOf(hdr, ["branch"]), chq: colOf(hdr, ["chequenumber", "checknumber", "cheque", "check", "reference"]) };
    let account = "";
    for (const row of aoa) { const k = norm(row && row[0]); if (k === "accountnumber" || k === "accountno") account = String(row[1] || "").trim(); }
    const lines = [], seen = {};
    for (let i = h + 1; i < aoa.length; i++) {
      const row = aoa[i] || []; const dt = parseDT(row[c.date]);
      if (!dt) continue;
      const debit = num(row[c.debit]) || 0, credit = num(row[c.credit]) || 0, balance = num(row[c.bal]);
      if (!debit && !credit) continue;
      const desc = String(c.desc >= 0 ? row[c.desc] || "" : "").replace(/\s+/g, " ").trim();
      let key = [account, dt.date, dt.time, desc, cents(debit), cents(credit), balance == null ? "" : cents(balance)].join("|");
      seen[key] = (seen[key] || 0) + 1; if (seen[key] > 1) key += "|#" + seen[key];
      lines.push({ id: "bl_" + hash(key), account, date: dt.date, time: dt.time, desc, debit: r2(debit), credit: r2(credit), balance: balance == null ? null : r2(balance), branch: c.branch >= 0 ? String(row[c.branch] || "").trim() : "", cheque: c.chq >= 0 ? String(row[c.chq] || "").trim() : "", order: i });
    }
    return { account, lines };
  }

  /** Exception Batch Transaction Report (transactions LandBank holds "For Validation"). */
  function parseExceptions(aoa) {
    const h = findHeader(aoa, [["stationcode"], ["lbpreference", "lbpref", "referenceno"], ["computeddiscount", "discount", "subsidy"]]);
    if (h < 0) return null;
    const hdr = aoa[h].map(norm);
    const c = { region: colOf(hdr, ["region"]), name: colOf(hdr, ["nameofgasstation", "gasstation", "stationname"]), station: colOf(hdr, ["stationcode"]), plate: colOf(hdr, ["platenumber", "plateno", "plate"]), pump: colOf(hdr, ["pumpamount"]), liters: colOf(hdr, ["litersdispensed", "liters", "volume"]), discount: colOf(hdr, ["computeddiscount", "discount", "subsidyamount"]), paid: colOf(hdr, ["amountpaid"]), remaining: colOf(hdr, ["remainingsubsidy"]), ref: colOf(hdr, ["lbpreferenceno", "lbpreference", "lbpref", "referenceno"]), inv: colOf(hdr, ["possalesinvoiceno", "possalesinvoice", "salesinvoiceno", "invoiceno", "invoice"]), date: colOf(hdr, ["transactiondate", "date"]), time: colOf(hdr, ["transactiontime", "time"]), remarks: colOf(hdr, ["remarks", "status"]) };
    const items = [];
    for (let i = h + 1; i < aoa.length; i++) {
      const row = aoa[i] || []; const station = String(row[c.station] || "").trim().toUpperCase(); const dt = parseDT(row[c.date]); const disc = num(row[c.discount]);
      if (!station || !dt || disc == null) continue;
      const ref = String(row[c.ref] || "").trim(), inv = String(row[c.inv] || "").trim();
      items.push({ id: "ex_" + hash(ref || station + "|" + inv + "|" + dt.date), station, name: c.name >= 0 ? String(row[c.name] || "").trim() : "", plate: c.plate >= 0 ? String(row[c.plate] || "").trim() : "", pump: num(row[c.pump]), liters: num(row[c.liters]), discount: r2(disc), amountPaid: num(row[c.paid]), remaining: num(row[c.remaining]), ref, inv, date: dt.date, time: c.time >= 0 ? parseTime(row[c.time]) : dt.time, remarks: c.remarks >= 0 ? String(row[c.remarks] || "").trim() : "" });
    }
    return { items };
  }

  const isSubsidyCredit = (l) => l.credit > 0 && /WE-?ACCESS|AUTO\s*CRD/i.test(l.desc || "");
  const invKey = (s) => String(s || "").replace(/^0+[-]?/, "").replace(/^0+/, "").replace(/[^0-9a-z]/gi, "").toUpperCase();
  const dayMs = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const lagDays = (a, b) => Math.round((dayMs(b) - dayMs(a)) / 86400000);

  /** Up to 3 of a day's transactions whose subsidies add up exactly to `target` cents. */
  function heldSubset(tx, target) {
    const amts = tx.filter((t) => t.amount > 0).map((t) => [cents(t.amount), t]);
    const by = new Map(); for (const [a, t] of amts) { if (!by.has(a)) by.set(a, []); by.get(a).push(t); }
    if (by.has(target)) return [by.get(target)[0]];
    for (const [a, t] of amts) { const b = target - a; const cand = (by.get(b) || []).filter((x) => x !== t); if (cand.length) return [t, cand[0]]; }
    if (amts.length <= 400) for (let i = 0; i < amts.length; i++) for (let j = i + 1; j < amts.length; j++) {
      const c = target - amts[i][0] - amts[j][0]; if (c <= 0) continue;
      const cand = (by.get(c) || []).filter((x) => x !== amts[i][1] && x !== amts[j][1]); if (cand.length) return [amts[i][1], amts[j][1], cand[0]];
    }
    return null;
  }

  /**
   * lines: statement lines; days: [{key, station, date, amount, tx:[{invoice, ref, amount, time, plate}]}]
   * exceptions: exception report items; decisions: {lineId: {action:"assign"|"ignore"|"notSubsidy"|"auto", key?, note?}}
   * Returns {credits:[{line, status, key, short, held, heldSource, candidates, alternatives, note}], dayStatus:{key:{lineId,status,short}}, heldItems}
   */
  function match(lines, days, exceptions, decisions, opts) {
    opts = Object.assign({ maxLag: 75, maxShortPct: 0.25, maxSuggestPct: 0.5 }, opts || {});
    decisions = decisions || {};
    const dayBy = new Map(days.map((d) => [d.key, d]));
    const excBy = new Map(); for (const e of exceptions || []) { const k = e.station + "|" + e.date; if (!excBy.has(k)) excBy.set(k, []); excBy.get(k).push(e); }
    const lastDay = days.reduce((m, d) => (d.date > m ? d.date : m), "");
    const paid = new Map(); // dayKey -> lineId
    const out = new Map();
    const credits = lines.filter((l) => l.credit > 0).slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.order - b.order);
    const explain = (d, diffC) => {
      if (diffC === 0) return { tier: 0, held: [], source: "" };
      const ex = excBy.get(d.key) || [];
      if (ex.length) {
        const total = ex.reduce((a, e) => a + cents(e.discount), 0);
        if (total === diffC) return { tier: 1, held: ex.map((e) => ({ invoice: e.inv, ref: e.ref, amount: e.discount, time: e.time, plate: e.plate, exceptionId: e.id })), source: "exception" };
        // subset of the listed exceptions
        const sub = heldSubset(ex.map((e) => ({ invoice: e.inv, ref: e.ref, amount: e.discount, time: e.time, plate: e.plate, exceptionId: e.id })), diffC);
        if (sub) return { tier: 1, held: sub, source: "exception" };
      }
      const sub = heldSubset(d.tx || [], diffC);
      return sub ? { tier: 2, held: sub, source: "inferred" } : { tier: 3, held: [], source: "" };
    };
    // 1) the person's decisions come first
    for (const l of credits) {
      const dc = decisions[l.id];
      if (!dc || dc.action === "auto") continue;
      if (dc.action === "assign" && dc.key && dayBy.has(dc.key) && !paid.has(dc.key)) {
        const d = dayBy.get(dc.key); const diffC = cents(d.amount) - cents(l.credit); const e = explain(d, diffC);
        paid.set(dc.key, l.id); out.set(l.id, { line: l, status: "manual", key: dc.key, short: diffC / 100, held: e.held, heldSource: e.source, note: dc.note || "", alternatives: 0 });
      } else if (dc.action === "ignore" || dc.action === "notSubsidy") out.set(l.id, { line: l, status: dc.action === "ignore" ? "ignored" : "notSubsidy", note: dc.note || "", held: [], alternatives: 0 });
    }
    // 1b) LandBank's own batches: credits posted within a few seconds of each other pay the SAME report day,
    //     one credit per station. Match each batch as a whole to one report day.
    const batchNote = new Map();
    if (opts.batch !== false) {
      const sec = (l) => Date.parse(l.date + "T" + (l.time || "00:00:00") + "Z") / 1000;
      const subs = credits.filter((l) => !out.has(l.id) && isSubsidyCredit(l) && l.time);
      const groups = [];
      for (const l of subs) { const g = groups[groups.length - 1]; if (g && g[0].date === l.date && sec(l) - sec(g[g.length - 1]) <= (opts.batchGap || 3)) g.push(l); else groups.push([l]); }
      const byDate = new Map(); for (const d of days) { if (!byDate.has(d.date)) byDate.set(d.date, []); byDate.get(d.date).push(d); }
      const stationsAll = Array.from(new Set(days.map((d) => d.station)));
      const maxPct = opts.maxBatchShortPct || 0.35;
      // best one-to-one assignment of a batch's credits to one day's open reports (a credit never exceeds its report)
      const assign = (g, open) => {
        let best = { n: 0, exact: 0, short: 0, pairs: [] };
        const used = new Set(), cur = [];
        const rec = (i, n, exact, short) => {
          if (i === g.length) { if (n > best.n || (n === best.n && (exact > best.exact || (exact === best.exact && short < best.short)))) best = { n, exact, short, pairs: cur.slice() }; return; }
          const t = cents(g[i].credit);
          for (const d of open) {
            if (used.has(d.key)) continue;
            const tot = cents(d.amount), diff = tot - t;
            if (diff < 0 || diff > tot * maxPct) continue;
            used.add(d.key); cur.push({ l: g[i], d, diff });
            rec(i + 1, n + 1, exact + (diff === 0 ? 1 : 0), short + diff);
            cur.pop(); used.delete(d.key);
          }
          rec(i + 1, n, exact, short);
        };
        if (g.length <= 8 && open.length <= 10) rec(0, 0, 0, 0);
        return best;
      };
      for (const g of groups) {
        if (g.length < 2) continue;
        const bdate = g[0].date; let best = null;
        for (const [date, ds] of byDate) {
          const lag = lagDays(date, bdate); if (lag < 1 || lag > opts.maxLag) continue;
          const open = ds.filter((d) => !paid.has(d.key)); if (!open.length) continue;
          const a = assign(g, open); if (!a.n) continue;
          const ok = a.exact >= 1 || (a.n === g.length && a.pairs.every((p) => p.diff <= cents(p.d.amount) * 0.1));
          if (!ok) continue;
          const sc = [a.n, a.exact, -a.short, -lag];
          const better = !best || sc.some((v, i) => sc.slice(0, i).every((w, j) => w === best.sc[j]) && v > best.sc[i]);
          if (better) best = { date, a, sc };
        }
        if (!best) continue;
        for (const p of best.a.pairs) {
          const e = explain(p.d, p.diff);
          paid.set(p.d.key, p.l.id);
          out.set(p.l.id, { line: p.l, status: p.diff === 0 ? "exact" : e.tier === 1 ? "shortConfirmed" : e.tier === 2 ? "shortInferred" : "shortBatch", key: p.d.key, short: p.diff / 100, held: e.tier <= 2 ? e.held : [], heldSource: e.tier === 1 ? "exception" : e.tier === 2 ? "inferred" : p.diff ? "batch" : "", alternatives: 0, lag: lagDays(p.d.date, bdate), batchDay: best.date });
        }
        const have = new Set(days.filter((d) => d.date === best.date).map((d) => d.station));
        const missing = stationsAll.filter((s) => !have.has(s));
        for (const l of g) if (!out.has(l.id)) batchNote.set(l.id, { day: best.date, missing });
      }
    }
    // 2) automatic, batch by batch (credits of the same day compete for the same reports)
    const batches = new Map(); for (const l of credits) { if (out.has(l.id) || !isSubsidyCredit(l)) continue; if (!batches.has(l.date)) batches.set(l.date, []); batches.get(l.date).push(l); }
    const review = new Map(); // lineId -> candidate list (tier 3)
    for (const [bdate, cs] of batches) {
      const cands = [];
      for (const l of cs) {
        const t = cents(l.credit);
        const bn = batchNote.get(l.id);
        for (const d of days) {
          if (paid.has(d.key)) continue;
          if (bn && d.date !== bn.day) continue; // part of a batch that pays another day
          const lag = lagDays(d.date, bdate); if (lag < 1 || lag > opts.maxLag) continue;
          const tot = cents(d.amount), diff = tot - t; if (diff < 0 || diff > tot * opts.maxSuggestPct) continue;
          const e = diff > tot * opts.maxShortPct ? { tier: 3, held: [], source: "" } : explain(d, diff);
          cands.push({ tier: e.tier, diff, lag, l, d, e });
        }
      }
      cands.sort((a, b) => a.tier - b.tier || a.diff - b.diff || a.lag - b.lag);
      const used = new Set();
      for (const c of cands) {
        if (c.tier === 3) { if (!used.has(c.l.id)) { if (!review.has(c.l.id)) review.set(c.l.id, []); review.get(c.l.id).push(c); } continue; }
        if (used.has(c.l.id) || paid.has(c.d.key)) continue;
        // equally good alternatives for this credit that stay unpaid → flag for review instead of guessing
        const alts = cands.filter((x) => x.l === c.l && x !== c && x.tier === c.tier && x.diff === c.diff && !paid.has(x.d.key) && x.d.key !== c.d.key).length;
        used.add(c.l.id); paid.set(c.d.key, c.l.id);
        out.set(c.l.id, { line: c.l, status: alts ? "check" : c.tier === 0 ? "exact" : c.tier === 1 ? "shortConfirmed" : "shortInferred", key: c.d.key, short: c.diff / 100, held: c.e.held, heldSource: c.e.source, alternatives: alts, lag: c.lag });
      }
    }
    // 3) release of held items: a credit equal to held exception items of one station (up to 3 items, all of them, whole days in a row, or items in a row)
    // only items that were really held back: not those of a report day the bank paid in full
    const paidFull = new Set(); for (const v of out.values()) if (v && v.key && v.status === "exact") paidFull.add(v.key);
    const heldOpen = (exceptions || []).filter((e) => !paidFull.has(e.station + "|" + e.date)).map((e) => Object.assign({}, e));
    for (const l of credits) {
      if (out.has(l.id) || !isSubsidyCredit(l) || batchNote.has(l.id)) continue; // a batch credit for another station's day is not a release
      const t = cents(l.credit);
      const byStation = {}; for (const e of heldOpen) if (e.date < l.date && !e._released) (byStation[e.station] = byStation[e.station] || []).push(e);
      let hit = null;
      for (const s in byStation) {
        const xs = byStation[s].map((e) => ({ invoice: e.inv, ref: e.ref, amount: e.discount, time: e.time, plate: e.plate, exceptionId: e.id, date: e.date }));
        const all = xs.reduce((a, x) => a + cents(x.amount), 0);
        let sub = all === t ? xs : (xs.length <= 60 ? heldSubset(xs, t) : null), kind = sub ? (sub.length === xs.length ? "all" : "items") : "";
        if (!sub) { // LandBank often pays back many held items at once: every held item of a run of whole days, or a run of items, oldest first
          xs.sort((a, b) => (a.date || "").localeCompare(b.date || "") || String(a.time || "").localeCompare(String(b.time || "")));
          const days = []; for (const x of xs) { const g = days[days.length - 1]; if (g && g.date === x.date) { g.items.push(x); g.c += cents(x.amount); } else days.push({ date: x.date, items: [x], c: cents(x.amount) }); }
          for (let i = 0; i < days.length && !sub; i++) { let c = 0; for (let j = i; j < days.length; j++) { c += days[j].c; if (c === t) { sub = [].concat(...days.slice(i, j + 1).map((g) => g.items)); kind = "days"; break; } if (c > t) break; } }
          for (let i = 0; i < xs.length && !sub; i++) { let c = 0; for (let j = i; j < xs.length; j++) { c += cents(xs[j].amount); if (c === t && j > i) { sub = xs.slice(i, j + 1); kind = "run"; break; } if (c > t) break; } }
        }
        if (sub) { hit = { station: s, items: sub, kind }; break; }
      }
      if (hit) { for (const it of hit.items) { const e = heldOpen.find((x) => x.id === it.exceptionId); if (e) e._released = l.id; } out.set(l.id, { line: l, status: "release", station: hit.station, held: hit.items, heldSource: "exception", releaseKind: hit.kind, alternatives: 0, short: 0 }); }
    }
    // 4) suggestions for what is left: one report day per credit, smallest shortfall (by share of the report) first
    const sug = [];
    for (const [lid, rv] of review) { if (out.has(lid)) continue; for (const c of rv) if (!paid.has(c.d.key)) sug.push(c); }
    sug.sort((a, b) => a.diff / cents(a.d.amount) - b.diff / cents(b.d.amount) || a.lag - b.lag);
    const sugTaken = new Set();
    for (const c of sug) {
      if (out.has(c.l.id) || sugTaken.has(c.d.key)) continue;
      sugTaken.add(c.d.key);
      const all = (review.get(c.l.id) || []).filter((x) => !paid.has(x.d.key));
      out.set(c.l.id, { line: c.l, status: "review", suggest: c.d.key, short: c.diff / 100, held: [], alternatives: all.length - 1, candidates: all.sort((a, b) => a.diff - b.diff).slice(0, 5).map((x) => ({ key: x.d.key, short: x.diff / 100 })) });
    }
    // 5) what is left
    for (const l of credits) {
      if (out.has(l.id)) continue;
      if (!isSubsidyCredit(l)) { out.set(l.id, { line: l, status: "notSubsidy", held: [], alternatives: 0 }); continue; }
      const bn = batchNote.get(l.id);
      out.set(l.id, { line: l, status: lastDay && l.date > addDays(lastDay, 3) ? "awaiting" : "unmatched", held: [], alternatives: 0, batchDay: bn ? bn.day : "", missing: bn ? bn.missing : [] });
    }
    const result = credits.map((l) => out.get(l.id));
    const dayStatus = {};
    for (const r of result) if (r.key) dayStatus[r.key] = { lineId: r.line.id, status: r.status, short: r.short || 0, credit: r.line.credit, date: r.line.date };
    return { credits: result, dayStatus, lastDay };
  }
  function addDays(d, n) { const t = new Date(dayMs(d) + n * 86400000); return t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate()); }

  /** Balance continuity: each line's balance should follow from the one before it (in the file's own order). */
  function balanceBreaks(lines) {
    const xs = lines.filter((l) => l.balance != null).slice().sort((a, b) => a.order - b.order);
    const breaks = [];
    if (xs.length < 2) return breaks;
    // statements are newest-first or oldest-first; detect which way balances chain
    const fwd = (a, b) => cents(a.balance) + cents(b.credit) - cents(b.debit) === cents(b.balance); // b after a
    const bwd = (a, b) => cents(b.balance) + cents(a.credit) - cents(a.debit) === cents(a.balance); // a after b
    let f = 0, w = 0; for (let i = 1; i < xs.length; i++) { if (fwd(xs[i - 1], xs[i])) f++; if (bwd(xs[i - 1], xs[i])) w++; }
    const ok = f >= w ? fwd : bwd;
    for (let i = 1; i < xs.length; i++) if (!ok(xs[i - 1], xs[i])) breaks.push({ after: xs[i - 1], before: xs[i] });
    return breaks;
  }

  root.Bank = { parseStatement, parseExceptions, match, isSubsidyCredit, balanceBreaks, invKey, parseDT };
})(typeof window !== "undefined" ? window : globalThis);
