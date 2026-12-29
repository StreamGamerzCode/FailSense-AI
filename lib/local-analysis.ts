import { capacity } from "./capacity";
import { pilot } from "./pilot";
import type { AnalysisMetric, AnalysisReport, Idea, RiskLevel } from "./report";
import { loadAnalysisRules, type AnalysisRule } from "./database";
import { compareIdea } from "./venture-data";

type Category = "technical" | "market" | "financial" | "resource";

const categories: Category[] = ["technical", "market", "financial", "resource"];

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function riskLevel(score: number): RiskLevel {
  if (score >= 86) return "Critical";
  if (score >= 68) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

function numberFrom(value: string) {
  const match = value.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function teamCount(value: string) {
  return Math.max(0, Math.floor(numberFrom(value)));
}

function weeksFrom(value: string) {
  const number = numberFrom(value);
  const lower = value.toLowerCase();
  if (lower.includes("hour")) return number / 168;
  if (lower.includes("year")) return number * 52;
  if (lower.includes("month")) return number * 4;
  if (lower.includes("day")) return number / 7;
  return number;
}

function hasAny(text: string, words: string[]) {
  return words.some(word => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
}

function matchingRules(rules: AnalysisRule[], text: string, category: Category) {
  return rules.filter(rule => rule.category === category && rule.keywords.some(keyword =>
    keyword.includes(" ") ? text.includes(keyword) : hasAny(text, [keyword]),
  ));
}

function categoryScore(base: number, rules: AnalysisRule[], extra = 0) {
  return clamp(base + rules.reduce((sum, rule) => sum + rule.scoreBoost, 0) + extra, 8, 96);
}

function metric(score: number, rationale: string): AnalysisMetric {
  return { level: riskLevel(score), score, rationale };
}

export async function analyzeLocally(input: Idea): Promise<AnalysisReport> {
  const rules = await loadAnalysisRules();
  const searchText = `${input.idea} ${input.targetAudience}`.toLowerCase();
  const budget = numberFrom(input.budget);
  const team = teamCount(input.teamSize);
  const weeks = weeksFrom(input.developmentTime);
  const technicalRules = matchingRules(rules, searchText, "technical");
  const marketRules = matchingRules(rules, searchText, "market");
  const financialRules = matchingRules(rules, searchText, "financial");
  const resourceRules = matchingRules(rules, searchText, "resource");

  const technicalExtra = (team > 0 && team <= 2 ? 10 : 0) + (weeks > 0 && weeks <= 2 ? 14 : weeks > 0 && weeks <= 4 ? 7 : 0);
  const marketExtra = (input.targetAudience ? 0 : 12) + (hasAny(searchText, ["everyone", "anyone", "general"]) ? 10 : 0);
  const financialExtra = budget === 0 ? 15 : budget < 10000 ? 20 : budget < 50000 ? 10 : budget < 100000 ? 3 : -5;
  const resourceExtra = (team === 0 ? 12 : team <= 2 ? 14 : team <= 4 ? 5 : 0) + (weeks > 0 && weeks <= 2 ? 15 : weeks > 0 && weeks <= 4 ? 8 : 0);

  const scores = {
    technical: categoryScore(32, technicalRules, technicalExtra),
    market: categoryScore(38, marketRules, marketExtra),
    financial: categoryScore(40, financialRules, financialExtra),
    resource: categoryScore(34, resourceRules, resourceExtra),
  } satisfies Record<Category, number>;
  const overall = clamp(scores.technical * 0.26 + scores.market * 0.28 + scores.financial * 0.25 + scores.resource * 0.21);
  const level = riskLevel(overall);
  const p = pilot(input);
  const { audience, time, team: teamLabel, expense, action, plan, alternative, quality, economics, model, resources, name } = p;
  const calculations = capacity(input.idea);
  const details = [
    [technicalRules, "Quality control for "+name, quality+".", "Acceptance criteria for the first prototype", plan+"."],
    [marketRules, "Users may prefer "+alternative, "Will "+audience+" switch from "+alternative+"?", "Evidence of repeat use", "Ask 20 participants to "+action+"."],
    [financialRules, "Costs may exceed the value of "+name, "Allow for "+expense+". Budget limit to verify: "+p.budget+".", "Cost per completed trial", economics+"."],
    [resourceRules, "Pilot workload exceeds capacity", "Plan for "+teamLabel+" over "+time+".", "Available hours per person", "Assign responsibility for "+resources+" before launch."],
  ] as const;
  const evidence = [teamLabel+" · "+time,audience,p.budget,teamLabel+" · "+time];
  const rows = categories.map((category,i)=>{
    const [matched,title,reason,missing,mitigation] = details[i];
    const rationale = [evidence[i]+" · "+name+".",reason,...matched.map(r=>r.rationale),"Check for missing evidence — "+missing+".","Next step — "+mitigation].join(" ");
    return {title, explanation:rationale, mitigation, ...metric(scores[category],rationale)};
  });
  const risks = [...rows].sort((a,b)=>b.score-a.score);
  const question = "Will "+audience+" "+action+" within 24 hours?";
  if (calculations) {
    risks[0].mitigation = "Review the shift calculation below before accepting bookings. "+risks[0].mitigation;
  }
  const report: AnalysisReport = {
    source:"local", calculations,
    meta:{
      overallRisk: level, riskScore:overall, verdict:risks[0].title+".", summary:risks[0].mitigation,
      facts:[input.idea, input.targetAudience || "Audience unspecified", [input.budget && "₹"+input.budget,input.teamSize,input.developmentTime].filter(Boolean).join(" · ") || "Resources unspecified"],
      assumptions:[question, "The team can prepare "+resources+".", model+" could justify "+expense+"."],
    },
    metrics:{technicalComplexity:rows[0],marketCompetition:rows[1],financialFeasibility:rows[2],resourceRequirements:rows[3]},
    risks, weaknessHighlights:risks.slice(0,2).map(r=>r.title), missingFeatures:[quality,"A way to measure whether people "+action,"A log for "+expense],
    revenueModel:{primary:"Explore "+model+".",secondary:"Seek a partner to share "+expense+".",notes:economics+"."},
    alternatives:[
      {title:"Small pilot",description:plan+".",tradeoff:"Manual checks take time from "+teamLabel+"."},
      {title:"Benchmark first",description:"Observe how "+audience+" use "+alternative+".",tradeoff:"Observation alone cannot establish willingness to switch."},
    ],
    experts:{
      critic:{headline:"Switching away from "+alternative,points:["Recruit directly from "+audience+".","Compare the last real experience with "+name+".","Track how many people "+action+" without reminders."],question:"What makes "+alternative+" difficult to replace?",action:"Observe one person trying both options."},
      investor:{headline:"Funding the second trial",points:["Protect "+p.budget+" until demand is clearer.","Include "+expense+".","Evaluate "+model+" after repeat use."],question:"What would one unsuccessful trial cost?",action:economics+"."},
      technicalMentor:{headline:"Delivering "+name+" in "+time,points:[plan+".","Prepare "+resources+".","With "+teamLabel+", defer automation until the workflow repeats."],question:"Which step would block the first participant?",action:quality+"."},
    },
    failureScenarios:[
      {title:rows[1].title,cause:"The offer adds friction for "+audience+".",warningSigns:["Invitations go unanswered.","Participants ask to keep using "+alternative+"."],consequences:"Too few people "+action+" to test repeat demand.",prevention:rows[1].mitigation},
      {title:name+" stalls during the first trial",cause:"The pilot begins without "+resources+".",warningSigns:["Participants need repeated help.",quality+" — this check has no owner."],consequences:teamLabel+" may spend the rest of "+time+" correcting avoidable errors.",prevention:quality+"."},
      {title:"A repeat run becomes unaffordable",cause:"The plan undercounts "+expense+".",warningSigns:[model+" is still untested.","The next run requires extra funding."],consequences:"Another round of "+name+" could exhaust the available budget.",prevention:economics+"."},
    ],
    swot:{strengths:["A concrete demand signal is available when people "+action+".","A prototype can start with "+resources+"."],weaknesses:["The pilot needs "+resources+".","The team must cover "+expense+"."],opportunities:["Recruit a first cohort among "+audience+".","Explore "+model+"."],threats:["A familiar alternative is "+alternative+".","Rising costs for "+expense+" could constrain "+name+"."]},
    improvedIdea:{oneLiner:"Proposed pilot · "+name, fullDescription:p.description,
      changes:[plan+".","Why — compare actual commitments with "+alternative+" before investing."],
      reducedRisks:[quality+".",economics+"."],remainingProblems:[question,"Verify "+expense+"."],tradeoffs:["A trial with 20 participants gives limited evidence about wider demand.","Manual review limits throughput for "+teamLabel+"."]},
    validationExperiment:{
      hypothesis:question, steps:["Invite 20 participants from "+audience+".","Prepare "+resources+".",economics+".","Ask participants to "+action+" without taking payment.","Record commitments and reasons for declining after 24 hours."],
      target:"At least 5 of 20 participants "+action+" within 24 hours.",
      signals:"Use "+resources+" and a tally sheet. A paper mockup can cost ₹0 extra with existing materials and free outreach. Obtain quotes before spending.",
      nextSteps:["5 or more — run one supervised trial of "+name+".","1–4 — adjust the most common objection and repeat.","None — reconsider the advantage over "+alternative+"."],
    },
  };
  const comparison = await compareIdea(input.idea, input.targetAudience).catch(() => undefined);
  report.comparison = comparison;
  const precedent = comparison?.examples.find(v => v.experiment && ["Closed","Pilot ended"].includes(v.status));
  const check = precedent?.experiment || comparison?.examples.find(v => v.experiment)?.experiment;
  if (check) report.improvedIdea.remainingProblems.push("Case-based check — "+check);
  return report;
}
