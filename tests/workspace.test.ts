import test from "node:test";
import assert from "node:assert/strict";
import {analyzeLocally} from "../lib/local-analysis";
import {capacity} from "../lib/capacity";
import {pilot} from "../lib/pilot";
import {assist} from "../lib/assist";

const data = {targetAudience:"Campus students",budget:"3,000",teamSize:"2 people",developmentTime:"4 weeks"};
const shift="3 workers, 30-minute delivery window, 10-minute complete round trip, 2 orders per trip, 60 expected orders, ₹10 delivery fee, ₹100 payment per worker per shift";
test("delivery arithmetic and incomplete units",()=>{
  const lines=capacity(shift)?.join(" ");
  for(const n of ["= 18","= 42","= ₹180","= ₹300","= ₹120"]) assert.ok(lines?.includes(n));
  assert.equal(capacity(shift.replace("10-minute","10-hour")),undefined);
});
test("independent fictional pilots and stable revisions",async()=>{
  process.env.FAILSENSE_DB_PATH=process.execPath+"/unwritable.sqlite";
  const plans=new Set();
  for(const idea of ["An online grocery store for students","An AI education platform for school tutors","An online clothing store for graduates","Social media for student clubs","A career change into software engineering","Launch worldwide hardware automation in four hours","I want to make something useful",shift]){
    const input={...data,idea,...(idea.startsWith("Launch")?{teamSize:"1 person",developmentTime:"4 hours",budget:"100"}:{})};
    const report=await analyzeLocally(input);
    const draft=report.improvedIdea.fullDescription;
    plans.add(draft);
    assert.ok(!/Test Test|\.\.\./.test(draft));
    assert.equal(pilot({...input,idea:draft}).description,draft);
    assert.equal(report.validationExperiment.steps.length,5);
    assert.equal(report.failureScenarios.length,3);
    assert.equal(report.risks.length,4);
    assert.ok(report.comparison);
  }
  assert.equal(plans.size,8);
});
test("Gemini invalid response preserves rules",async()=>{
  const input={...data,idea:"Grocery pickup for college students"};
  const report=await analyzeLocally(input);
  const old=global.fetch;
  process.env.GEMINI_API_KEY="fictional";
  try {
    global.fetch=async()=>Response.json({candidates:[{content:{parts:[{text:"{}"}]}}]});
    await assist(input,report);
    assert.ok(!report.assisted);
  } finally {global.fetch=old;delete process.env.GEMINI_API_KEY;}
});
