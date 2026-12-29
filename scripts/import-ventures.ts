import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import sources from "../research/sources.json";
import events from "../research/events.json";
import { topics, vocabulary } from "../lib/topics";

const cache = process.argv[2];
type Source = keyof typeof sources;
const pages = {} as Record<Source, string>;
const html = (k: Source) => pages[k].replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
const clean = (s = "") => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g,"&")
  .replace(/&#x([\da-f]+);/gi, (_,n) => String.fromCodePoint(parseInt(n,16)))
  .replace(/&#(\d+);/g, (_,n) => String.fromCodePoint(Number(n))).replace(/&quot;/g,'"').replace(/\s+/g," ").trim();
const id = (s: string) => s.toLowerCase().replace(/\b(inc|corp|llc|pvt|ltd|limited)\b/g,"").replace(/[^a-z0-9]/g,"");
const domain = (s: string) => { try { return new URL(s).hostname.replace(/^www\./,""); } catch { return ""; } };
type RecordRow = {
  name: string; source: string; group: string; url: string; status: string; year: number | null;
  country: string; topics: string[]; event?: string; test?: string; website?: string;
};
const items: RecordRow[] = [];
function add(row: RecordRow) {
  assert(row.name && row.name.length < 160 && row.url.startsWith("https://"), "Invalid record in " + row.source);
  if(!row.year || row.year <= new Date().getUTCFullYear())items.push(row);
}
function student(k: Source, source: string, name: string, year: number | null, desc: string, country="India", group="Student team", status="Listed") {
  add({name, year, source, country, group, status, topics: topics(desc), url:sources[k]});
}
function universities() {
  for (const k of (Object.keys(sources) as Source[]).filter(k=>k.startsWith("venture"))) {
    const year=Number(sources[k].match(/\d{4}/)?.[0]);
    let n=0;
    for(const block of html(k).match(/<p\b[^>]*>[\s\S]*?<\/p>/gi)||[]){
      const lines=block.split(/<br\s*\/?>/gi).map(clean).filter(Boolean);
      if(!lines[0]?.includes("|") || lines.length<2 || !/<strong>/i.test(block) || !/^\s*<p[^>]*>\s*<strong>/i.test(block))continue;
      const name=lines[0].split("|")[0].trim();
      if(!name || /^(Principal|Team Members)/i.test(name)) continue;
      student(k,"VentureWell E-Team",name,year,lines.at(-1)!,"","Student team","Selected");
      n++;
    }
    assert(n>=8,"Review VentureWell page "+k+" parsed "+n);
  }
  const seen=new Set<string>();
  for(const table of html("skit").match(/<table[\s\S]*?<\/table>/gi)||[]){
    if(!/STARTUP NAME FOUNDER THEME|Start-ups\/Project Name Founder/i.test(clean(table)))continue;
    for(const row of table.match(/<tr[\s\S]*?<\/tr>/gi)||[]){
      const cells=row.match(/<td[\s\S]*?<\/td>/gi)?.map(clean);
      if(!cells?.[0])continue;
      if(cells[0].includes("Govt."))break;
      if(cells.length<3||seen.has(id(cells[0]))||/startup name|project name/i.test(cells[0])) continue;
      seen.add(id(cells[0]));
      student("skit","SKIT Jaipur",cells[0],null,cells[2],"India","University programme");
    }
  }
  for(const m of html("iitb").matchAll(/<h2><a href=[^>]*>(.*?)<\/a><\/h2>\s*<p>(\d{4})<br[^>]*>([\s\S]*?)<\/p>/gi))
    student("iitb","IIT Bombay DSSE",clean(m[1]).replace(" - Clean Technology",""),+m[2],clean(m[3]));
  for(const card of html("ms").split('<div class="card">').slice(1)) {
    const m = [...card.matchAll(/<p [^>]*>([^<]+)<\/p>/g)].slice(0,3).map(x=>clean(x[1]));
    if(!m[2]?.includes("·")) continue;
    student("ms","IIT Madras SIE",m[0], Number(m[2].split("·").at(-1)), m[2],"India","University programme", "Funding");
  }
  for(const k of ["rung","sid"] as const) {
    const table = html(k).match(/<table[\s\S]*?<\/table>/gi)?.find(t=>clean(t).includes(k==="rung"?"Student startups":"Name of the Startup"));
    for(const row of table?.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const cells = row.match(/<td[\s\S]*?<\/td>/gi)?.map(clean);
      if(!cells || !/^\d+\.?$/.test(cells[0]) || !cells[1]) continue;
      if(k==="rung") student(k,"Rungta University",cells[1],null,cells[2]);
      else student(k,"Siddhartha University",cells[1],null,cells.slice(5,7).join(" "),"India","University programme");
    }
  }
  for(let year=2016;year<=2025;year++){
    const k = ("mit"+(year-2000)) as Source;
    const teams=html(k).split(/<h1\b[^>]*>/i).slice(2);
    for (const block of teams) {
      const name=clean(block.split("</h1>")[0]);
      if(/(^Bill Aulet.*Opening|^Additional teams|^THIS is delta v|^2023 Cohort|Click to Subscribe)/i.test(name)) break;
      if(!name || /^(20\d\d Teams|Opening|FSA to Today|Bill Aulet|Welcome Remarks|\(formerly)/i.test(name)) continue;
      const desc=clean(block.split(/<\/h1>/i)[1]?.split(/<\/p>/i)[0]).slice(0,550);
      student(k,"MIT delta v",name,year,desc,"USA");
    }
  }
  const data=[...pages.claremont.matchAll(/self\.__next_f\.push\((\[.*?\])\)<\/script>/g)]
    .map(m=>JSON.parse(m[1])[1]).find(s=>typeof s==="string" && s.includes('"startups":['));
  for(const x of JSON.parse(data.slice(data.indexOf(":")+1))[3].startups)
    student("claremont","Claremont Accelerator",x.name,null,x.tagline+" "+x.body.slice(0,250),"USA","Student team",
      x.status==="active"?"Active":x.status==="inactive"?"Inactive":"Listed");
  for(const k of ["drf","drf2","drf3","drf4"] as const){
    for(const p of html(k).split('class="portfolio-name-card w-dyn-item"').slice(1)){
      const m=p.match(/aria-label="([^"]+)" href="([^"]+)"/);
      if(!m) continue;
      const tags=[...p.matchAll(/fs-list-field="category">([^<]+)/g)].map(x=>clean(x[1]));
      add({name:clean(m[1]),source:"Dorm Room Fund",group:"Student or alumni fund",year:null, country:"",
        status:"Listed",url:sources[k],website:domain(m[2]),topics:topics(tags.join(" "))});
    }
  }
}
function directories(){
  for (const k of (Object.keys(sources) as Source[]).filter(k=>k.startsWith("vel"))){
    for(const block of html(k).split('data-cms-nest="item"').slice(1)){
      const field=(s: string)=>clean(block.split('fs-cmsfilter-field="'+s+'"')[1]?.split(">")[1]?.split("<")[0]);
      const url=block.match(/href="(\/company\/[^"]+)"/)?.[1];
      if(!url || !field("company"))continue;
      const description=clean(block.match(/class="text_company_table description">([\s\S]*?)<\/div>/)?.[1]);
      add({name:field("company"),source:"Waterloo Velocity",group:"University programme",year:Number(field("year"))||null,
        status:field("Status")||"Listed",country:"",url:new URL(url,sources[k]).href,
        topics:topics(description+" "+field("Sector"))});
    }
  }
  for(const block of html("az").match(/<article[\s\S]*?<\/article>/gi)||[]){
    const name=clean(block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1]);
    const url=block.match(/<h3[^>]*><a href="([^"]+)"/)?.[1];
    if(!name || !url) continue;
    const status=clean(block.match(/tla-company-status[^>]*>([^<]+)/)?.[1]);
    const desc=clean(block.match(/field--name-body[^>]*>([\s\S]*?)<\/div>/)?.[1]);
    add({name,year:Number(block.match(/tla-year[^>]*>(\d{4})/)?.[1])||null,url:new URL(url,sources.az).href,
      group:"University programme",country:"",source:"Tech Launch Arizona",topics:topics(desc),
      status:/company-status-notes[^>]*><p>Acquired by/i.test(block)?"Acquired":status||"Listed"});
  }
  for(const x of JSON.parse(pages.yc)){
    const year=Number(x.batch.match(/\d{4}/)?.[0]);
    if(!year || !x.url?.startsWith("https://www.ycombinator.com/companies/"))continue;
    const label=topics([x.one_liner,x.industry,x.subindustry,...(x.tags||[])].join(" "));
    // A mention of a student audience does not establish the founders' university status.
    add({name:x.name.trim(),year,group:label.includes("campus")?"Campus product":"General",country:x.regions?.[0]||"",
      source:"YC directory",status:x.status,website:domain(x.website),url:x.url,topics:label});
  }
}
async function main(){
  for(const k of Object.keys(sources) as Source[]){
    if(cache)pages[k]=fs.readFileSync(path.join(cache,"research-"+k),"utf8");
    else {
      const r=await fetch(sources[k],{signal:AbortSignal.timeout(30000)});
      if(!r.ok)throw Error(k+" returned "+r.status);
      pages[k]=await r.text();
    }
  }
  universities();
  directories();
  for(const entry of events)add({...entry,source:"Case report"});
  const SQL=await initSqlJs();
  const db=new SQL.Database();
  db.run("CREATE TABLE metadata(collected TEXT, yc_updated TEXT, version INTEGER)");
  db.run("INSERT INTO metadata VALUES(?,?,1)",[new Date().toISOString().slice(0,10),JSON.parse(pages.ycmeta).last_updated.slice(0,10)]);
  db.run("CREATE TABLE ventures(id INTEGER PRIMARY KEY, name TEXT, source TEXT, affiliation TEXT, url TEXT, status TEXT, year INTEGER, country TEXT, topics TEXT, event TEXT, experiment TEXT, entity TEXT, UNIQUE(source,url,name))");
  const insert=db.prepare("INSERT OR IGNORE INTO ventures(name,source,affiliation,url,status,year,country,topics,event,experiment,entity) VALUES(?,?,?,?,?,?,?,?,?,?,?)");
  const counts:Record<string,number>={},statuses:Record<string,number>={};
  for(const row of items){
    assert(["Listed","Selected","Active","Inactive","Public","Acquired","Expansion","Funding","Closed","Pilot ended"].includes(row.status),row.source+" "+row.status);
    assert(!row.year || row.year>=1980 && row.year<=new Date().getUTCFullYear()+1);
    assert(row.topics.every(t=>vocabulary.some(x=>x.topic===t)));
    // Keep separate source observations. Collapse normalized names for neighbours.
    const nameKey=id(row.name);
    const entity=nameKey || row.url;
    insert.run([row.name,row.source,row.group,row.url,row.status,row.year,row.country,JSON.stringify(row.topics),row.event||"",row.test||"",entity]);
    if(!db.getRowsModified())continue;
    counts[row.source]=(counts[row.source]||0)+1;
    statuses[row.status]=(statuses[row.status]||0)+1;
  }
  insert.free();
  console.log(counts,statuses);
  const minimums:Record<string,number>={"IIT Bombay DSSE":25,"IIT Madras SIE":10,"Rungta University":20,"Siddhartha University":16,
    "MIT delta v":190,"Claremont Accelerator":18,"Waterloo Velocity":620,"Tech Launch Arizona":150,"YC directory":6000,"Dorm Room Fund":290,"Case report":24,"SKIT Jaipur":20,"VentureWell E-Team":280};
  for(const [source,n] of Object.entries(minimums))assert(counts[source]>=n,"Review source format for "+source);
  const file="research/ventures.sqlite";
  fs.writeFileSync(file+".tmp",db.export());
  db.close();
  fs.renameSync(file+".tmp",file);
}
main().catch(e=>{console.error(e);process.exitCode=1});
