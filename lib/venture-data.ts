import fs from "node:fs";
import path from "node:path";
import initSqlJs from "sql.js";
import { createPredictor, type Venture } from "./prediction";

let pending: Promise<ReturnType<typeof createPredictor>> | undefined;
export async function compareIdea(idea: string, audience:string) {
  pending ??= loadVentures().then(createPredictor).catch(error => {
    pending=undefined;
    throw error;
  });
  return (await pending)(idea, audience);
}

export async function loadVentures() {
  // Immutable reference database. Never include private analyses in the training set.
  const SQL = await initSqlJs({ locateFile: f => path.join(process.cwd(), "node_modules", "sql.js", "dist", f) });
  const db = new SQL.Database(fs.readFileSync(path.join(process.cwd(),"research","ventures.sqlite")));
  try {
    const date = String(db.exec("SELECT collected FROM metadata WHERE version=1")[0].values[0][0]);
    const rows = db.exec("SELECT name,source,affiliation,url,status,year,country,topics,event,experiment,entity FROM ventures ORDER BY id")[0].values;
    const ventures: Venture[] = rows.map(r => ({
      name:String(r[0]), source:String(r[1]), affiliation:String(r[2]), url:String(r[3]),
      status:String(r[4]), year:r[5]===null ? null : Number(r[5]), country:String(r[6]),
      topics: JSON.parse(String(r[7])), event:String(r[8]), experiment:String(r[9]), entity:String(r[10]),
    }));
    return {date,ventures};
  } finally { db.close(); }
}
