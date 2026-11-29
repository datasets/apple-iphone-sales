Apple's iPhone sales from its own filings with the US Securities and Exchange Commission (SEC): net sales by fiscal year and quarter from FY2007 to FY2026, and units sold from FY2007 to FY2018. **Units are a closed series: Apple stopped reporting how many iPhones it sells after fiscal 2018.** The annual and quarterly files retain the latest available values alongside first-reported values; Q4 values are derived. The audit file preserves individual reported observations. Every row cites its source filing. In fiscal 2026 (the year to 26 September 2026) iPhone net sales were $254.1 billion.

## What stands out

iPhone net sales were $254.1 billion in fiscal 2026, 54.1% more than the $164.9 billion of fiscal 2018, the last year Apple said how many iPhones it sold (217.7 million). Fiscal 2026 has the highest net sales in FY2007-FY2026 and is 21.2% above fiscal 2025 ($209.6 billion). Its quarter ended 27 December 2025, $85.3 billion, has the highest quarterly net sales in Q3 FY2007-Q4 FY2026, including derived Q4 values. Among reported fiscal years FY2007-FY2018, units peaked in fiscal 2015 at 231.2 million; fiscal 2018 was 5.8% below that. Because Apple no longer reports units, its filings cannot tell you how much of the growth since 2018 came from selling more iPhones and how much from higher prices. (FY2018 net sales are on the basis Apple has used since FY2019; as first reported they were $166.7 billion, which makes the rise 52.4%.)

## Data

- [`data/iphone-annual.csv`](data/iphone-annual.csv): one row per fiscal year and measure, 32 rows.
  - `net_sales`: FY2007 to FY2026, in USD millions.
  - `units_sold`: FY2007 to FY2018, in thousands of units. Closed series (see the end note below).
  - `value` is the figure in the latest 10-K that reports the year; `first_reported_value` and `first_reported_accession` give the figure as first filed, and `restated` flags where they differ.
- [`data/iphone-quarterly.csv`](data/iphone-quarterly.csv): one row per fiscal quarter and measure, 124 rows: net sales from Q3 FY2007 to Q4 FY2026 and units from Q3 FY2007 to Q4 FY2018. Q1 to Q3 come from the 10-Qs. Q4 is derived (`derived` = true) from annual and Q1-Q3 figures in the filings used here, using one reporting basis: the fiscal-year figure in the 10-K minus Q1 to Q3. `sums_to_annual` says whether a year's four quarters add up to the annual file's figure (see Restatements).
- [`data/iphone-all-reported.csv`](data/iphone-all-reported.csv): audit file with every iPhone figure in every 10-K, 10-K/A and 10-Q since July 2007 (394 figures from 79 filings), including each filing's comparison periods and year-to-date figures.

| Fiscal year | iPhone units (m) | iPhone net sales ($bn) |
|---|---|---|
| 2007 | 1.4 | 0.6 |
| 2008 | 11.6 | 6.7 |
| 2009 | 20.7 | 13.0 |
| 2010 | 40.0 | 25.2 |
| 2011 | 72.3 | 46.0 |
| 2012 | 125.0 | 78.7 |
| 2013 | 150.3 | 91.3 |
| 2014 | 169.2 | 102.0 |
| 2015 | 231.2 | 155.0 |
| 2016 | 211.9 | 136.7 |
| 2017 | 216.8 | 139.3 |
| 2018 | 217.7 (last reported) | 164.9 |
| 2019 | not reported | 142.4 |
| 2020 | not reported | 137.8 |
| 2021 | not reported | 192.0 |
| 2022 | not reported | 205.5 |
| 2023 | not reported | 200.6 |
| 2024 | not reported | 201.2 |
| 2025 | not reported | 209.6 |
| 2026 | not reported | 254.1 |

## End of the units series

The FY2018 10-K (filed 5 November 2018) is the last annual report with iPhone units, and the Q3 FY2018 10-Q the last quarterly one; Q4 FY2018 (46.9 million) is derived from the two. From Q1 FY2019 Apple reports only net sales by product category. Unit figures for later years that you may see elsewhere (IDC, Counterpoint, Canalys) are third-party estimates, not SEC data, and are not in this dataset.

## Series notes

- **Fiscal years:** Apple's fiscal year ends on the last Saturday of September, so FY2026 ended on 26 September 2026 (`fiscal_year_end` and `quarter_end` give each date). FY2012, FY2017 and FY2023 had 53 weeks, with the extra week in the December quarter (Q1). The iPhone went on sale on 29 June 2007, so Q3 FY2007 (to 30 June 2007) covers two days and FY2007 about three months.
- **Labels:** the net sales line was "iPhone and related products and services" up to the FY2012 10-K and "iPhone" from FY2013. The units line moved from "iPhone unit sales" to "iPhone units sold" to "iPhone" under "Unit Sales by Product". `label_as_reported` preserves the row wording with registered-trademark symbols and trailing footnote markers removed.
- **Restatements:** Apple restated iPhone net sales three times, and the annual file uses the latest figure, so **its numbers differ from sources that quote first-reported figures** (for example FY2008 $1.8bn, FY2012 $80.5bn, FY2018 $166.7bn). Those are kept in `first_reported_value`.
  - January 2010 10-K/A: FY2007 to FY2009 restated for new revenue-recognition rules. iPhone revenue had first been recognised over 24 months under subscription accounting; FY2008 went from $1,844m to $6,742m.
  - FY2013 10-K: iPhone accessories moved to a separate line, and FY2011 and FY2012 were restated (FY2012 from $80,477m to $78,692m). FY2010 was not, so **FY2010 to FY2011 is a basis break**.
  - FY2019 10-K: the deferred value of Maps, Siri and free iCloud services bundled with iPhone moved to Services, and FY2017 and FY2018 were restated (FY2018 from $166,699m to $164,888m). FY2016 was not, so **FY2016 to FY2017 is a basis break**.
  - To bridge a break, use the audit file: FY2011 and FY2012 appear on both the old and FY2013 bases, and FY2017 and FY2018 on both the old and FY2019 bases.
- **Quarters and restatements:** each year's four quarters are on one reporting basis. Apple restated the quarters of FY2009, FY2012 and FY2018 (in the next year's 10-Qs), so those quarters carry the restated figures and sum to the annual file. It did not restate the quarters of FY2007, FY2008, FY2011 and FY2017, so those stay on the basis first reported and sum to the first-reported annual figure (`sums_to_annual` = false; the note gives the sum). For example, FY2008's quarters sum to $1,844m, not the restated $6,742m.
- **Units were never restated.** For FY2017 and FY2018, though, net sales in the annual file are on the FY2019 basis while units come from the FY2018 10-K, so sales divided by units is not quite average selling price on Apple's original basis.

## How it is built

`scripts/fetch.mjs` lists Apple's filings (CIK 0000320193) from the EDGAR submissions API, downloads every 10-K, 10-K/A, 10-Q and 10-Q/A filed since July 2007 (80 filings), and keeps each table with an iPhone row in `archive/extracts/`, with each document's sha256 in `archive/filings.csv`. `scripts/build.mjs` rebuilds the three CSVs from `archive/` alone. It reads the "net sales by category" (earlier "by product") and "unit sales by product" tables in each filing's MD&A and notes, and stops if two tables in one filing disagree, if a 10-Q's year-to-date figure is not the sum of the quarters, or if a year's quarters are on a mix of reporting bases. The one 10-Q/A (April 2009) has no iPhone table and is not used.

## Earlier version

This dataset was first published as [datahub.io/datapressr/apple-iphone-sales](https://datahub.io/datapressr/apple-iphone-sales) (built in a research repository on 20-21 November 2026, annual figures only). This is its maintained home: the same method, rebuilt so that it refetches from EDGAR on a schedule, with quarterly figures from the 10-Qs added. Every one of the earlier version's 32 annual rows (value, first-reported value, accessions, restated flag) and 96 audit figures is the same here. In the earlier version every net-sales figure from FY2008 on was also checked against the iPhone fact in each filing's XBRL (51 values, all matching), and an independent check of 12 sampled rows passed.

## Source and licence

Apple Inc. filings on SEC EDGAR (CIK 0000320193): https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0000320193. Filings found through the EDGAR submissions API, https://data.sec.gov/submissions/CIK0000320193.json. Retrieved 29 November 2026.

Licence: public domain factual sales figures (`other-pd`). Source: Apple Inc., via SEC EDGAR. This label does not assert that Apple's complete filings are public domain. Net sales and unit counts are facts, which US copyright does not protect. The SEC says: "Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC's permission. Please consider appropriate citation to the SEC as the source." (https://www.sec.gov/about/privacy-information). Source: Apple Inc. filings with the US Securities and Exchange Commission.

This dataset is updated quarterly: a scheduled job refetches Apple's filings from EDGAR after each 10-Q and 10-K (on the 10th of February, May, August and November) and commits when the data change.
