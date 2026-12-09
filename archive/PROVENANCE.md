# Provenance

Retrieved 2026-11-29 (extracts for the category and region files re-extracted from the same cached filings on 2026-12-09; every filing's sha256 is unchanged) by `scripts/fetch.mjs` from SEC EDGAR, with 250 ms between requests (at most 4 a second; SEC's limit is 10). Publisher of the filings: Apple Inc. (CIK 0000320193), filed with the US Securities and Exchange Commission.

## User-Agent

SEC requires a User-Agent that names a contact email and returns HTTP 403 to the DataHub house User-Agent (`datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; checked on 29 November 2026 against an Apple filing index on www.sec.gov). EDGAR requests therefore send `DataHub Research hello@datahub.io`, the User-Agent approved for SEC by Rufus Pollock on 20 November 2026 (Factory `docs/dataset-flow.md`, "Fetching"). No personal name or email is sent.

## What was fetched

1. The filing list: https://data.sec.gov/submissions/CIK0000320193.json and the older pages it links.
2. Every 10-K, 10-K/A, 10-Q and 10-Q/A filed since 1 July 2007 (the iPhone went on sale on 29 June 2007): the primary document. That is 80 filings: 20 10-Ks (FY2007 to FY2026), one 10-K/A (FY2009, filed 25 January 2010, restating FY2007 to FY2009), 58 10-Qs (Q3 FY2007 to Q3 FY2026) and one 10-Q/A (Q2 FY2009, filed 27 April 2009, which has no iPhone table).

`filings.csv` lists all 80: accession, form, filing date, period end, document name, URL, byte size and sha256 of the document as downloaded, the extract file, and a note where nothing was extracted. The raw documents (about 95 MB) are not kept; they are cached in `cache/` (git-ignored) and can be fetched again from the URLs, and the sha256 shows whether a document has changed.

## Extracts (`extracts/<accession>.txt`)

For each document, every HTML table that has a row starting "iPhone" (in 10-Ks also every table with a row starting "Americas", added on 9 December 2026 for the net sales by region tables, which have no iPhone row from the FY2019 10-K), after `TABLE n` (n is the table's position in the document), one row per line, cells separated by tabs, empty cells dropped, entities decoded (including the Windows-1252 references such as `&#151;` for an em dash in the 2007-2009 filings). These are the MD&A tables of net sales by category (earlier "by product") and unit sales by product, and the matching tables in the notes. `scripts/build.mjs` (iPhone files) and `scripts/build-mix.mjs` (Apple total, category and region files) read only these files. The category and region tables are the MD&A tables "net sales by product/category" and "net sales by operating/reportable segment"; each filing's notes tables are used as a cross-check.

`sources.json` records the retrieval date, User-Agent and counts.

## Licence

`pages/sec-privacy-information.html` is the SEC's "Privacy and Information Handling" page, https://www.sec.gov/about/privacy-information (sha256 `db549fd9d5146d1ae57e993a9af90199a0f41414754611117e8deea722485ca7`). Its section "Website Dissemination" says (quoted verbatim):

> Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC’s permission. Please consider appropriate citation to the SEC as the source.

The filings are Apple's documents, made public through EDGAR. The dataset takes from them only iPhone net sales and unit figures, with the row labels as reported, which are facts and not protected by US copyright. On that basis the data are labelled public domain (`other-pd`), with the SEC and Apple's filings cited as the source. The earlier version of this dataset (datahub.io/datapressr/apple-iphone-sales) used ODC-PDDL-1.0 for the same reasoning; `other-pd` is used here because the public-domain status comes from the nature of the data and the SEC's statement rather than from a dedication by the publisher. The CSVs are DataHub's compilation, not an official Apple or SEC product.
