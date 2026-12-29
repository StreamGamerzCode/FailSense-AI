import { cleanText } from "./security";

const spellingFixes: Record<string, string> = {
  collge: "college", collage: "college", colledge: "college", studnet: "student", stduent: "student",
  studnets: "students", entreprenuer: "entrepreneur", entreprenur: "entrepreneur", entreprenership: "entrepreneurship",
  bussiness: "business", busines: "business", buisness: "business", sucsess: "success", succes: "success",
  failur: "failure", failer: "failure", competetion: "competition", competion: "competition",
  custmer: "customer", costumer: "customer", audince: "audience", audienc: "audience",
  delivary: "delivery", delvery: "delivery", resturant: "restaurant", restaurent: "restaurant",
  markeplace: "marketplace", platfrom: "platform", softwear: "software", hardwear: "hardware",
  managment: "management", mangement: "management", financal: "financial", finacial: "financial",
  feasebility: "feasibility", feasability: "feasibility", resourse: "resource", resorces: "resources",
  tecnical: "technical", techincal: "technical", developement: "development", devlopment: "development",
  educaton: "education", eduction: "education", enviroment: "environment", enviornment: "environment",
  healthcar: "healthcare", agriulture: "agriculture", agricultrue: "agriculture", invester: "investor",
  experment: "experiment", experiement: "experiment", goverment: "government", peopel: "people", poeple: "people",
  weaks: "weeks", wek: "week", weke: "week", mounth: "month", monts: "months", yers: "years",
};

export function correctSpelling(value: unknown, maxLength: number) {
  const source = cleanText(value, maxLength);
  return source.replace(/[A-Za-z]+/g, word => spellingFixes[word.toLowerCase()] ?? word);
}

export function parseBudgetINR(value: string) {
  const text = value.toLowerCase().replace(/[₹,\s]/g, "");
  const match = text.match(/^(\d+(?:\.\d+)?)(k|thousand|l|lac|lakh|lakhs|cr|crore|crores)?$/);
  if (!match) return null;
  const amount = Number(match[1]);
  const multiplier = match[2] === "k" || match[2] === "thousand" ? 1_000
    : ["l", "lac", "lakh", "lakhs"].includes(match[2] || "") ? 100_000
    : ["cr", "crore", "crores"].includes(match[2] || "") ? 10_000_000 : 1;
  return Number.isFinite(amount) ? Math.round(amount * multiplier) : null;
}

export function normalizeBudget(value: unknown) {
  const source = correctSpelling(value, 100);
  const amount = parseBudgetINR(source);
  return amount === null ? source : amount.toLocaleString("en-IN");
}

export function normalizeIdeaInput(body: { idea?: unknown; targetAudience?: unknown; budget?: unknown; teamSize?: unknown; developmentTime?: unknown }) {
  return {
    idea: correctSpelling(body.idea, 3000),
    targetAudience: correctSpelling(body.targetAudience, 300),
    budget: normalizeBudget(body.budget),
    teamSize: correctSpelling(body.teamSize, 100),
    developmentTime: correctSpelling(body.developmentTime, 100),
  };
}
