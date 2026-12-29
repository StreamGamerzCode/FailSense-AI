import initSqlJs, { type Database as SqlDatabase } from "sql.js";
import fs from "node:fs";
import path from "node:path";
import type { AnalysisReport, Idea } from "./report";

export type AnalysisRule = {
  id: number;
  ruleKey: string;
  category: "technical" | "market" | "financial" | "resource";
  keywords: string[];
  title: string;
  rationale: string;
  mitigation: string;
  scoreBoost: number;
};

type SeedRule = Omit<AnalysisRule, "id">;

const defaultRules: SeedRule[] = [
  {
    ruleKey: "digital-scope",
    category: "technical",
    keywords: ["app", "platform", "website", "software", "dashboard", "marketplace", "mobile", "automation"],
    title: "Build scope can expand quickly",
    rationale: "The idea contains a digital product surface. A first release needs a small workflow, clear ownership and a short list of must-have actions.",
    mitigation: "Define one user journey and test it manually before adding accounts, payments or automation.",
    scoreBoost: 12,
  },
  {
    ruleKey: "operational-integration",
    category: "technical",
    keywords: ["payment", "payments", "delivery", "logistics", "tracking", "real-time", "integration", "api", "hardware"],
    title: "External coordination adds failure points",
    rationale: "The idea depends on a live handoff, external service or physical operation. Each dependency can delay the user experience.",
    mitigation: "Map the handoff from request to completion and run the first version with a manual fallback.",
    scoreBoost: 18,
  },
  {
    ruleKey: "crowded-category",
    category: "market",
    keywords: ["food", "delivery", "restaurant", "shopping", "marketplace", "social", "education", "finance", "travel"],
    title: "Users may already have a familiar option",
    rationale: "This idea sits in a category where users are likely to compare it with an existing habit or provider.",
    mitigation: "Ask target users to compare the full price, time saved and convenience against the option they use today.",
    scoreBoost: 14,
  },
  {
    ruleKey: "small-audience",
    category: "market",
    keywords: ["students", "college", "campus", "hostel", "local", "community", "neighborhood"],
    title: "A narrow audience needs a reachable pilot",
    rationale: "A focused audience can make testing easier, but the team must be able to reach enough of that audience directly.",
    mitigation: "Choose one group, one location and one clear commitment target for the first test.",
    scoreBoost: 6,
  },
  {
    ruleKey: "physical-costs",
    category: "financial",
    keywords: ["delivery", "inventory", "hardware", "manufacturing", "restaurant", "logistics", "warehouse", "event"],
    title: "Operating costs can hide inside each transaction",
    rationale: "The plan appears to involve physical work or goods. Transport, packaging, staff time, refunds or waste can change the unit economics.",
    mitigation: "Price one complete transaction including the team time and the least convenient expected case.",
    scoreBoost: 16,
  },
  {
    ruleKey: "recurring-revenue",
    category: "financial",
    keywords: ["subscription", "saas", "membership", "premium", "recurring"],
    title: "Retention must support recurring revenue",
    rationale: "Recurring pricing only works when users continue to receive value after the first purchase.",
    mitigation: "Measure repeat use or renewal intent before investing in billing automation.",
    scoreBoost: 8,
  },
  {
    ruleKey: "coordination-load",
    category: "resource",
    keywords: ["delivery", "event", "logistics", "marketplace", "restaurant", "community", "support"],
    title: "People may become the bottleneck",
    rationale: "The idea includes coordination work that may be difficult to automate during an early pilot.",
    mitigation: "Write down every manual step and assign one owner before accepting the first user request.",
    scoreBoost: 14,
  },
  {
    ruleKey: "sensitive-data",
    category: "resource",
    keywords: ["health", "medical", "student records", "identity", "personal data", "bank", "payment"],
    title: "Sensitive information raises the delivery bar",
    rationale: "The idea may handle information that needs careful access, retention and consent decisions.",
    mitigation: "Test the workflow with synthetic data and document what is collected, who can see it and when it is deleted.",
    scoreBoost: 16,
  },
];

type DatabaseContext = { db: SqlDatabase; filePath: string };
let databasePromise: Promise<DatabaseContext> | undefined;

function queryRows(db: SqlDatabase, sql: string) {
  const statement = db.prepare(sql);
  const rows: Array<Record<string, unknown>> = [];
  while (statement.step()) rows.push(statement.getAsObject() as Record<string, unknown>);
  statement.free();
  return rows;
}

function persist(context: DatabaseContext) {
  fs.writeFileSync(context.filePath, Buffer.from(context.db.export()));
}

async function openDatabase(): Promise<DatabaseContext> {
  if (databasePromise) return databasePromise;

  databasePromise = (async () => {
    const configuredPath = process.env.FAILSENSE_DB_PATH?.trim();
    const filePath = configuredPath || path.join(process.cwd(), "data", "failsense.sqlite");
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const SQL = await initSqlJs({
      locateFile: fileName => path.join(process.cwd(), "node_modules", "sql.js", "dist", fileName),
    });
    const db = fs.existsSync(/*turbopackIgnore: true*/ filePath)
      ? new SQL.Database(new Uint8Array(fs.readFileSync(/*turbopackIgnore: true*/ filePath)))
      : new SQL.Database();
    const context = { db, filePath };

    db.run(`
      CREATE TABLE IF NOT EXISTS analyses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id TEXT NOT NULL UNIQUE,
        idea TEXT NOT NULL,
        target_audience TEXT NOT NULL,
        budget TEXT NOT NULL,
        team_size TEXT NOT NULL,
        development_time TEXT NOT NULL,
        report_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS analysis_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rule_key TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        keywords_json TEXT NOT NULL,
        title TEXT NOT NULL,
        rationale TEXT NOT NULL,
        mitigation TEXT NOT NULL,
        score_boost INTEGER NOT NULL
      );
    `);
    for (const rule of defaultRules) {
      db.run(
        `INSERT OR IGNORE INTO analysis_rules
          (rule_key, category, keywords_json, title, rationale, mitigation, score_boost)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [rule.ruleKey, rule.category, JSON.stringify(rule.keywords), rule.title, rule.rationale, rule.mitigation, rule.scoreBoost],
      );
    }
    persist(context);
    return context;
  })().catch(error => {
    databasePromise = undefined;
    throw error;
  });

  return databasePromise;
}

export async function loadAnalysisRules(): Promise<AnalysisRule[]> {
  const context = await openDatabase().catch(()=>null);
  if (!context) return defaultRules.map((rule,id)=>({...rule,id}));
  return queryRows(context.db, `
    SELECT id, rule_key, category, keywords_json, title, rationale, mitigation, score_boost
    FROM analysis_rules ORDER BY id
  `).map(row => ({
    id: Number(row.id),
    ruleKey: String(row.rule_key),
    category: row.category as AnalysisRule["category"],
    keywords: JSON.parse(String(row.keywords_json)) as string[],
    title: String(row.title),
    rationale: String(row.rationale),
    mitigation: String(row.mitigation),
    scoreBoost: Number(row.score_boost),
  }));
}

export async function saveAnalysis(input: Idea, report: AnalysisReport, requestId: string): Promise<number> {
  const context = await openDatabase();
  context.db.run(`
    INSERT INTO analyses
      (request_id, idea, target_audience, budget, team_size, development_time, report_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [requestId, input.idea, input.targetAudience, input.budget, input.teamSize, input.developmentTime, JSON.stringify(report)]);
  const row = queryRows(context.db, "SELECT last_insert_rowid() AS id")[0];
  persist(context);
  return Number(row.id);
}
