import { useState } from "react";
import {
  ArrowRight, CalendarDays, ChevronDown, Dices, IndianRupee, LoaderCircle,
  RotateCcw, SquarePen, Target, UsersRound, type LucideIcon,
} from "lucide-react";
import { example, type Idea } from "@/lib/report";
import { normalizeBudget } from "@/lib/input-normalization";

export const emptyIdea: Idea = {
  idea: "", targetAudience: "", budget: "0", teamSize: "0 people", developmentTime: "0 days",
};

const teams = ["0 people", ...Array.from({ length: 10 }, (_, i) => i === 0 ? "1 person" : `${i + 1} people`)];
const times = ["0 days", "4 hours", "1 day", "1 week", "2 weeks", "4 weeks", "6 weeks", "8 weeks", "3 months", "6 months", "1 year"];
const budgetPresets = ["50K", "1 lakh", "10 lakh", "1 crore"];

function Choice({ label, icon: Icon, value, options, change, placeholder }: {
  label: string; icon: LucideIcon; value: string; options: string[];
  change: (value: string) => void; placeholder: string;
}) {
  const [custom, setCustom] = useState(!!value && !options.includes(value));
  return (
    <div>
      <label>
        {label}
        <span className="input-box">
          <Icon size={17}/>
          {custom ? (
            <input autoFocus value={value} placeholder={placeholder} onChange={e => change(e.target.value)}/>
          ) : (
            <select className={value ? "" : "placeholder"} value={value} onChange={e => {
              const other = e.target.value === "Other";
              setCustom(other);
              change(other ? "" : e.target.value);
            }}>
              <option value="">Select</option>
              {options.map(option => <option key={option}>{option}</option>)}
              <option value="Other">Other…</option>
            </select>
          )}
          {!custom && <ChevronDown className="pointer-events-none absolute right-3" size={15}/>}
        </span>
      </label>
      {custom && <button type="button" className="link mt-1 text-xs" onClick={() => {
        setCustom(false);
        change("");
      }}>Show options</button>}
    </div>
  );
}

export function IdeaForm({ value, onChange, onRun, loading }: {
  value: Idea; onChange: (input: Idea) => void; onRun: (input: Idea) => void; loading: boolean;
}) {
  const [invalid, setInvalid] = useState(false);
  const [previous, setPrevious] = useState<Idea>();
  const [version, setVersion] = useState(0);
  function update(key: keyof Idea, text: string) {
    setPrevious(undefined);
    if (key === "idea") setInvalid(false);
    onChange({ ...value, [key]: text });
  }
  function toggleExample() {
    setInvalid(false);
    setPrevious(previous ? undefined : value);
    onChange(previous ?? example);
    setVersion(n => n + 1);
  }
  return (
    <form className="surface idea-card" aria-label="Idea details" onSubmit={event => {
      event.preventDefault();
      if (value.idea.trim().length < 20) {
        setInvalid(true);
        document.getElementById("idea")?.focus();
        return;
      }
      onRun(value);
    }}>
      <fieldset disabled={loading}>
        <div className="flex items-center justify-between gap-2">
          <h2><SquarePen size={20} className="text-brand"/>Idea details</h2>
          <button type="button" className="link example" onClick={toggleExample}>
            {previous ? <><RotateCcw size={15}/>Undo example</> : <><Dices size={17}/>Try an example</>}
          </button>
        </div>
        <div className="fields">
          <div>
            <label htmlFor="idea">Describe your idea <span className="text-brand">*</span></label>
            <div className={`idea-input ${invalid ? "invalid" : ""}`}>
              <textarea id="idea" value={value.idea} maxLength={3000} required
                aria-invalid={invalid} aria-describedby={invalid ? "input-error" : "count"}
                onInvalid={event => { event.preventDefault(); setInvalid(true); event.currentTarget.focus(); }}
                onChange={event => update("idea", event.target.value)}
                placeholder="What are you building, who is it for, and what problem does it solve?" />
              <span id="count">{value.idea.length} / 3000</span>
            </div>
            {invalid && <p className="input-error" role="alert" id="input-error">Describe your idea in at least 20 characters.</p>}
          </div>
          <label>Target audience
            <span className="input-box">
              <Target size={18}/>
              <input placeholder="e.g. College students" value={value.targetAudience}
                onChange={e => update("targetAudience", e.target.value)}/>
            </span>
          </label>
          <label>Available budget <span className="font-normal text-slate-500">(INR)</span>
            <span className="input-box">
              <IndianRupee size={17}/>
              <input inputMode="text" placeholder="50K, 1 lakh, 10 lakh or 1 crore" value={value.budget}
                onChange={e => update("budget", e.target.value)}
              onBlur={e => update("budget", normalizeBudget(e.target.value))}/>
            </span>
            <span className="budget-presets" aria-label="Budget presets">
              {budgetPresets.map(preset => <button type="button" key={preset} className="budget-chip" onClick={() => update("budget", preset)}>₹{preset}</button>)}
            </span>
          </label>
          <div key={version} className="choices">
            <Choice label="Team size" icon={UsersRound} value={value.teamSize} options={teams}
              placeholder="12 people" change={text => update("teamSize", text)}/>
            <Choice label="Development time" icon={CalendarDays} value={value.developmentTime} options={times}
              placeholder="5 days" change={text => update("developmentTime", text)}/>
          </div>
        </div>
        <button type="submit" className="primary w-full">
          {loading ? <><LoaderCircle className="animate-spin" size={18}/>Analysing…</> : <>Stress-test my idea <ArrowRight size={18}/></>}
        </button>
      </fieldset>
    </form>
  );
}
