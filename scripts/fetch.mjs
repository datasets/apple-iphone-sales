// Download Apple's 10-K and 10-Q filings from SEC EDGAR and save the tables the build
// needs from each one into archive/.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Source: SEC EDGAR, Apple Inc. (CIK 0000320193).
//   1. The filing list: https://data.sec.gov/submissions/CIK0000320193.json (+ the older pages it links).
//   2. Every 10-K, 10-K/A, 10-Q and 10-Q/A filed since 1 July 2007 (the iPhone went on sale on
//      29 June 2007): the primary document.
//
// Raw filings are cached in cache/ (git-ignored; reused on later runs). For each filing,
// archive/filings.csv records the URL, byte size and sha256, and archive/extracts/<accession>.txt
// keeps every HTML table in the document that has a row starting "iPhone" (in 10-Ks also "Americas"), one row per line,
// cells separated by tabs (the "net sales by category" and "unit sales by product" tables of
// the MD&A, and the segment/product notes). scripts/build.mjs rebuilds the CSVs from archive/ alone.
//
// User-Agent: SEC refuses requests without a contact email and returns 403 to the DataHub
// house User-Agent, so EDGAR requests send "DataHub Research hello@datahub.io" (approved
// for SEC by Rufus Pollock, 20 Nov 2026). SEC asks for at most 10 requests a second; this
// waits 250 ms between requests (at most 4 a second).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CIK, docUrl, tables, toCsv } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, "cache");
const ARCHIVE = join(ROOT, "archive");
const EXTRACTS = join(ARCHIVE, "extracts");
const UA = "DataHub Research hello@datahub.io";
const SINCE = "2007-07-01";
const FORMS = new Set(["10-K", "10-K/A", "10-Q", "10-Q/A"]);

for (const d of [CACHE, ARCHIVE, EXTRACTS]) mkdirSync(d, { recursive: true });

let last = 0;
async function get(url, cacheName) {
  const path = cacheName && join(CACHE, cacheName);
  if (path && existsSync(path)) return readFileSync(path);
  const wait = last + 250 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  for (let attempt = 1; ; attempt++) {
    last = Date.now();
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Encoding": "gzip, deflate" } });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (path) writeFileSync(path, buf);
      return buf;
    }
    if (attempt >= 3 || res.status === 404) throw new Error(`${url}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

// 1. The filing list (always fetched fresh).
const subsUrl = `https://data.sec.gov/submissions/CIK${CIK.padStart(10, "0")}.json`;
const subs = JSON.parse(await get(subsUrl));
const pages = [subs.filings.recent];
for (const f of subs.filings.files) pages.push(JSON.parse(await get(`https://data.sec.gov/submissions/${f.name}`)));
const filings = [];
for (const r of pages) r.form.forEach((_, i) => filings.push(Object.fromEntries(Object.keys(r).map((k) => [k, r[k][i]]))));
const periodic = filings.filter((f) => FORMS.has(f.form) && f.filingDate >= SINCE);

// 2. Each primary document: keep the tables with an iPhone row.
const manifest = [];
const retrieved = new Date().toISOString().slice(0, 10);
const keep = new Set();
for (const f of periodic.sort((a, b) => a.filingDate.localeCompare(b.filingDate) || a.accessionNumber.localeCompare(b.accessionNumber))) {
  const acc = f.accessionNumber;
  const url = docUrl(acc, f.primaryDocument);
  const buf = await get(url, `${acc}.htm`);
  // Tables with an iPhone row (net sales by category, units), and in 10-Ks also tables with an
  // Americas row (net sales by region: in the FY2019 and later 10-Ks these have no iPhone row).
  const isK = f.form.startsWith("10-K");
  const ts = tables(buf.toString("utf8")).map((t, i) => [i + 1, t]).filter(([, t]) => t.some((r) => /^iPhone/.test(r[0]) || (isK && /^Americas/.test(r[0]))));
  const name = ts.length ? `extracts/${acc}.txt` : "";
  if (name) {
    writeFileSync(join(ARCHIVE, name), ts.map(([i, t]) => `TABLE ${i}\n` + t.map((r) => r.join("\t")).join("\n") + "\n").join(""));
    keep.add(`${acc}.txt`);
  }
  manifest.push({ accession: acc, form: f.form, filed: f.filingDate, report_date: f.reportDate, document: f.primaryDocument, url, bytes: buf.length, sha256: sha(buf), extract: name, note: name ? "" : "no table with an iPhone row" });
  console.log(f.filingDate, acc, f.form, f.primaryDocument, ts.length);
}

// The SEC's website policy (licence statement). Optional: a failure keeps the archived copy.
const POLICY = "https://www.sec.gov/about/privacy-information";
try {
  const buf = await get(POLICY);
  if (!buf.toString("utf8").includes("is considered public information")) throw new Error("statement not found");
  mkdirSync(join(ARCHIVE, "pages"), { recursive: true });
  writeFileSync(join(ARCHIVE, "pages", "sec-privacy-information.html"), buf);
  console.log(`pages/sec-privacy-information.html  ${buf.length} bytes  sha256 ${sha(buf)}`);
} catch (e) {
  console.warn(`SEC website policy page not refreshed (${e.message}); keeping the archived copy`);
}

for (const n of readdirSync(EXTRACTS)) if (!keep.has(n)) rmSync(join(EXTRACTS, n));
writeFileSync(join(ARCHIVE, "filings.csv"), toCsv(manifest));
writeFileSync(join(ARCHIVE, "sources.json"), JSON.stringify({ retrieved, user_agent: UA, submissions: subsUrl, filings: manifest.length, extracts: keep.size }, null, 2) + "\n");
console.log(`${manifest.length} filings, ${keep.size} extracts`);
