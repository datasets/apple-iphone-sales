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
