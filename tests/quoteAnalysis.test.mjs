import test from 'node:test';
import assert from 'node:assert/strict';
import {analyseQuote,matchedScan,reconcile} from '../src/lib/quoteAnalysis.js';

const estimate={price_low:280,price_average:350,price_high:420};
const scan={service_type:"Service",total_quoted:495,gst_included:true,
 line_items:["Oil","Filter","Air filter","Labour"].map((description,i)=>({description,quoted_price:[140,45,90,220][i]}))};
const draft={estimate,components:scan.line_items.map((l,i)=>({item:l.description,estimate_aud:[100,30,55,165][i],indexes:[i]}))};
const manual={...draft,components:draft.components.map(c=>({...c,indexes:[]}))};
const urls=['https://one.example/item','https://two.example/price'];
const web={australian_benchmark:estimate,source_urls:urls,retrieved_urls:urls,comparable:true};
test("Cent arithmetic, biggest contributing line, counter and meter",()=>{
 const r=reconcile(draft,web,scan,495);
 assert.match(r.summary,/Labour is \$55 above/);
 assert.equal(r.counter_offer,350);
 assert.equal(r.verdict,'high');
 assert.equal(r.bs_meter,8);
 assert.match(r.whats_included[0].description,/Quoted \$140. Estimated \$100/);
});
test("Do not attribute unreconciled amounts, GST or altered scope",()=>{
 assert.equal(matchedScan(scan,{},495,"Brakes"),null);
 assert.equal(matchedScan(scan,{},490,"Service"),null);
 for(const input of [{...scan,gst_included:null},{...scan,line_items:scan.line_items.map(l=>({...l,quoted_price:1}))}]){
 const r=reconcile(draft,web,input,495);
 assert.equal(r.counter_offer,null);
 assert.doesNotMatch(r.whats_included[0].description,/Quoted/);
 }
});
test("Do not use unsupported citations or recommend a higher price",()=>{
 for (const m of [null,{...web,retrieved_urls:[]},{...web,comparable:false},{...web,retrieved_urls:[urls[0]]}]){
 assert.equal(reconcile(draft,m,scan,495).counter_offer,null);
 }
 assert.equal(reconcile(manual,web,null,340).counter_offer,null);
 assert.equal(reconcile(manual,web,null,null).quoted_price,null);
 assert.throws(()=>reconcile(manual,null,null,1000));
});
test("Reject duplicated items, mismatched sums, reversed and disjoint ranges",()=>{
 assert.throws(()=>reconcile({...draft,components:[...draft.components,draft.components[0]]},web,scan,495));
 assert.throws(()=>reconcile({...draft,estimate:{...estimate,price_average:400}},web,scan,495));
 assert.throws(()=>reconcile({...draft,estimate:{...estimate,price_high:290}},web,scan,495));
 assert.throws(()=>reconcile(draft,{...web,australian_benchmark:{price_low:600,price_average:650,price_high:700}},scan,495));
});
test("Both calls exclude submitted prices and web call excludes raw lines",async()=>{
 const prompts=[];
 await analyseQuote(async opts=>{prompts.push(opts.prompt);return opts.add_context_from_internet?web:draft;},'Service',scan,495);
 assert.equal(prompts.length,2);
 for (const prompt of prompts) assert.doesNotMatch(prompt,/495|140|220|quoted_price/);
 assert.doesNotMatch(prompts[1],/Work lines/);
});
