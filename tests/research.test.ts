import test from "node:test";
import assert from "node:assert/strict";
import { loadVentures } from "../lib/venture-data";
import { createPredictor, trainingSet } from "../lib/prediction";
import { example } from "../lib/report";

test("reference records, training eligibility and source-linked comparisons", async () => {
  const data=await loadVentures();
  const rows=trainingSet(data.ventures);
  assert(rows.length>3000);
  assert.equal(new Set(rows.map(v=>v.entity)).size,rows.length);
  assert(rows.every(v=>v.year && v.year<=2022 && v.source!=="Case report" && ["Active","Acquired","Inactive","Public"].includes(v.status)));
  assert(data.ventures.every(v=>v.url.startsWith("https://")));
  const predict=createPredictor(data);
  const lunch=predict(example.idea,example.targetAudience);
  assert(lunch.examples.some(v=>v.name==="InstaNomz"));
  assert(lunch.examples.some(v=>v.status==="Acquired"));
  assert.equal(Object.values(lunch.counts).reduce((a,b)=>a+b),lunch.peers.length);
  assert.deepEqual(lunch,predict(example.idea,example.targetAudience));
  assert(predict("Find internships and jobs for university students","").examples.some(v=>v.name==="LetsIntern"));
  assert.equal(predict("Collect unusual purple objects","College students").direction,"Insufficient evidence");
});
