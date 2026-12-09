// Recompute every number the README and FACT.md quote about Apple's total, categories, regions, iPhone share and price.
//   node scripts/recompute-mix.mjs   (run in the dataset root)
import fs from "fs";
import {parseCsv} from "./lib.mjs";const rd=f=>parseCsv(fs.readFileSync(f,"utf8"));
const C=rd("data/apple-net-sales-by-category-annual.csv"),G=rd("data/apple-net-sales-by-region-annual.csv"),S=rd("data/iphone-share-of-apple-annual.csv"),U=rd("data/apple-net-sales-all-reported.csv");
const p=(n,d)=>(100*n/d).toFixed(1);
const cat=(y,k)=>+C.find(r=>+r.fiscal_year==y&&r.category==k).value;
const reg=(y,k)=>+G.find(r=>+r.fiscal_year==y&&r.region==k).value;
const tot=y=>cat(y,"total");
const peak=S.reduce((a,b)=>+b.iphone_share_pct>+a.iphone_share_pct?b:a);
const post=S.filter(r=>+r.fiscal_year>=2012);const low=post.reduce((a,b)=>+b.iphone_share_pct<+a.iphone_share_pct?b:a);
const post15=S.filter(r=>+r.fiscal_year>=2016);
console.log({
 shares:S.map(r=>r.fiscal_year+":"+(100*r.iphone_net_sales/r.apple_total_net_sales).toFixed(1)).join(" "),
 peak:[peak.fiscal_year,(100*peak.iphone_net_sales/peak.apple_total_net_sales).toFixed(1),peak.iphone_net_sales,peak.apple_total_net_sales],
 low2012on:[low.fiscal_year,(100*low.iphone_net_sales/low.apple_total_net_sales).toFixed(1)],
 firstAbove50:post[0].fiscal_year+" "+(+post[0].iphone_share_pct).toFixed(1),
 allAboveHalfFrom2012:post.every(r=>+r.iphone_share_pct>50),
 range2016on:[Math.min(...post15.map(r=>+r.iphone_share_pct)).toFixed(1),Math.max(...post15.map(r=>+r.iphone_share_pct)).toFixed(1)],
 y2007:(+S[0].iphone_share_pct).toFixed(1), y2010:(+S[3].iphone_share_pct).toFixed(1), y2026:[(+S.at(-1).iphone_share_pct).toFixed(1),S.at(-1).iphone_net_sales,S.at(-1).apple_total_net_sales],
 mix2026:["services","mac","wearables_home_accessories","ipad"].map(k=>k+" "+cat(2026,k)+" "+p(cat(2026,k),tot(2026))).join("; "),
 services2013:[cat(2013,"services"),p(cat(2013,"services"),tot(2013))],
 greaterChina:[2011,2015,2020,2026].map(y=>y+" "+reg(y,"greater_china")+" "+p(reg(y,"greater_china"),tot(y))).join("; "),
 americas2026:p(reg(2026,"americas"),tot(2026)),europe2026:p(reg(2026,"europe"),tot(2026)),
 asp:S.filter(r=>r.iphone_asp_usd).map(r=>r.fiscal_year+":"+r.iphone_asp_usd).join(" "),
 asp2018_firstReported:(166699*1000/217722).toFixed(0),
 totalsRestated:["2007","2008","2009"].map(y=>y+" "+C.find(r=>r.fiscal_year==y&&r.category=="total").first_reported_value+"->"+C.find(r=>r.fiscal_year==y&&r.category=="total").value).join("; "),
 rows:{category:C.length,region:G.length,share:S.length,audit:U.length,auditFilings:new Set(U.map(r=>r.accession)).size},
 iphoneRowsMatchAnnual:(()=>{const A=rd("data/iphone-annual.csv").filter(r=>r.measure=="net_sales");return A.every(r=>cat(+r.fiscal_year,"iphone")==+r.value)})(),
 catSumsToTotal:[...new Set(C.map(r=>r.fiscal_year))].every(y=>C.filter(r=>r.fiscal_year==y&&r.row_type=="category").reduce((s,r)=>s+ +r.value,0)==tot(+y)),
 regSumsToTotal:[...new Set(G.map(r=>r.fiscal_year))].every(y=>G.filter(r=>r.fiscal_year==y&&r.region!="total").reduce((s,r)=>s+ +r.value,0)==+G.find(r=>r.fiscal_year==y&&r.region=="total").value)
});
