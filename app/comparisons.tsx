import {useState} from "react";
import { ExternalLink, GraduationCap } from "lucide-react";
import type { Comparison } from "@/lib/prediction";

const colors = { Active:"#2563eb", Inactive:"#e88b32", Acquired:"#15996c", Public:"#8062ce" };
const fmt = (v:number) => v.toLocaleString("en-IN");
export function Comparisons({data:d}:{data:Comparison}) {
  const [filter,setFilter]=useState("");
  const n=d.peers.length;
  return <section className="group-section research">
    <h3 className="section-title"><GraduationCap size={20}/>Historical comparisons</h3>
    <p className="fine-print">{fmt(d.records)} source records · {fmt(d.students)} student team records · {d.date}</p>
    <div className="inset mt-4">
      <h4>{n ? "Directory status of "+n+" similar ventures" : "No close matches"}</h4>
      {n>0 && <>
        <div className="flex gap-px rounded-full overflow-hidden my-3 h-2.5" aria-hidden>
          {Object.entries(colors).map(([k,color])=>{
            const count=d.counts[k as keyof typeof colors];
            return count>0 && <span key={k} style={{flex:count,background:color}}/>;
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {Object.entries(colors).map(([k,color])=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(filter===k?"":k)} className="flex items-center gap-1.5 aria-pressed:underline">
            <span style={{background:color}} className="h-2 w-2 rounded-full"/>{k} <b>{d.counts[k as keyof typeof colors]}</b>
          </button>)}
        </div>
        {filter && <div className="mt-3">{d.peers.filter(v=>v.status===filter).map(v=><a className="block underline" key={v.url+v.name} href={v.url} target="_blank" rel="noopener noreferrer">{v.name} · {v.shared.join(", ")}</a>)}{!d.peers.some(v=>v.status===filter) && "No matches with this status."}</div>}
        <p className="fine-print mt-2">Closed cases are separate from directory inactivity. {d.linked} from university programmes. Inactive listings can include dormant ventures. An acquisition alone tells us little about profitability.</p>
      </>}
      <p className="mt-3"><strong>Historical model · {d.direction}</strong></p>
      <p>{d.direction==="Insufficient evidence" ? "The model needs at least 12 topic matches. Try describing the product and its main use." :
        "This compares the topics in your idea with the model’s baseline across all eligible directories."}</p>
      <p className="fine-print mt-2">University results were too weak for a college forecast. This comparison leaves your rules score unchanged.</p>
    </div>
    {d.examples.length>0 && <h4 className="mt-5">Cases to explore</h4>}
    {d.examples.map((v,i)=><details key={v.url+v.name} open={i<2} className="py-3 border-b border-slate-400/25">
      <summary className="cursor-pointer font-semibold">{v.name} <span className="font-normal">· {v.status}{v.year?" · "+v.year:""}</span></summary>
      <p className="fine-print mt-2">{v.affiliation} · Shared topics — {v.shared.join(", ")}</p>
      {v.event && <p className="mt-2">{v.event}</p>}
      {!v.experiment && <p>Compare how each project reaches users interested in {v.shared.join(", ")} before assuming similar demand.</p>}
      {v.experiment && <p><strong>Suggested check</strong> — {v.experiment}</p>}
      <a className="link mt-2" href={v.url} target="_blank" rel="noopener noreferrer">{v.source==="Case report"?new URL(v.url).hostname:v.source} <ExternalLink size={13}/></a>
    </details>)}
    <details className="mt-4">
      <summary className="cursor-pointer text-brand font-semibold">How the model works and sources</summary>
      <p className="mt-3">The model learned from {fmt(d.trainingSize)} listings in 2011–2022, including {d.universityRows} university programme records. It compares the topics associated with inactive listings against active, acquired and public ones, accounting for programme and year.</p>
      <p className="mt-2">On later cohorts, ranking AUC was {d.validation.test.auc} overall and {d.validation.university.auc} for university programmes. A random ranking scores 0.5. These selected programmes may differ from your market.</p>
      <p className="mt-2">The chart shows up to 30 closest matches from {d.support} eligible listings. The separate examples favour student ventures and documented milestones. Listed or selected means the source confirms participation only. Case years refer to events. Other years refer to programme records.</p>
      {d.peers.map(v=><a key={v.url} href={v.url} className="link mt-2 block" style={{display:"flex"}} target="_blank" rel="noopener noreferrer">{v.name} · {v.source} · {v.year} · {v.status} <ExternalLink size={12}/></a>)}
    </details>
  </section>;
}
