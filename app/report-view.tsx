import { useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowRight, ChartNoAxesColumn, Download, FlaskConical, Grid2X2, Lightbulb,
  ScanLine, UsersRound,
} from "lucide-react";
import { type AnalysisReport, type Idea } from "@/lib/report";
import { Overview } from "./overview";
import { Experts, Simulator, Swot, Improver, Experiment } from "./analysis-panels";

export type Review = { input: Idea; original?: Idea; notice?: string; report: AnalysisReport; time: number };

const sections = [
  ["Overview", ChartNoAxesColumn],
  ["Experts", UsersRound],
  ["Simulator", ScanLine],
  ["SWOT", Grid2X2],
  ["Improve", Lightbulb],
  ["24h test", FlaskConical],
] as const;

export function ReportView({ review, run, explain }: {
  review: Review; run: (idea: Idea, original?: Idea) => void; explain: () => void;
}) {
  const { report, input } = review;
  const empty = report.source === "empty";
  const [active, setActive] = useState(0);
  const tabList = useRef<HTMLDivElement>(null);

  const context = [input.targetAudience, input.budget && "₹" + input.budget, input.teamSize, input.developmentTime].filter(Boolean).join(" · ");

  function select(index: number, focus = false) {
    setActive(index);
    const tab = tabList.current?.querySelectorAll("button")[index];
    if (focus) tab?.focus({ preventScroll: true });
    if ((tabList.current?.parentElement?.getBoundingClientRect().top ?? 0) < 0) {
      document.getElementById("results")?.scrollIntoView({ block: "start" });
    } else {
      tab?.scrollIntoView({ inline: "nearest", block: "nearest" });
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    const next = [(active + sections.length - 1) % sections.length, (active + 1) % sections.length, 0, sections.length - 1];
    const index = keys.indexOf(event.key);
    if (index < 0) return;
    event.preventDefault();
    select(next[index], true);
  }

  const panels = [
    <Overview key="overview" report={report} explain={explain}/>,
    <Experts key="experts" report={report}/>,
    <Simulator time={input.developmentTime} active={active===2} key="simulator" report={report}/>,
    <Swot key="swot" report={report}/>,
    <Improver key="improver" report={report} input={review.original ?? input} run={idea=>run(idea,review.original ?? input)}/>,
    <Experiment key="experiment" report={report}/>,
  ];

  return (
    <>
      <div className="report-heading">
        <h2>Analysis report</h2>
        <span className="source local">{empty ? "Ready to analyze" : report.assisted ? "AI-assisted" : "Local analysis"}</span>
        <button disabled={empty} className="export screen-only" aria-label="Export PDF" title="Print or save the full report as PDF" onClick={() => window.print()}>
          <Download size={16}/><span>Export PDF</span>
        </button>
      </div>
      {review.notice && <p className="notice">{review.notice}</p>}
      {!empty && <details className="context screen-only">
        <summary><span>{input.idea}</span></summary>
        <p>{input.idea}</p>
        <p className="fine-print mt-2">{context}</p>
      </details>}
      <div className="print-only">
        <p>{input.idea}</p>
        <p>{context}</p>
      </div>
      <div className="tabs" role="tablist" aria-label="Report sections" ref={tabList} onKeyDown={onKeyDown}>
        {sections.map(([label, Icon], i) => (
          <button key={label} role="tab" id={`tab-${i}`} aria-controls={`panel-${i}`}
            aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => select(i)}>
            <Icon size={16}/>{label}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div key={i} id={`panel-${i}`} role="tabpanel" tabIndex={0} aria-labelledby={`tab-${i}`}
          hidden={active !== i} className="panel print-all">
          {empty && i>0 ? <p>Run a stress test to unlock {sections[i][0]}.</p> : panel}
          {i < sections.length - 1 &&
            <button className="link next-panel screen-only" onClick={() => select(i + 1, true)}>
              Next · {sections[i + 1][0]} <ArrowRight size={16}/>
            </button>}
        </div>
      ))}
      {report.assisted && <p className="fine-print px-6">Gemini assisted with the rewrite, expert actions and SWOT. Scores come from local rules.</p>}
      <p className="disclaimer">{empty ? "Enter an idea and run the stress test to populate this dashboard." : "Risk scores use the local rules catalog. Verify assumptions with real evidence. Scores are directional risk indices, never failure probabilities."}</p>
    </>
  );
}
