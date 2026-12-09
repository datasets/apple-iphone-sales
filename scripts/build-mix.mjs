// Build Apple's total net sales, net sales by product category and net sales by region (annual),
// and the iPhone share of Apple and iPhone average selling price, from archive/.
//   node scripts/build-mix.mjs     (no dependencies; Node 18+; run scripts/fetch.mjs first to refresh archive/,
//                                   and scripts/build.mjs, whose data/iphone-annual.csv this checks against)
//
// Inputs (written by fetch.mjs): archive/filings.csv and, for each 10-K and 10-K/A, archive/extracts/<acc>.txt
// with the MD&A tables of "net sales by product/category" and "net sales by operating/reportable segment"
// (three fiscal years each) and the matching tables in the notes.
// Outputs (data/):
//   apple-net-sales-by-category-annual.csv  one row per fiscal year and category: the figure in the latest
//                                           10-K that reports the year, first-reported alongside
//   apple-net-sales-by-region-annual.csv    the same for Apple's geographic segments
//   apple-net-sales-all-reported.csv        audit: every category and region figure in every 10-K and 10-K/A
//   iphone-share-of-apple-annual.csv        derived: iPhone net sales / Apple total net sales, and iPhone
//                                           net sales / units (average selling price, FY2007-FY2018)
// The build stops if the categories (or regions) of a filing do not add up to its total net sales, if the
// MD&A and notes tables of a filing disagree, if the totals of the two tables differ, or if an iPhone figure
// differs from the one in data/iphone-annual.csv.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, toCsv } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const DATA = join(ROOT, "data");

const NUM = /^[\d,]+$/;
const cleanLabel = (l) => l.replace(/®/g, "").replace(/( ?\([a-z0-9]\))+:?$/, "").replace(/\s+/g, " ").trim();

// Row: [fy, fy-1, fy-2] with the change columns dropped; "—" (nothing reported) is null.
function values(cells) {
  const out = [];
  cells.forEach((t, i) => {
    const nxt = cells[i + 1] ?? "";
    if ((NUM.test(t) || t === "—") && !nxt.startsWith("%") && !nxt.startsWith(")%")) out.push(t === "—" ? null : +t.replace(/,/g, ""));
  });
  return out;
}

// Label -> [key, row_type, mix_group]. mix_group is this dataset's own classification (derived).
const CATEGORY = [
  [/^iPhone/, "iphone", "category", "iphone"],
  [/^(Total Mac net sales|Mac)$/, "mac", "category", "mac"],
  [/^(Mac )?desktops/i, "mac_desktops", "component", ""],
  [/^(Mac )?portables/i, "mac_portables", "component", ""],
  [/^iPad/, "ipad", "category", "ipad"],
  [/^iPod/, "ipod", "category", "other"],
  [/^Other music related/, "other_music_related", "category", "services"],
  [/^Software, service/, "software_service_other", "category", "services"],
  [/^Peripherals and other hardware/, "peripherals_other_hardware", "category", "other"],
  [/^iTunes, software and services/i, "itunes_software_services", "category", "services"],
  [/^Services/, "services", "category", "services"],
  [/^Accessories/, "accessories", "category", "other"],
  [/^Other Products/, "other_products", "category", "other"],
  [/^Wearables, Home and Accessories/, "wearables_home_accessories", "category", "other"],
  [/^Total net sales/, "total", "total", ""],
];
const REGION = [
  [/^Americas/, "americas", "region"],
  [/^Europe/, "europe", "region"],
  [/^Greater China/, "greater_china", "region"],
  [/^Japan/, "japan", "region"],
  [/^Rest of Asia[ -]Pacific/, "rest_of_asia_pacific", "region"],
  [/^Asia[ -]Pacific/, "asia_pacific", "region"],
  [/^Retail/, "retail", "region"],
  [/^Other Segments/, "other_segments", "region"],
  [/^Total net sales/, "total", "total"],
];
const classify = (list, label) => list.find(([re]) => re.test(label));

// The rows of one table that belong to the net sales by category or by region section.
// Returns { category: [{label, key, row_type, mix_group, vals}], region: [...] }.
function parseTable(rows) {
  const out = { category: [], region: [] };
  let state = null;
  for (const r of rows.slice(1)) {
    const label = cleanLabel(r[0]);
    if (r.length === 1 || /^(Net sales|Net Sales|Unit Sales|Mac Unit Sales)\b/.test(label)) {
      if (/unit sales/i.test(label)) state = "units";
      else if (/net sales by (operating|reportable) segment/i.test(label)) state = "region";
      else if (/net sales by (product|category)/i.test(label)) state = "category";
      else if (/^net sales$/i.test(label)) state = null;
      continue;
    }
    if (state === null) {
      if (/^Americas( net sales)?$/.test(label)) state = "region";
      else if (/^(iPhone|Desktops)/.test(label)) state = "category";
      else continue;
    }
    if (state === "units") continue;
    const c = classify(state === "category" ? CATEGORY : REGION, label);
    if (!c) throw new Error(`unclassified ${state} row: ${r.join(" | ")}`);
    const v = values(r.slice(1));
    if (v.length !== 3) throw new Error(`unexpected row ${r.join(" | ")}`);
    out[state].push({ label, key: c[1], row_type: c[2], mix_group: c[3] ?? "", vals: v });
    if (c[1] === "total") state = null;
  }
  return out;
}

const filings = parseCsv(readFileSync(join(ARCHIVE, "filings.csv"), "utf8"))
  .filter((f) => f.form.startsWith("10-K") && f.extract)
  .sort((a, b) => a.filed.localeCompare(b.filed) || a.accession.localeCompare(b.accession));

const all = []; // every figure in every 10-K
for (const f of filings) {
  const fy = +f.report_date.slice(0, 4);
  const tables = readFileSync(join(ARCHIVE, f.extract), "utf8").split(/^TABLE \d+\n/m).slice(1).map((t) => t.trim().split("\n").map((l) => l.split("\t")));
  const found = { category: null, region: null };
  for (const t of tables) {
    let p;
    try { p = parseTable(t); } catch (e) { if (!found.category || !found.region) throw e; continue; } // later notes tables (e.g. segment assets) have other shapes
    for (const kind of ["category", "region"]) {
      if (!p[kind].length) continue;
      if (!found[kind]) found[kind] = p[kind];
      else {
        // a later table (the notes) must agree on every row both report
        for (const a of p[kind]) {
          const b = found[kind].find((x) => x.key === a.key);
          if (b && JSON.stringify(a.vals) !== JSON.stringify(b.vals)) throw new Error(`${f.accession}: tables disagree on ${kind} ${a.key}: ${a.vals} vs ${b.vals}`);
        }
      }
    }
  }
  for (const kind of ["category", "region"]) {
    const rows = found[kind];
    if (!rows) throw new Error(`${f.accession}: no net sales by ${kind} table`);
    const total = rows.find((r) => r.key === "total");
    if (!total) throw new Error(`${f.accession}: no total in the ${kind} table`);
    for (let k = 0; k < 3; k++) {
      if (total.vals[k] === null) continue;
      const sum = rows.filter((r) => r.row_type === kind).reduce((s, r) => s + (r.vals[k] ?? 0), 0);
      if (sum !== total.vals[k]) throw new Error(`${f.accession}: FY${fy - k} ${kind} rows sum to ${sum}, total ${total.vals[k]}`);
    }
    for (const r of rows) {
      r.vals.forEach((v, k) => {
        if (v === null) return;
        all.push({ table: kind, fiscal_year: fy - k, key: r.key, row_type: r.row_type, mix_group: r.mix_group, label_as_reported: r.label, value: v, column: k ? "earlier year" : "current", form: f.form, filed: f.filed, period_of_filing: f.report_date, accession: f.accession, filing_url: f.url });
      });
    }
  }
  const tc = found.category.find((r) => r.key === "total").vals, tr = found.region.find((r) => r.key === "total").vals;
  if (JSON.stringify(tc) !== JSON.stringify(tr)) throw new Error(`${f.accession}: category and region totals differ: ${tc} vs ${tr}`);
}
const kord = { category: 0, region: 1 };
all.sort((a, b) => kord[a.table] - kord[b.table] || a.fiscal_year - b.fiscal_year || a.filed.localeCompare(b.filed) || 0);

// Fiscal year end dates from the 10-Ks themselves.
const fyEnd = Object.fromEntries(filings.filter((f) => f.form === "10-K").map((f) => [+f.report_date.slice(0, 4), f.report_date]));

// ---- notes ----
const fyOf = (acc) => +filings.find((f) => f.accession === acc).report_date.slice(0, 4);
function note(kind, fy, key, latest, first) {
  const n = [];
  const label = latest.label_as_reported;
  const lfy = fyOf(latest.accession);
  if (kind === "category") {
    if (latest.row_type === "component") n.push("Part of Mac net sales; not added again in the total.");
    if (fy <= 2009 && key !== "total" && first && first.value !== latest.value) n.push("Restated in the January 2010 10-K/A for the retrospective adoption of new revenue-recognition rules (mainly iPhone and Apple TV, which had been recognised over 24 months; other lines changed slightly).");
    if (fy === 2007 && key === "total") n.push("Restated in the January 2010 10-K/A (new revenue-recognition rules).");
    if ((fy === 2008 || fy === 2009) && key === "total") n.push("Restated in the January 2010 10-K/A (new revenue-recognition rules).");
    if (fy <= 2012 && ["other_music_related", "software_service_other", "peripherals_other_hardware"].includes(key)) n.push("Category as defined up to the FY2012 10-K: 'Other music related products and services' includes iTunes Store sales, iPod services and iPod accessories; 'Peripherals and other hardware' includes Apple TV and accessories.");
    if (fy === 2010 && key !== "total" && key !== "ipad") n.push("Basis break to FY2011: from the FY2013 10-K accessories are a separate line (and software and music items are regrouped as 'iTunes, software and services'); FY2010 was not restated.");
    if ((fy === 2011 || fy === 2012) && key !== "total") n.push("On the FY2013 10-K basis: accessories separate; 'iTunes, software and services' replaces the two lines 'Other music related products and services' and 'Software, service and other sales'.");
    if ((fy === 2013 || fy === 2014) && key === "other_products") n.push("From the FY2015 10-K, iPod and Accessories are combined as 'Other Products' and iTunes, Software and Services is renamed 'Services'; FY2013 and FY2014 were restated to match (iPod and Accessories remain separate in the FY2013 and FY2014 10-Ks, see the audit file).");
    if ((fy === 2013 || fy === 2014) && key === "services") n.push("Renamed from 'iTunes, Software and Services' in the FY2015 10-K; the figures did not change.");
    if (key === "ipod" && fy >= 2011) n.push("Last year iPod is a separate line in the latest filing: from the FY2015 10-K it is part of Other Products (FY2013 and FY2014 iPod: audit file).");
    if (fy === 2016 && key !== "total") n.push("Basis break to FY2017: from the FY2019 10-K the deferred value of bundled Maps, Siri and free iCloud services is counted in Services (not iPhone, Mac, iPad or Other Products) and 'Other Products' becomes 'Wearables, Home and Accessories'; FY2016 was not restated.");
    if ((fy === 2017 || fy === 2018) && ["iphone", "mac", "ipad", "wearables_home_accessories", "services"].includes(key)) n.push("On the FY2019 10-K basis (bundled services moved to Services; 'Other Products' renamed 'Wearables, Home and Accessories'); the first-reported figure is on the old basis.");
    if (fy <= 2010 && latest.mix_group === "services") n.push("mix_group 'services' is approximate before FY2011: Apple did not report Services as a category.");
  } else {
    if (fy === 2007 && key !== "total") n.push("Segments as reported in the January 2010 10-K/A: Americas, Europe, Japan, Retail (Apple's own stores, counted separately from the geographic segments) and Other Segments (Asia Pacific and FileMaker). Before FY2008 there is no stand-alone Asia-Pacific figure.");
    if (fy === 2007 && key === "total") n.push("Restated in the January 2010 10-K/A (new revenue-recognition rules).");
    if ((fy === 2008 || fy === 2009) && key === "total") n.push("Restated in the January 2010 10-K/A (new revenue-recognition rules).");
    if ((fy >= 2008 && fy <= 2010) && key === "asia_pacific") n.push("Asia-Pacific includes Greater China (not reported separately before the FY2013 10-K, which restates FY2011 and FY2012).");
    if ((fy >= 2008 && fy <= 2012) && key === "retail") n.push("Retail is Apple's own stores, a separate segment until the FY2015 10-K; regions exclude their stores to FY2012.");
    if ((fy === 2011 || fy === 2012) && key === "greater_china") n.push("Split from Asia-Pacific in the FY2013 10-K (restating FY2011 and FY2012); excludes Apple's retail stores in Greater China, which are in Retail.");
    if (fy === 2013 && ["americas", "europe", "greater_china", "japan", "rest_of_asia_pacific"].includes(key)) n.push("From the FY2015 10-K Retail is no longer a segment: Apple's stores are counted in their region. FY2013 and FY2014 were restated (the FY2013 and FY2014 10-Ks have Retail as a separate segment, see the audit file). Basis break to FY2012.");
    if (fy === 2014 && ["americas", "europe", "greater_china", "japan", "rest_of_asia_pacific"].includes(key)) n.push("On the FY2015 10-K basis: Retail folded into the regions.");
    if (fy === 2012 && ["americas", "europe", "greater_china", "japan", "rest_of_asia_pacific"].includes(key)) n.push("Basis break to FY2013: here Retail is a separate segment.");
  }
  if (first && first.value !== latest.value && n.length === 0) n.push(`Restated: first reported in the FY${fyOf(first.accession)} 10-K.`);
  if (!first) n.push("No first-reported figure under this label (reported under a different line in the first filing; see the audit file).");
  void label; void lfy;
  return n.join(" ");
}

// ---- annual files (latest filing for each year and key, first-reported alongside) ----
function annual(kind) {
  const rows = all.filter((r) => r.table === kind);
  const years = [...new Set(rows.map((r) => r.fiscal_year))].filter((y) => y >= 2007).sort(); // FY2005-FY2006 appear only as comparisons in the FY2007 10-K, before the iPhone; they stay in the audit file
  const out = [];
  const totals = {};
  for (const fy of years) {
    const ofYear = rows.filter((r) => r.fiscal_year === fy);
    const latestAcc = ofYear.at(-1).accession; // sorted by filing date
    const firstAcc = ofYear[0].accession;
    totals[fy] = ofYear.filter((r) => r.accession === latestAcc && r.key === "total")[0].value;
    for (const l of ofYear.filter((r) => r.accession === latestAcc)) {
      const first = ofYear.find((r) => r.accession === firstAcc && r.key === l.key);
      const row = { fiscal_year: fy, fiscal_year_end: fyEnd[fy] ?? "" };
      if (kind === "category") Object.assign(row, { category: l.key, row_type: l.row_type, mix_group: l.mix_group });
      else Object.assign(row, { region: l.key });
      Object.assign(row, { label_as_reported: l.label_as_reported, value: l.value, unit: "USD millions", share_of_total_pct: (100 * l.value / totals[fy]).toFixed(2), accession: l.accession, filing_url: l.filing_url, form: l.form, filed: l.filed, first_reported_value: first ? first.value : "", first_reported_accession: first ? first.accession : "", restated: first ? first.value !== l.value : "", note: note(kind, fy, l.key, l, first) });
      out.push(row);
    }
  }
  return out;
}
const category = annual("category");
const region = annual("region");

// ---- checks against data/iphone-annual.csv ----
const ip = parseCsv(readFileSync(join(DATA, "iphone-annual.csv"), "utf8"));
for (const r of category.filter((r) => r.category === "iphone")) {
  const a = ip.find((x) => x.measure === "net_sales" && +x.fiscal_year === r.fiscal_year);
  if (!a || +a.value !== r.value || a.accession !== r.accession || +a.first_reported_value !== r.first_reported_value) throw new Error(`iPhone FY${r.fiscal_year} here (${r.value}, ${r.accession}) differs from iphone-annual.csv`);
}
if (category.filter((r) => r.category === "iphone").length !== ip.filter((x) => x.measure === "net_sales").length) throw new Error("iPhone years differ from iphone-annual.csv");

// ---- iPhone share of Apple and average selling price ----
const share = [];
for (const r of category.filter((r) => r.category === "iphone")) {
  const total = category.find((x) => x.fiscal_year === r.fiscal_year && x.category === "total");
  const u = ip.find((x) => x.measure === "units_sold" && +x.fiscal_year === r.fiscal_year);
  const n = [];
  if (r.fiscal_year === 2007) n.push("iPhone went on sale on 29 June 2007: about three months.");
  if (r.fiscal_year <= 2010) n.push("iPhone net sales include iPhone accessories (reported line 'iPhone and related products and services').");
  if (r.fiscal_year === 2010) n.push("Basis break to FY2011 (accessories separate from FY2013 10-K).");
  if (r.fiscal_year === 2016) n.push("Basis break to FY2017 (bundled services moved to Services from the FY2019 10-K).");
  if (r.fiscal_year === 2017 || r.fiscal_year === 2018) n.push("Net sales on the FY2019 10-K basis (bundled services moved to Services) but units from the FY2018 10-K, so the average selling price is about 1% below Apple's original basis.");
  if (r.fiscal_year <= 2009) n.push("Net sales as restated in the January 2010 10-K/A (not the subscription accounting first reported).");
  share.push({ fiscal_year: r.fiscal_year, iphone_net_sales: r.value, apple_total_net_sales: total.value, iphone_share_pct: (100 * r.value / total.value).toFixed(2), iphone_units_sold: u ? u.value : "", iphone_asp_usd: u ? (r.value * 1000 / +u.value).toFixed(0) : "", derived: true, accession_net_sales: r.accession, accession_total: total.accession, note: n.join(" ") });
}

const AUDIT = ["table", "fiscal_year", "key", "row_type", "mix_group", "label_as_reported", "value", "column", "form", "filed", "period_of_filing", "accession", "filing_url"];
writeFileSync(join(DATA, "apple-net-sales-by-category-annual.csv"), toCsv(category));
writeFileSync(join(DATA, "apple-net-sales-by-region-annual.csv"), toCsv(region));
writeFileSync(join(DATA, "apple-net-sales-all-reported.csv"), toCsv(all.map((r) => ({ ...r, mix_group: r.table === "region" ? "" : r.mix_group })), AUDIT));
writeFileSync(join(DATA, "iphone-share-of-apple-annual.csv"), toCsv(share));
console.log(`${all.length} reported figures from ${new Set(all.map((r) => r.accession)).size} 10-Ks; ${category.length} category rows; ${region.length} region rows; ${share.length} share rows`);
