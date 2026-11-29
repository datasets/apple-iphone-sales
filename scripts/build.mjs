// Build the CSVs in data/ from archive/.
//   node scripts/build.mjs        (no dependencies; Node 18+; run scripts/fetch.mjs first to refresh archive/)
//
// Inputs (written by fetch.mjs):
//   archive/filings.csv           every 10-K, 10-K/A, 10-Q and 10-Q/A since July 2007: accession, form,
//                                 filing date, period end, document URL, sha256
//   archive/extracts/<acc>.txt    every table in the document with a row starting "iPhone"
//
// What Apple reports:
//   - 10-K (MD&A "net sales by category/product" and "unit sales by product"): iPhone net sales
//     (USD millions) and, to FY2018, units sold (thousands) for the fiscal year and the two before it.
//   - 10-Q (same tables): the three months just ended and the same three months a year earlier; from
//     Q2, also the year to date. Units to Q3 FY2018.
// Outputs:
//   data/iphone-annual.csv        one row per fiscal year and measure: the latest figure, with the
//                                 first-reported figure and its filing alongside
//   data/iphone-quarterly.csv     one row per fiscal quarter and measure: Q1-Q3 from the 10-Qs (latest
//                                 figure, first-reported alongside); Q4 derived as the fiscal year minus
//                                 Q1-Q3, on one reporting basis
//   data/iphone-all-reported.csv  every iPhone figure in every filing (audit)
// The build stops if two tables in one filing disagree, if a 10-Q's year-to-date figure is not the
// sum of the quarters reported, or if a year's quarters are on a mix of reporting bases.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, toCsv } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const DATA = join(ROOT, "data");

const REV = /^iPhone(®)?( and related products and services)?( ?\([a-z0-9]\))*$/;
const UNITS = /^iPhone( unit sales| units sold)?$/;
const UNIT = { net_sales: "USD millions", units_sold: "thousands of units" };
const cleanLabel = (l) => l.replace(/®/g, "").replace(/( ?\([a-z0-9]\))+$/, "");

const filings = parseCsv(readFileSync(join(ARCHIVE, "filings.csv"), "utf8"));
const tablesOf = (f) =>
  readFileSync(join(ARCHIVE, f.extract), "utf8").split(/^TABLE \d+\n/m).slice(1).map((t) => t.trim().split("\n").map((l) => l.split("\t")));

// Fiscal year and quarter of a period end. Apple's year ends on the last Saturday of September
// (some years 1 October); quarters end in late December/early January, late March/early April and
// late June/early July.
function period(date) {
  const y = +date.slice(0, 4), m = +date.slice(5, 7);
  if (m === 12) return [y + 1, "Q1"];
  if (m === 1) return [y, "Q1"];
  if (m === 3 || m === 4) return [y, "Q2"];
  if (m === 6 || m === 7) return [y, "Q3"];
  if (m === 9 || m === 10) return [y, "FY"];
  throw new Error(`unexpected period end ${date}`);
}

const NUM = /^[\d,]+$/;
const isChg = (c) => /%$|^NM$|^N$|^M$|^\(\d+$|^\)%$/.test(c);

// 10-K row: [fy, fy-1, fy-2], dropping the change columns (as in the earlier Python build).
function annualValues(cells) {
  const out = [];
  cells.forEach((t, i) => {
    const nxt = cells[i + 1] ?? "";
    if ((NUM.test(t) || t === "—") && !nxt.startsWith("%") && !nxt.startsWith(")%")) out.push(t === "—" ? null : +t.replace(/,/g, ""));
  });
  return out;
}

// 10-Q row: groups of [current, year earlier], one per period (three months, then year to date).
// MD&A tables put a change column after each group; note tables have no change column.
function quarterGroups(cells) {
  const toks = [];
  cells.forEach((t, i) => {
    const nxt = cells[i + 1] ?? "";
    if ((NUM.test(t) || t === "—") && !nxt.startsWith("%") && !nxt.startsWith(")%")) toks.push(t === "—" ? null : +t.replace(/,/g, ""));
    else if (isChg(t) || NUM.test(t) || t === "—") toks.push("CHG");
  });
  const groups = [];
  if (toks.includes("CHG")) {
    let g = [];
    for (const t of toks) {
      if (t === "CHG") { if (g.length) groups.push(g); g = []; } else g.push(t);
    }
    if (g.length) groups.push(g);
  } else for (let i = 0; i < toks.length; i += 2) groups.push(toks.slice(i, i + 2));
  return groups;
}

// The iPhone rows of each table: net sales (first matching row) and units (a later row).
function iphoneRows(table) {
  const i = table.findIndex((r) => REV.test(r[0]));
  if (i < 0) return {};
  const out = { net_sales: table[i] };
  const u = table.slice(i + 1).find((r) => UNITS.test(r[0]));
  if (u) out.units_sold = u;
  return out;
}

const all = []; // every figure in every filing
const fyEnd = {};
for (const f of filings.filter((f) => f.extract)) {
  const [fy, per] = period(f.report_date);
  const isK = f.form.startsWith("10-K");
  if (isK) fyEnd[fy] = f.report_date;
  const seen = {};
  for (const t of tablesOf(f)) {
    for (const [measure, r] of Object.entries(iphoneRows(t))) {
      const figs = [];
      if (isK) {
        const v = annualValues(r.slice(1));
        if (v.length !== 3) continue; // a table that is not the three-year comparison
        v.forEach((x, k) => x !== null && figs.push([fy - k, "FY", x, k ? "earlier year" : "current"]));
      } else {
        const g = quarterGroups(r.slice(1));
        const q = +per.slice(1);
        if (g.length !== (q === 1 ? 1 : 2) || g.some((x) => x.length !== 2)) throw new Error(`${f.accession}: unexpected row ${r.join(" | ")}`);
        const ytd = q === 2 ? "Q1-Q2" : "Q1-Q3";
        if (g[0][0] !== null) figs.push([fy, per, g[0][0], "current"]);
        if (g[0][1] !== null) figs.push([fy - 1, per, g[0][1], "year earlier"]);
        if (q > 1 && g[1][0] !== null) figs.push([fy, ytd, g[1][0], "current"]);
        if (q > 1 && g[1][1] !== null) figs.push([fy - 1, ytd, g[1][1], "year earlier"]);
      }
      for (const [y, p, v, col] of figs) {
        const key = `${measure} ${y} ${p}`;
        if (key in seen) {
          if (seen[key] !== v) throw new Error(`${f.accession}: tables disagree on ${key}: ${seen[key]} vs ${v}`);
          continue;
        }
        seen[key] = v;
        all.push({ fiscal_year: y, period: p, measure, value: v, unit: UNIT[measure], column: col, label_as_reported: cleanLabel(r[0]), form: f.form, filed: f.filed, period_of_filing: f.report_date, accession: f.accession, filing_url: f.url });
      }
    }
  }
  if (isK && !("net_sales " + fy + " FY" in seen)) throw new Error(`${f.accession}: no iPhone net sales table`);
  if (!isK && !(`net_sales ${fy} ${per}` in seen)) throw new Error(`${f.accession}: no iPhone net sales table`);
}
const order = { FY: 0, Q1: 1, Q2: 2, Q3: 3, "Q1-Q2": 4, "Q1-Q3": 5 };
all.sort((a, b) => a.measure.localeCompare(b.measure) || a.fiscal_year - b.fiscal_year || order[a.period] - order[b.period] || a.filed.localeCompare(b.filed));
fyEnd[2006] = "2006-09-30"; // from the FY2006 10-K, for the length of FY2007

const weeks = (fy) => Math.round((Date.parse(fyEnd[fy]) - Date.parse(fyEnd[fy - 1])) / 864e5 / 7);
const reports = (m, fy, p) => all.filter((r) => r.measure === m && r.fiscal_year === fy && r.period === p);

// ---- annual ----
function annualNote(measure, fy) {
  const n = [];
  if (fy === 2007) n.push("iPhone went on sale on 29 June 2007, so FY2007 covers about three months.");
  if (weeks(fy) === 53) n.push("53-week fiscal year (extra week in the December quarter).");
  if (measure === "units_sold" && fy === 2018) n.push("Series ends: last year Apple reported iPhone units; from Q1 FY2019 it reports net sales only.");
  if (measure === "net_sales") {
    if (fy <= 2009) n.push("Restated in the January 2010 10-K/A for the retrospective adoption of new revenue-recognition rules; first reported under subscription accounting (revenue spread over 24 months).");
    if (fy <= 2010) n.push("Reported as 'iPhone and related products and services', which included iPhone accessories.");
    if (fy === 2010) n.push("Basis break to FY2011: from the FY2013 10-K accessories are a separate line; FY2010 was not restated.");
    if (fy === 2011 || fy === 2012) n.push("Reclassified in the FY2013 10-K (accessories moved to a separate line); first-reported value is on the old basis.");
    if (fy === 2016) n.push("Basis break to FY2017: from FY2019 the deferred value of bundled Maps, Siri and free iCloud services is counted in Services, not iPhone; FY2016 was not restated.");
    if (fy === 2017 || fy === 2018) n.push("Reclassified in the FY2019 10-K (bundled Maps, Siri and free iCloud services moved to Services); first-reported value is on the old basis.");
  }
  return n.join(" ");
}

const annual = [];
for (const m of ["net_sales", "units_sold"]) {
  for (const fy of [...new Set(all.filter((r) => r.measure === m && r.period === "FY").map((r) => r.fiscal_year))].sort()) {
    const rs = reports(m, fy, "FY"), first = rs[0], latest = rs.at(-1);
    annual.push({ fiscal_year: fy, fiscal_year_end: fyEnd[fy], measure: m, value: latest.value, unit: latest.unit, label_as_reported: latest.label_as_reported, accession: latest.accession, filing_url: latest.filing_url, form: latest.form, filed: latest.filed, first_reported_value: first.value, first_reported_accession: first.accession, restated: first.value !== latest.value, note: annualNote(m, fy) });
  }
}

// ---- quarterly ----
const qEnd = {};
for (const f of filings) {
  const [fy, p] = period(f.report_date);
  qEnd[`${fy} ${p === "FY" ? "Q4" : p}`] = f.report_date;
}
const quarterly = [];
for (const m of ["net_sales", "units_sold"]) {
  const years = [...new Set(all.filter((r) => r.measure === m && /^Q\d$|^FY$/.test(r.period)).map((r) => r.fiscal_year))].sort();
  for (const fy of years) {
    const a = annual.find((r) => r.measure === m && r.fiscal_year === fy); // none until the 10-K is filed
    const qs = ["Q1", "Q2", "Q3"].map((p) => [p, reports(m, fy, p)]).filter(([, rs]) => rs.length);
    const restatedQ = qs.map(([, rs]) => rs[0].value !== rs.at(-1).value);
    let latestBasis;
    if (!a) latestBasis = true;
    else if (restatedQ.every(Boolean) && qs.length === 3 && a.restated) latestBasis = true;
    else if (!restatedQ.some(Boolean)) latestBasis = !a.restated;
    else throw new Error(`${m} FY${fy}: quarters on a mix of reporting bases`);
    // year-to-date checks: each 10-Q's year to date is the sum of the quarters as that filing's basis reports them
    for (const r of all.filter((r) => r.measure === m && r.fiscal_year === fy && r.period.startsWith("Q1-"))) {
      const ps = r.period === "Q1-Q2" ? ["Q1", "Q2"] : ["Q1", "Q2", "Q3"];
      const pick = (p) => {
        const rs = reports(m, fy, p);
        if (!rs.length) return 0;
        return (r.column === "current" ? rs[0] : rs.at(-1)).value;
      };
      const sum = ps.reduce((s, p) => s + pick(p), 0);
      if (sum !== r.value) throw new Error(`${m} FY${fy} ${r.period} in ${r.accession}: year to date ${r.value} but quarters sum to ${sum}`);
    }
    for (const [p, rs] of qs) {
      const first = rs[0], latest = rs.at(-1);
      quarterly.push({ fiscal_year: fy, fiscal_quarter: p, quarter_end: qEnd[`${fy} ${p}`], measure: m, value: latest.value, unit: UNIT[m], derived: false, accession: latest.accession, filing_url: latest.filing_url, form: latest.form, filed: latest.filed, first_reported_value: first.value, first_reported_accession: first.accession, restated: first.value !== latest.value });
    }
    if (!a) continue;
    // Q4 = fiscal year minus Q1-Q3, on one basis
    const fyRs = reports(m, fy, "FY");
    const fyFirst = fyRs[0];
    const fyUsed = latestBasis ? fyRs.at(-1) : fyFirst;
    const sumQ = (pick) => qs.reduce((s, [, rs]) => s + pick(rs).value, 0);
    const q4 = fyUsed.value - sumQ((rs) => (latestBasis ? rs.at(-1) : rs[0]));
    const q4First = fyFirst.value - sumQ((rs) => rs[0]);
    const k10 = filings.find((f) => f.accession === fyUsed.accession);
    const thisK = filings.find((f) => f.accession === fyFirst.accession);
    quarterly.push({ fiscal_year: fy, fiscal_quarter: "Q4", quarter_end: fyEnd[fy], measure: m, value: q4, unit: UNIT[m], derived: true, accession: fyUsed.accession, filing_url: k10.url, form: k10.form, filed: k10.filed, first_reported_value: q4First, first_reported_accession: thisK.accession, restated: q4 !== q4First });
  }
}
// basis notes
for (const q of quarterly) {
  const a = annual.find((r) => r.measure === q.measure && r.fiscal_year === q.fiscal_year);
  const sum = quarterly.filter((r) => r.measure === q.measure && r.fiscal_year === q.fiscal_year).reduce((s, r) => s + r.value, 0);
  q.sums_to_annual = a ? sum === a.value : "";
  const n = [];
  if (q.fiscal_year === 2007 && q.fiscal_quarter === "Q3") n.push("The iPhone went on sale on 29 June 2007; this quarter includes sales on 29 and 30 June.");
  if (q.fiscal_quarter === "Q1" && weeks(q.fiscal_year) === 53) n.push("14-week quarter (53-week fiscal year).");
  if (q.derived) n.push(`Derived: fiscal-year figure minus Q1-Q3${q.fiscal_year === 2007 ? " (Q3 only: no iPhone sales before)" : ""}.`);
  if (a && !q.sums_to_annual) n.push(`On the basis first reported: the four quarters sum to ${sum.toLocaleString("en-US")}, the first-reported fiscal-year figure, not the restated ${a.value.toLocaleString("en-US")} in iphone-annual.csv (Apple did not restate these quarters).`);
  if (q.measure === "units_sold" && q.fiscal_year === 2018 && q.fiscal_quarter === "Q4") n.push("Last quarter with iPhone units: from Q1 FY2019 Apple reports net sales only.");
  q.note = n.join(" ");
}
const qord = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 };
quarterly.sort((a, b) => a.measure.localeCompare(b.measure) || a.fiscal_year - b.fiscal_year || qord[a.fiscal_quarter] - qord[b.fiscal_quarter]);

mkdirSync(DATA, { recursive: true });
writeFileSync(join(DATA, "iphone-annual.csv"), toCsv(annual));
writeFileSync(join(DATA, "iphone-quarterly.csv"), toCsv(quarterly));
writeFileSync(join(DATA, "iphone-all-reported.csv"), toCsv(all));
console.log(`${all.length} reported figures from ${new Set(all.map((r) => r.accession)).size} filings; ${annual.length} annual rows; ${quarterly.length} quarterly rows`);
