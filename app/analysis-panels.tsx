import { useEffect, useState } from "react";
import {
  AlertTriangle, ArrowRight, BadgeIndianRupee, Check, ChevronDown, Clock3, CodeXml,
  Crosshair, Lightbulb, PencilLine, RotateCw, Search, ShieldCheck, TrendingUp,
} from "lucide-react";
import type { AnalysisReport, Idea } from "@/lib/report";
import { List } from "./overview";

type PanelProps = { report: AnalysisReport };

export function Experts({ report }: PanelProps) {
  const panels = [
    ["The Critic", Search, report.experts.critic],
    ["The Investor", BadgeIndianRupee, report.experts.investor],
    ["The Technical Mentor", CodeXml, report.experts.technicalMentor],
  ] as const;
  return (
    <>
      <h3 className="panel-title">Three expert perspectives</h3>
      <p className="fine-print">Three perspectives on the assumptions, costs and work behind your idea.</p>
      {panels.map(([name, Icon, view]) => (
        <article key={name} className="expert">
          <span className="icon-tile"><Icon size={20}/></span>
          <div>
            <h4 className="text-brand">{name}</h4>
            <h3>{view.headline}</h3>
            <List items={view.points}/><p className="mt-3 font-semibold">{view.question}</p><p>{view.action}</p>
          </div>
        </article>
      ))}
    </>
  );
}

export function Simulator({ report, time, active }: PanelProps & {time:string;active:boolean}) {
  const [playing,play]=useState(false);
  const [step,show]=useState(-1);
  const duration=time.match(/^(\d+(?:\.\d+)?)\s*(hour|day|week|month|year)/i);
  const units=Number(duration?.[1] || 0);
  const days=units*({hour:1/24,day:1,week:7,month:30,year:365}[duration?.[2]?.toLowerCase() || "day"] || 1);
  const [index, setIndex] = useState<number | null>(0);
  useEffect(()=>{
    if(!playing || !active) return;
    const timer=setTimeout(()=>{
      if(step>=2) play(false);
      else {show(step+1);setIndex(step+1);}
    },1800+Math.min(days*35,3000));
    return ()=>clearTimeout(timer);
  },[playing,step,days,active]);
  function start(){show(0);setIndex(0);play(true);}
  return (
    <>
      <h3 className="panel-title">Failure simulator</h3>
      <p className="fine-print">Hypothetical sequence · {days ? time : "timeline unspecified"}</p>
      <div className="flex gap-3 mt-4 screen-only">
        <button className="primary" onClick={()=>playing ? play(false) : step<0 || step===2 ? start() : play(true)}>{playing?"Pause":step<0 || step===2?"Simulate Failure":"Resume"}</button>
        <button className="link" onClick={start}>Restart</button>
      </div>
      <div className="mt-5">
        {report.failureScenarios.map((scenario, i) => (
          <article key={i} hidden={step>=0 && step<i} className="scenario fold print-all">
            <button onClick={() => setIndex(index === i ? null : i)} aria-expanded={index === i}>
              <span className="icon-tile">0{i+1}</span>
              <span className="grow"><small className="block text-brand">{days ? "By "+Number((units*(i+1)/3).toFixed(2))+" "+duration?.[2]+"s" : ["Discovery","Pilot","Repeat"][i]} · {[report.metrics.marketCompetition,report.metrics.resourceRequirements,report.metrics.financialFeasibility][i].level}</small>{scenario.title}</span>
              <ChevronDown size={18}/>
            </button>
            <div hidden={index !== i} className="fold-body print-all">
              <h4>Cause of failure</h4><p>{scenario.cause}</p>
              <h4>Early warning signs</h4><List items={scenario.warningSigns}/>
              <h4>Potential consequences</h4><p>{scenario.consequences}</p>
              <div className="inset positive mt-4">
                <h4><ShieldCheck size={16}/>Prevention strategy</h4>
                <p>{scenario.prevention}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

const quadrants = [
  ["strengths", "Strengths", TrendingUp, "What can you build on first?"],
  ["weaknesses", "Weaknesses", AlertTriangle, "What could you fix before launch?"],
  ["opportunities", "Opportunities", Lightbulb, "What could you test next?"],
  ["threats", "Threats", Crosshair, "Which external changes should you watch?"],
] as const;

export function Swot({ report }: PanelProps) {
  const [focus, setFocus] = useState("");
  return (
    <>
      <h3 className="panel-title">SWOT analysis</h3>
      <p className="fine-print">Select a quadrant to focus on one question. Select it again to see all four.</p>
      <div className={`quadrants ${focus ? "focused" : ""}`}>
        {quadrants.map(([key, title, Icon, question]) => (
          <section key={key} className={key + (focus === key ? " selected" : "")}>
            <button aria-expanded={!focus || focus === key} aria-pressed={focus === key}
              onClick={() => setFocus(focus === key ? "" : key)}>
              <Icon size={18}/><span className="grow">{title}</span><ChevronDown size={16}/>
            </button>
            <div hidden={!!focus && focus !== key} className="print-all">
              <h4>{question}</h4>
              <List items={report.swot[key]}/>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

export function Improver({ report, input, run }: PanelProps & { input: Idea; run: (idea: Idea) => void }) {
  const improved = report.improvedIdea;
  const [draft, setDraft] = useState(improved.fullDescription);
  const changed = draft !== improved.fullDescription;
  const invalid = draft.trim().length < 20 || draft.length > 3000;
  return (
    <>
      <h3 className="panel-title">Idea improver</h3>
      <p className="fine-print">{improved.oneLiner}</p>
      <div className="comparison split mt-5">
        <div className="inset">
          <h4>Original idea</h4>
          <p className="whitespace-pre-wrap">{input.idea}</p>
        </div>
        <div className="inset revision">
          <h4><label htmlFor="improved">Improved idea</label><PencilLine size={15}/></h4>
          <textarea id="improved" maxLength={3000} rows={7} aria-invalid={invalid} value={draft}
            onChange={e => setDraft(e.target.value)}/>
          <p className="print-only whitespace-pre-wrap">{draft}</p>
          {changed && <button className="link mt-2 text-xs screen-only" onClick={() => setDraft(improved.fullDescription)}>
            <RotateCw size={13}/>Reset edits
          </button>}
          {invalid && <p className="input-error screen-only" role="alert">Use 20–3,000 characters.</p>}
        </div>
      </div>
      <div className="screen-only mt-4">
        <button className="primary w-full" disabled={invalid}
          onClick={() => run({ ...input, idea: draft.trim() })}>Re-analyse this version <ArrowRight size={17}/></button>
        <p className="fine-print mt-2">Uses the audience, budget, team and timeline from this report. {changed && "The comparison below reflects the initial suggestion."}</p>
      </div>
      <div className="split mt-6">
        <div><h4>What changed</h4><List items={improved.changes}/></div>
        <div><h4>Risks addressed · verify in pilot</h4><List items={improved.reducedRisks}/></div>
        <div><h4>Remaining problems</h4><List items={improved.remainingProblems}/></div>
        <div><h4>New trade-offs</h4><List items={improved.tradeoffs}/></div>
      </div>
      <section className="group-section">
        <h3 className="section-title">Alternative approaches</h3>
        {report.alternatives.map((option, i) => (
          <article key={i} className="inset mt-3">
            <h4>{option.title}</h4>
            <p>{option.description}</p>
            <p className="mt-2"><strong>Trade-off</strong> · {option.tradeoff}</p>
          </article>
        ))}
      </section>
    </>
  );
}

export function Experiment({ report }: PanelProps) {
  const test = report.validationExperiment;
  const [done, setDone] = useState<number[]>([]);
  return (
    <>
      <h3 className="panel-title">24-hour validation test</h3>
      <div className="inset mt-5">
        <h4><Clock3 size={16}/>Assumption to test</h4>
        <p>{test.hypothesis}</p>
      </div>
      <div className="mt-6 mb-2 flex justify-between items-center gap-4">
        <h3 className="section-title">Experiment checklist</h3>
        <span className="fine-print" aria-live="polite">{done.length} of {test.steps.length} done</span>
      </div>
      <div className="rail mb-3"><span style={{width:100*done.length/Math.max(test.steps.length,1)+"%",background:"var(--blue)"}}/></div>
      {test.steps.map((step, i) => (
        <label className="step" key={i}>
          <input type="checkbox" checked={done.includes(i)}
            onChange={e => setDone(e.target.checked ? [...done, i] : done.filter(id => id !== i))}/>
          <span><Check size={14}/></span>{step}
        </label>
      ))}
      <div className="inset positive mt-5"><h4><Crosshair size={17}/>Proposed target</h4>{test.target}</div>
      <div className="mt-6"><h4>How to interpret the result</h4><p>{test.signals}</p></div>
      <div className="mt-6"><h4>Next steps</h4><List items={test.nextSteps}/></div>
    </>
  );
}
