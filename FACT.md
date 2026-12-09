# Fact check: apple-iphone-sales

Claim (README "What stands out"): iPhone net sales were $254.1 billion in fiscal 2026, 54.1% more than the $164.9 billion of fiscal 2018, the last year Apple said how many iPhones it sold (217.7 million). Fiscal 2026 has the highest net sales in FY2007-FY2026 and is 21.2% above fiscal 2025 ($209.6 billion). Its quarter ended 27 December 2025, $85.3 billion, has the highest quarterly net sales in Q3 FY2007-Q4 FY2026, including derived Q4 values. Among reported fiscal years FY2007-FY2018, units peaked in fiscal 2015 at 231.2 million; fiscal 2018 was 5.8% below. As first reported, FY2018 net sales were $166.7 billion, which makes the rise 52.4%.

These maxima cover all 20 annual net-sales observations, all 78 quarterly net-sales observations including 20 derived Q4s, and all 12 annual unit-sales observations. They are taken over every row of `iphone-annual.csv` (net sales FY2007-FY2026) and `iphone-quarterly.csv` (net sales Q3 FY2007-Q4 FY2026). FY2018 is on the FY2019 basis (bundled services moved to Services); FY2026 is on the same basis.

Other numbers in README and PACK that the command reproduces: 32 annual rows, 124 quarterly rows, 394 audit figures from 79 filings; coverage spans; Q4 FY2018 units 46.9 million (derived) and the last filing with units (5 November 2018); the years whose quarters do not sum to the restated annual figure (2007, 2008, 2011, 2017) and the years whose quarters were restated (2009, 2012, 2018); FY2008 quarters summing to $1,844m.

Columns: the command splits on commas, which is safe because only the last column (`note`) of the annual and quarterly files contains commas.

Recompute (run in the dataset root):

```sh
node --input-type=module -e 'import fs from "fs";const rd=f=>{const [h,...b]=fs.readFileSync(f,"utf8").trim().split("\n");const H=h.split(",");return b.map(l=>{const c=l.split(",");return Object.fromEntries(H.map((k,i)=>[k,c[i]]))})};const A=rd("data/iphone-annual.csv"),Q=rd("data/iphone-quarterly.csv"),R=rd("data/iphone-all-reported.csv");const a=(m,y)=>A.find(r=>r.measure==m&&+r.fiscal_year==y);const v=(m,y)=>+a(m,y).value;const S=A.filter(r=>r.measure=="net_sales"),U=A.filter(r=>r.measure=="units_sold");const pct=(x,y)=>(100*(x/y-1)).toFixed(1);const maxBy=(rs,k)=>rs.reduce((p,c)=>+c[k]>+p[k]?c:p);const qs=Q.filter(r=>r.measure=="net_sales"),qu=Q.filter(r=>r.measure=="units_sold");const span=rs=>rs[0].fiscal_year+(rs[0].fiscal_quarter||"")+".."+rs.at(-1).fiscal_year+(rs.at(-1).fiscal_quarter||"");console.log({salesAnnualObs:S.length,salesQuarterObs:qs.length,derivedQ4s:qs.filter(r=>r.derived=="true").length,unitAnnualObs:U.length,annualRows:A.length,quarterlyRows:Q.length,auditFigures:R.length,auditFilings:new Set(R.map(r=>r.accession)).size,salesYears:span(S),unitYears:span(U),salesQuarters:span(qs),unitQuarters:span(qu),fy2026:v("net_sales",2026),fy2025:v("net_sales",2025),fy2018:v("net_sales",2018),fy2018_first:+a("net_sales",2018).first_reported_value,units2018:v("units_sold",2018),pct26v18:pct(v("net_sales",2026),v("net_sales",2018)),pct26v18_first:pct(v("net_sales",2026),+a("net_sales",2018).first_reported_value),pct26v25:pct(v("net_sales",2026),v("net_sales",2025)),maxSalesYear:[maxBy(S,"value").fiscal_year,maxBy(S,"value").value],maxSalesQuarter:[maxBy(qs,"value").fiscal_year+maxBy(qs,"value").fiscal_quarter,maxBy(qs,"value").value,maxBy(qs,"value").quarter_end],maxUnitYear:[maxBy(U,"value").fiscal_year,maxBy(U,"value").value],pct18v15units:pct(v("units_sold",2018),maxBy(U,"value").value),lastUnitsQuarter:[qu.at(-1).fiscal_year+qu.at(-1).fiscal_quarter,qu.at(-1).value,qu.at(-1).derived],lastUnitsFiling:R.filter(r=>r.measure=="units_sold").map(r=>r.filed).sort().at(-1),notSummingYears:[...new Set(qs.filter(r=>r.sums_to_annual=="false").map(r=>r.fiscal_year))].join(" "),restatedQuarterYears:[...new Set(qs.filter(r=>r.restated=="true"&&r.derived=="false").map(r=>r.fiscal_year))].join(" "),fy2008QuarterSum:qs.filter(r=>r.fiscal_year=="2008").reduce((s,r)=>s+ +r.value,0),fy2026Quarters:qs.filter(r=>r.fiscal_year=="2026").map(r=>r.fiscal_quarter+" "+r.value+(r.derived=="true"?" (derived)":"")).join(", ")})'
```

Output:

```
{
  salesAnnualObs: 20,
  salesQuarterObs: 78,
  derivedQ4s: 20,
  unitAnnualObs: 12,
  annualRows: 32,
  quarterlyRows: 124,
  auditFigures: 394,
  auditFilings: 79,
  salesYears: '2007..2026',
  unitYears: '2007..2018',
  salesQuarters: '2007Q3..2026Q4',
  unitQuarters: '2007Q3..2018Q4',
  fy2026: 254098,
  fy2025: 209586,
  fy2018: 164888,
  fy2018_first: 166699,
  units2018: 217722,
  pct26v18: '54.1',
  pct26v18_first: '52.4',
  pct26v25: '21.2',
  maxSalesYear: [ '2026', '254098' ],
  maxSalesQuarter: [ '2026Q1', '85269', '2025-12-27' ],
  maxUnitYear: [ '2015', '231218' ],
  pct18v15units: '-5.8',
  lastUnitsQuarter: [ '2018Q4', '46889', 'true' ],
  lastUnitsFiling: '2018-11-05',
  notSummingYears: '2007 2008 2011 2017',
  restatedQuarterYears: '2009 2012 2018',
  fy2008QuarterSum: 1844,
  fy2026Quarters: 'Q1 85269, Q2 56994, Q3 54252, Q4 57583 (derived)'
}
```

Things to check:

- FY2026 net sales 254,098 and FY2025 209,586 against the FY2026 10-K, accession 0000320193-26-000026, https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/aapl-20260926.htm ("iPhone" row of net sales by category).
- FY2018 net sales 164,888 (restated) against the FY2020 10-K, 0000320193-20-000096, and 166,699 (first reported) and units 217,722 against the FY2018 10-K, 0000320193-18-000145, https://www.sec.gov/Archives/edgar/data/320193/000032019318000145/a10-k20189292018.htm.
- FY2015 units 231,218 against the FY2017 10-K, 0000320193-17-000070.
- Q1 FY2026 net sales 85,269 against the Q1 FY2026 10-Q, 0000320193-26-000006, https://www.sec.gov/Archives/edgar/data/320193/000032019326000006/aapl-20251227.htm.
- No 10-K or 10-Q from FY2019 on reports iPhone units (the audit file has no units figure filed after 2018-11-05).
- The licence quote against https://www.sec.gov/about/privacy-information, section "Website Dissemination".
- Port check: every one of the 32 rows of the earlier version (`datasets/sec-filings` `data/apple-iphone/iphone-annual.csv`, live at datahub.io/datapressr/apple-iphone-sales) matches here after normalizing boolean capitalization, except for the FY2007 launch note wording ("late June 2007" is now "29 June 2007"); all 96 audit figures (fiscal year, measure, accession, value) match the FY rows of `data/iphone-all-reported.csv`. The quarterly file is new; the build checks every 10-Q year-to-date figure against the sum of the quarters.

## Added 9 December 2026: Apple total net sales, categories, regions, iPhone share

Claims (README "What stands out" bullets, Data, Series notes): the iPhone passed half of Apple's net sales in fiscal 2012 (50.3%) and has not been below half since (lowest, fiscal 2020, 50.2%); peak fiscal 2015, 66.3% ($155.0bn of $233.7bn); fiscal 2007 under 3% (2.6%), fiscal 2010 38.6%; since fiscal 2016 between 50.2% and 63.4%; fiscal 2026 53.1% ($254.1bn of $478.8bn). Fiscal 2026 mix: Services 25.8% ($123.3bn), Mac 7.9%, Wearables, Home and Accessories 7.4%, iPad 5.8%; Services 9.4% in fiscal 2013. Greater China 11.7% (fiscal 2011), 25.1% (2015, $58.7bn), 14.7% (2020), 17.2% (2026, $82.4bn); Americas 41.4% and Europe 26.6% in 2026. Net sales per iPhone (derived): $629 (2012), $671 (2015), $757 (2018; $766 on first-reported net sales). Totals restated in the January 2010 10-K/A: FY2007 24,006 to 24,578; FY2008 32,479 to 37,491; FY2009 36,537 to 42,905. Counts: 137 category rows (109 categories, 20 totals, 8 Mac components), 122 region rows, 20 share rows (all FY2007-FY2026), 837 audit figures from 21 filings (20 10-Ks and one 10-K/A, including the FY2005-FY2006 comparison years). Percentages are computed from the raw values and rounded once (the CSV's two-decimal shares are not re-rounded; e.g. FY2024 is 51.4%). Build checks (in `scripts/build-mix.mjs`): categories and regions add to the total in every filing, MD&A and notes tables agree, category and region totals agree, iPhone figures equal `iphone-annual.csv`.

Method: net sales by category and by segment are read from the MD&A tables of each 10-K and 10-K/A (three fiscal years each); each year's value is the one in the latest filing that reports it, `first_reported_value` the one under the same key in the first. The share is value / total from the same filing; the price is iPhone net sales x 1000 / units (thousands), rounded to a dollar.

Recompute (run in the dataset root):

```sh
node scripts/recompute-mix.mjs
```

Output:

```
{
  shares: '2007:2.6 2008:18.0 2009:30.4 2010:38.6 2011:42.5 2012:50.3 2013:53.4 2014:55.8 2015:66.3 2016:63.4 2017:60.8 2018:62.1 2019:54.7 2020:50.2 2021:52.5 2022:52.1 2023:52.3 2024:51.4 2025:50.4 2026:53.1',
  peak: [ '2015', '66.3', '155041', '233715' ],
  low2012on: [ '2020', '50.2' ],
  firstAbove50: '2012 50.3',
  allAboveHalfFrom2012: true,
  range2016on: [ '50.2', '63.4' ],
  y2007: '2.6',
  y2010: '38.6',
  y2026: [ '53.1', '254098', '478834' ],
  mix2026: 'services 123301 25.8; mac 37929 7.9; wearables_home_accessories 35577 7.4; ipad 27929 5.8',
  services2013: [ 16051, '9.4' ],
  greaterChina: '2011 12690 11.7; 2015 58715 25.1; 2020 40308 14.7; 2026 82378 17.2',
  americas2026: '41.4',
  europe2026: '26.6',
  asp: '2007:454 2008:580 2009:629 2010:630 2011:636 2012:629 2013:607 2014:603 2015:671 2016:645 2017:643 2018:757',
  asp2018_firstReported: '766',
  totalsRestated: '2007 24006->24578; 2008 32479->37491; 2009 36537->42905',
  rows: {
    category: 137,
    region: 122,
    share: 20,
    audit: 837,
    auditFilings: 21
  },
  iphoneRowsMatchAnnual: true,
  catSumsToTotal: true,
  regSumsToTotal: true
}
```

Things to check:

- FY2026 total 478,834 and categories (iPhone 254,098; Mac 37,929; iPad 27,929; Wearables, Home and Accessories 35,577; Services 123,301) and regions (Americas 198,083; Europe 127,604; Greater China 82,378; Japan 30,908; Rest of Asia Pacific 39,861) against the FY2026 10-K, 0000320193-26-000026.
- FY2015 total 233,715 and Greater China 58,715 against the FY2017 10-K, 0000320193-17-000070 (FY2015 column), and FY2011 Greater China 12,690 against the FY2013 10-K, 0001193125-13-416534.
- FY2008 total 37,491 (restated) against the FY2010 10-K, 0001193125-10-238044, and 32,479 (first reported) against the FY2008 10-K, 0001193125-08-224958.
- FY2013 Services 16,051 against the FY2015 10-K, 0001193125-15-356351.
- Units 217,722 (FY2018) and net sales 166,699 for the first-reported price: FY2018 10-K, 0000320193-18-000145.

Codex fact check (gpt-6.1-sol, read-only, 9 Dec 2026): first verdict FAIL on documentation only (FY2024 share double-rounded to 51.5% instead of 51.4%; README range 50-63% should be 50.2-63.4%; wording on first-reported years, causal wording on Greater China, row counts, 10-K/A count). All fixed above; 13 sampled rows across eras matched their filings.
