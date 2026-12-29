"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUp, ChevronRight, CircleAlert, CircleHelp, History, LoaderCircle, LogIn, Plus, X,
} from "lucide-react";
import { emptyReport, sampleReport, type Idea } from "@/lib/report";
import { Masthead } from "./masthead";
import { IdeaForm, emptyIdea } from "./idea-form";
import { ReportView, type Review } from "./report-view";
import { ThemeToggle } from "./theme-toggle";
import { AuthPanel } from "./auth-panel";

const dialogs = { help: "How it works", history: "Report history", risk: "Reading the risk scores", auth: "Account" };

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="modal-title" onCancel={close}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className="p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-button" aria-label="Close" onClick={close}><X size={19}/></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

// Check against the same structure the panels render, including nested array items.
function matchesReport(value: unknown, shape: unknown): boolean {
  if (Array.isArray(shape)) return Array.isArray(value) && value.every(v => matchesReport(v, shape[0]));
  if (shape && typeof shape === "object") {
    if (!value || typeof value !== "object") return false;
    return Object.entries(shape).every(([k, item]) => matchesReport((value as Record<string, unknown>)[k], item));
  }
  return typeof value === typeof shape;
}

function bringToFront(id: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    if (id === "idea" || (window.innerWidth >= 980 && window.scrollY < 180)) {
      window.scrollTo({top: 0});
    } else {
      target?.scrollIntoView({block: "start"});
    }
  });
}

export default function Home() {
  const [form, setForm] = useState(emptyIdea);
  const [formId, setFormId] = useState(0);
  const emptyReview: Review = { input: emptyIdea, report: emptyReport, time: -1 };
  const [review, setReview] = useState<Review>(emptyReview);
  const [resetCount, setResetCount] = useState(0);
  const [history, setHistory] = useState<Review[]>([]);
  const [modal, setModal] = useState<keyof typeof dialogs>();
  const [problem, setProblem] = useState<{ text: string; input: Idea; original?: Idea }>();
  const [ai, setAi] = useState(false);
  const [stage,setStage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);

  function openReview(next: Review) {
    setReview(next);
    setProblem(undefined);
    setModal(undefined);
    bringToFront("results");
  }

  function fill(value: Idea) {
    setForm(value);
    setFormId(id => id + 1);
  }

  async function analyse(input: Idea, original?: Idea) {
    if (pending.current) return;
    const request = new AbortController();
    pending.current = request;
    const timeout = setTimeout(() => request.abort("timeout"), 75000);
    setProblem(undefined);
    setStage("Requesting analysis and historical matches…");
    setBusy(true);
    bringToFront("results");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({...input,assist:ai}), signal: request.signal,
      });
      setStage("Checking the returned report…");
      const data = await response.json();
      if (!response.ok || data.report?.source !== "local" || !matchesReport(data.report, sampleReport)) {
        const text = data.error || "We couldn’t get a complete report. Please try again.";
        setProblem({ text, input, original });
        return;
      }
      const result = { input:data.input ?? input, original, notice:[data.notice,ai && !data.report.assisted && "Gemini unavailable. Local assessment shown."].filter(Boolean).join(" "), report: data.report, time: Date.now() };
      setHistory(items => [result, ...items].slice(0, 10));
      fill(data.input ?? input);
      openReview(result);
    } catch {
      if (request.signal.reason !== "cancel") {
        setProblem({ text: request.signal.aborted ? "The analysis timed out." : "Couldn’t reach the analysis service. Check your connection.", input, original });
      }
    } finally {
      clearTimeout(timeout);
      pending.current = null;
      setBusy(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="shell flex items-center justify-between gap-3">
          <div className="wordmark">
            <svg aria-hidden="true" viewBox="0 0 36 36" width="35" height="35">
              <path d="M3 9 10 2h25l-7 7H3Z" fill="#2563eb"/>
              <path d="M3 21l7-8h17l-7 8H3Z" fill="#1d4ed8"/>
              <path d="M3 34v-9h11L3 34Z" fill="#1e40af"/>
            </svg>
            <span>FailSense <strong className="text-brand">AI</strong></span>
          </div>
          <nav aria-label="Workspace">
            <button onClick={() => setModal("help")} aria-label="How it works"><CircleHelp size={17}/><span>How it works</span></button>
            <button onClick={() => setModal("history")} disabled={busy} aria-label="History">
              <History size={18}/><span>History</span>
            </button>
            <ThemeToggle />
            <span className="divider"/>
            <button onClick={() => setModal("auth")} aria-label="Account"><LogIn size={17}/><span>Sign in</span></button>
            <button className="new-idea" aria-label="New idea" disabled={busy} onClick={() => {
              fill(emptyIdea);
              setReview(emptyReview);
              setResetCount(n => n + 1);
              setProblem(undefined);
              bringToFront("idea");
            }}><Plus size={17}/><span>New idea</span></button>
          </nav>
        </div>
      </header>
      <main className="shell">
        <Masthead/>
        <div className="workspace">
          <div className="min-w-0 form-column"><IdeaForm key={formId} value={form} onChange={setForm} onRun={analyse} loading={busy}/>{process.env.NEXT_PUBLIC_ASSIST_AVAILABLE==="yes" && <label className="block mt-3 screen-only"><input type="checkbox" checked={ai} disabled={busy} onChange={e=>setAi(e.target.checked)}/> Send idea and constraints to Gemini for writing assistance</label>}</div>
          <section className="surface report-card" aria-label="Analysis report" tabIndex={-1} id="results">
            {busy && (
              <div className="loading">
                <LoaderCircle size={35} className="animate-spin text-brand"/>
                <h2 role="status">Stress-testing your idea…</h2>
                <p>{stage}</p>
                <button className="link" onClick={() => pending.current?.abort("cancel")}>Cancel</button>
              </div>
            )}
            {problem && (
              <div className="notice screen-only" role="alert">
                <CircleAlert size={18} className="shrink-0"/>
                <div>
                  {problem.text} {review.report.source !== "empty" ? "Your previous report is still open." : "Enter an idea and try the analysis again."}
                  <div className="flex gap-4 mt-1">
                    <button className="link" onClick={() => analyse(problem.input,problem.original)}>Retry</button>
                  </div>
                </div>
                <button aria-label="Dismiss" onClick={() => setProblem(undefined)}><X size={16}/></button>
              </div>
            )}
            <div hidden={busy}>
              <ReportView key={review.time < 0 ? -resetCount : review.time} review={review} run={analyse} explain={() => setModal("risk")}/>
            </div>
          </section>
        </div>
        <footer>
          <span>FailSense AI <span className="mx-2">·</span> Build With AI at DSATM</span>
          <button onClick={() => window.scrollTo({top: 0})}>Back to top <ArrowUp size={14}/></button>
        </footer>
      </main>
      {modal && (
        <Dialog title={dialogs[modal]} close={() => setModal(undefined)}>
          {modal === "help" && (
            <div className="space-y-5">
              <section><h4>1. Describe the idea</h4><p>Include the problem, audience and resources you have. Your first submitted idea creates the report.</p></section>
              <section><h4>2. Run the stress test</h4><p>The server uses local rules and saves completed reports when storage is available. The overview compares similar ventures, with source links below the risk scores. Only the local rules determine the score.</p></section>
              <section><h4>3. Make a decision</h4><p>Open a risk to see its cause and mitigation. Explore expert views and failure scenarios, edit a smaller version, then choose a 24-hour test.</p></section>
              <section><h4>Keep a copy</h4><p>Choose Export PDF, then select Save as PDF in the print dialog. History lasts until you refresh or close the page.</p></section>
            </div>
          )}
          {modal === "risk" && (
            <div>
              <p>The 0–100 index shows how much attention a risk needs. Higher values mean greater concern. The overall assessment weighs your constraints and the potential impact of each issue.</p>
              <p className="mt-3">A score of 58 does not mean a 58% chance of failure. Select a bar to read the reasoning.</p>
              {([["Low", "Manage with ordinary planning."], ["Medium", "Test this assumption soon."], ["High", "Address this before committing resources."], ["Critical", "A fundamental constraint may block the plan."]]).map(([level, text]) =>
                <div className="flex items-center gap-3 mt-4" key={level}><span data-level={level} className="severity">{level}</span>{text}</div>
              )}
            </div>
          )}
          {modal === "history" && (
            <>
              <p className="fine-print">The last 10 reports are kept on this page. Opening one keeps your current form intact.</p>
              {history.length === 0 && <p className="my-5">Your first completed analysis will appear here.</p>}
              {history.map(item => (
                <button className="history-entry" key={item.time} onClick={() => openReview(item)}>
                  <span className="min-w-0">
                    <span className="fine-print block">{new Date(item.time).toLocaleTimeString()} · {item.report.meta.overallRisk} risk</span>
                    <span className="line-clamp-2">{item.input.idea}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0"/>
                </button>
              ))}
            </>
          )}
          {modal === "auth" && <AuthPanel/>}
        </Dialog>
      )}
    </>
  );
}
