import { topics, vocabulary } from "./topics";

export type Venture = {
  name: string; source: string; affiliation: string; url: string; status: string;
  year: number | null; country: string; topics: string[]; event: string; experiment: string; entity: string;
};
type Example = Venture & { indexes:number[]; stratum:string; y:number };
const featureNames = vocabulary.map(x => x.topic);
const contextOnly = new Set(["campus","students","AI","business software"]);
const directories = ["Waterloo Velocity","Tech Launch Arizona","YC directory"];
const statuses = ["Inactive","Acquired","Public","Active"];

export function trainingSet(ventures: Venture[]) {
  const result:Example[] = [];
  const seen = new Set<string>();
  // Prefer the university listing if a venture occurs in both a university and general directory.
  for (const source of directories) for(const v of ventures) {
    if (v.source!==source || !v.year || v.year<2011 || v.year>2022 ||
        !statuses.includes(v.status) || !v.topics.length || seen.has(v.entity)) continue;
    const indexes = v.topics.map(t=>featureNames.indexOf(t)).filter(i=>i>=0);
    if(!indexes.length) continue;
    seen.add(v.entity);
    result.push({...v, indexes, stratum:source+" "+v.year, y:Number(v.status==="Inactive")});
  }
  return result;
}

// L2-regularised logistic regression. Fit a separate intercept for each source and entry year.
// The displayed direction uses only the topic coefficients, centred on the training cohort.
export function fit(rows:Example[]) {
  const n = featureNames.length;
  const groups = new Map<string,number>();
  const freq = Array<number>(n).fill(0);
  const samples=rows.map(({indexes,stratum,y})=>{
    if(!groups.has(stratum)) groups.set(stratum,groups.size+n);
    for(const i of indexes) freq[i]++;
    return { x:[...indexes,groups.get(stratum)!], y };
  });
  const weights=Array<number>(n+groups.size).fill(0);
  const counts=weights.map(()=>0);
  for(const {x} of samples) for(const i of x) counts[i]++;
  const intercept=Math.log((1+rows.filter(r=>r.y).length)/(1+rows.filter(r=>!r.y).length));
  for(let step=0;step<100;step++) {
    const grad=weights.map((w,i)=>w*(i<n ? 12 : 3));
    for(const {x,y} of samples){
      let z=intercept;
      for(const i of x) z+=weights[i];
      const error=1/(1+Math.exp(-z))-y;
      for(const i of x) grad[i]+=error;
    }
    for(let i=0;i<weights.length;i++) weights[i]-=.55*grad[i]/(counts[i]/4+(i<n ? 12 : 3));
  }
  const centre=freq.reduce((s,f,i)=>s+f*weights[i],0)/Math.max(1,rows.length);
  return (tags:string[])=>tags.reduce((s,t)=>s+(weights[featureNames.indexOf(t)]||0),-centre);
}

// Compare pairs only within the same programme and year. Every pair has one inactive listing.
export function evaluate(rows:Example[]) {
  const train=rows.filter(r=>Number(r.year) <= 2018);
  const test=rows.filter(r=>Number(r.year) > 2018);
  const predict=fit(train);
  const held=test.map(r=>({...r,value:predict(r.topics)}));
  function auc(subset:typeof held){
    let wins=0,pairs=0;
    for(const a of subset) if(a.y) for(const b of subset) if(!b.y && a.stratum===b.stratum){
      pairs++;
      wins+=a.value>b.value?1:a.value===b.value ? .5 : 0;
    }
    return {n:subset.length,pairs,auc:pairs?Number((wins/pairs).toFixed(3)):null};
  }
  return {train:train.length,test:auc(held),university:auc(held.filter(r=>r.source!=="YC directory"))};
}

// Every displayed example needs product overlap. "Students" by itself is too broad.
const campusSignals=new Set(["campus","students"]);
const weakWords=new Set(["AI","business software","productivity","students","campus","payments","delivery","marketplace","social","hardware","education"]);
function overlap(tags:string[], primary:string[], v:Venture){
  const shared=tags.filter(t=>v.topics.includes(t));
  if (!shared.some(t=>primary.includes(t))) return null;
  const score=shared.reduce((s,t)=>s+(campusSignals.has(t) ? .65 : weakWords.has(t) ? 1 : 1.6),0)
    /Math.sqrt((1+tags.length)*(1+v.topics.length));
  return {shared,score,v};
}
function unique<T extends {v:Venture}>(list:T[]){
  const seen=new Set<string>();
  return list.filter(({v})=>{if(seen.has(v.entity))return false; seen.add(v.entity); return true;});
}
export function createPredictor({ventures,date}:{ventures:Venture[];date:string}){
  const rows=trainingSet(ventures);
  const predict=fit(rows);
  const validation=evaluate(rows);
  const students=ventures.filter(v=>v.affiliation==="Student team").length;
  const universityRows=rows.filter(r=>r.source!=="YC directory").length;
  return (idea:string,audience:string)=>{
    const product=topics(idea);
    const tags=Array.from(new Set([...product,...topics(audience).filter(t=>campusSignals.has(t))]));
    const campus=tags.some(t=>campusSignals.has(t));
    const specific=product.filter(t=>!weakWords.has(t));
    const primary=specific.length?specific:product.filter(t=>!contextOnly.has(t));
    const rank=(pool:Venture[])=>pool.flatMap(v=>{
      const m=overlap(tags,primary,v);
      if(!m)return [];
      // When a specific subject is present, avoid matching on incidental secondary words.
      const match=m.shared.filter(t=>primary.includes(t)).length;
      if(primary.length>=4 && match<2)return [];
      return [m];
    }).sort((a,b)=>b.score-a.score || a.v.name.localeCompare(b.v.name));
    const matches=rank(ventures);
    const candidates=rank(rows);
    const support=candidates.length;
    const peers=candidates.slice(0,30);
    const counts={Active:0,Inactive:0,Acquired:0,Public:0};
    for(const {v} of peers)counts[v.status as keyof typeof counts]++;
    const linked=peers.filter(m=>m.v.source!=="YC directory").length;
    const reports=matches.filter(m=>m.v.event);
    const priority=(m:typeof matches[number])=>m.score+
      (m.v.affiliation==="Student team" ? .16:0)+(m.v.country==="India" ? .06:0);
    const academic=matches.filter(m=>m.v.affiliation==="Student team" || m.v.affiliation==="University programme")
      .sort((a,b)=>priority(b)-priority(a));
    const good=(s:string)=>["Acquired","Public","Expansion","Funding"].includes(s);
    const ended=(s:string)=>["Closed","Pilot ended"].includes(s);
    const pick=[
      reports.find(m=>ended(m.v.status)),
      reports.find(m=>good(m.v.status)),
      academic.find(m=>m.v.affiliation==="Student team" && !m.v.event),
      peers.find(m=>m.v.status==="Inactive"),
      peers.find(m=>good(m.v.status)),
      academic.find(m=>m.v.country==="India"&&!m.v.event),
    ].filter(m=>m!==undefined);
    const examples=unique([...pick,...reports,...academic,...matches]).slice(0,6).map(({v,shared})=>({
      name:v.name,source:v.source,url:v.url,status:v.status,year:v.year,country:v.country,
      affiliation:v.affiliation,event:v.event,experiment:v.experiment,shared,
    }));
    // Abstain on unfamiliar subjects and weak validation. This is a historical comparison only.
    const signal=predict(tags);
    const direction=support<12 || (validation.test.auc??0)<.55 ? "Insufficient evidence" :
      signal>.25 ? "More often inactive" : signal<-.25 ? "Less often inactive" : "Close to baseline";
    return {date,records:ventures.length,students,trainingSize:rows.length,universityRows,validation,
      tags,campus,support,counts,linked,direction,examples,
      peers:peers.map(({v,shared})=>({name:v.name,url:v.url,source:v.source,year:v.year,status:v.status,shared}))};
  };
}
export type Comparison = ReturnType<ReturnType<typeof createPredictor>>;
