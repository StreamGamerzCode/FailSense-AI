import { useEffect, useState } from "react";
import { ChevronDown, CircleHelp, Info, Lightbulb, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import type { AnalysisReport, RiskLevel } from "@/lib/report";
import { Comparisons } from "./comparisons";

const metrics = [
  ["technicalComplexity", "Technical complexity"],
  ["marketCompetition", "Market competition"],
  ["financialFeasibility", "Financial feasibility"],
  ["resourceRequirements", "Resource requirements"],
] as const;

function clamp(value: number) {
  return Math.round(Math.min(100, Math.max(0, value)));
}

function Severity({ level }: { level: RiskLevel }) {
  return <span data-level={level} className="severity">{level}</span>;
}

function RiskDial({ report, explain }: { report: AnalysisReport; explain: () => void }) {
  const target = clamp(report.meta.riskScore);
  const [score,setScore] = useState(target);
  useEffect(()=>{
    if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start=performance.now();
    let id=0;
    function tick(now:number){
      const t=Math.min(1,Math.max(0,(now-start)/650));
      setScore(Math.round(target*(1-(1-t)**3)));
      if(t<1) id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[target]);
  return (
    <div className="dial">
      <button className="dial-label" onClick={explain} aria-label="How overall risk is assessed">
        Overall risk <Info size={14}/>
      </button>
      <div className="relative">
        <svg aria-hidden="true" viewBox="0 0 240 154" className="w-full">
          {Array.from({ length: 68 }, (_, i) => (
            <path key={i} d="M120 9v21" strokeWidth="3.35" strokeLinecap="round"
              transform={`rotate(${-108 + 216 * i / 67} 120 118)`}
              stroke={i < 17 ? "#20b977" : i < 27 ? "#9aca46" : i < 41 ? "#f9bc23" : i < 54 ? "#ff872e" : "#ef5052"}/>
          ))}
          <g transform={`rotate(${-108 + 2.16 * score} 120 118)`}>
            <path d="M120 33l8 14h-16Z" stroke="white" strokeWidth="2" strokeLinejoin="round" fill="#171f30"/>
          </g>
        </svg>
        <div className="dial-center">
          <div><strong>{score}</strong><span>/100</span></div>
          <div data-level={report.meta.overallRisk} className="severity">{target ? report.meta.overallRisk+" risk" : "Unscored"}</div>
        </div>
      </div>
    </div>
  );
}

export function List({ items }: { items: string[] }) {
  return <ul className="bullets">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}

export function Overview({ report, explain }: { report: AnalysisReport; explain: () => void }) {
  const [expanded, setExpanded] = useState("");
  return (
    <>
      <div className="charts">
        <RiskDial report={report} explain={explain}/>
        <div className="metric-list">
          {metrics.map(([key, title]) => {
            const metric = report.metrics[key];
            const open = expanded === key;
            const score = clamp(metric.score);
            return (
              <div key={key} data-level={metric.level} className="metric">
                <button aria-expanded={open} onClick={() => setExpanded(open ? "" : key)}>
                  <span className="flex items-center justify-between gap-2">
                    {title}
                    <span className="metric-rating">{metric.score ? metric.level : "0"}<ChevronDown size={14}/></span>
                  </span>
                  <span className="rail"><span style={{width: score + "%"}}/></span>
                </button>
                <p hidden={!open} className="fine-print print-all">{score}/100 · {metric.rationale}</p>
              </div>
            );
          })}
        </div>
      </div>
      <section className="insight">
        <Sparkles size={19} className="shrink-0 text-brand"/>
        <div>
          <h3>{report.source==="empty" ? "Getting started" : "Biggest risk"}</h3>
          <p><strong>{report.meta.verdict}</strong> {report.meta.summary}</p>
        </div>
      </section>
      {report.source==="empty" ? null : <>
        {report.calculations && <div className="inset mt-4"><h4>Shift capacity · fee-only estimate</h4><List items={report.calculations}/></div>}
        <details className="my-4"><summary className="cursor-pointer font-semibold">How this score is calculated</summary>
          <p>Technical, market, financial and resource scores start at 32, 38, 40 and 34. Matching rules and constraints adjust each score within 8–96. The rounded index weights them at 26%, 28%, 25% and 21%. Medium starts at 40, high at 68 and critical at 86. This indicates concern, never failure probability.</p>
        </details>
      {report.source==="local" && (report.comparison ? <Comparisons data={report.comparison}/> :
        <p className="notice">The research database is unavailable. Only the rules assessment is shown.</p>)}
      <section className="group-section">
        <h3 className="section-title"><ShieldAlert size={19}/>Top risks</h3>
        {report.risks.map((risk, i) => (
          <div key={i} className="fold">
            <button onClick={() => setExpanded(expanded === "risk" + i ? "" : "risk" + i)}
              aria-expanded={expanded === "risk" + i}>
              <Severity level={risk.level}/><span className="grow">{risk.title}</span><ChevronDown size={17}/>
            </button>
            <div hidden={expanded !== "risk" + i} className="fold-body print-all">
              <p>{risk.explanation}</p>
              <p className="flex gap-2 mt-2"><ShieldCheck size={17} className="text-success flex-shrink-0 mt-1"/>{risk.mitigation}</p>
            </div>
          </div>
        ))}
      </section>
      <section className="group-section">
        <h3 className="section-title"><CircleHelp size={18}/>Evidence &amp; assumptions</h3>
        <div className="split">
          <div><h4>Provided details</h4><List items={report.meta.facts}/></div>
          <div><h4>Assumptions to verify</h4><List items={report.meta.assumptions}/></div>
        </div>
      </section>
      <section className="group-section">
        <h3 className="section-title"><Lightbulb size={18}/>Feasibility</h3>
        <div className="split">
          <div><h4>Major weaknesses</h4><List items={report.weaknessHighlights}/></div>
          <div><h4>Missing features</h4><List items={report.missingFeatures}/></div>
        </div>
        <div className="inset mt-5">
          <h4>Revenue model</h4>
          <p className="font-semibold text-slate-800">{report.revenueModel.primary}</p>
          <p className="mt-2">{report.revenueModel.notes}</p>
          <p className="mt-2"><strong>Alternative</strong> · {report.revenueModel.secondary}</p>
        </div>
      </section>
      </>}
    </>
  );
}
