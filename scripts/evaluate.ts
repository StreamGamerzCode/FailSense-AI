import { loadVentures } from "../lib/venture-data";
import { trainingSet, evaluate, fit } from "../lib/prediction";
import { topics } from "../lib/topics";

async function main(){
  const {date,ventures}=await loadVentures();
  const rows=trainingSet(ventures);
  const predict=fit(rows);
  console.log({date,records:ventures.length,students:ventures.filter(v=>v.affiliation==="Student team").length,
    india:ventures.filter(v=>v.country==="India").length,
    modelRows:rows.length, inactive:rows.filter(r=>r.y).length,
    universityRows:rows.filter(r=>r.source!=="YC directory").length,validation:evaluate(rows)});
  for(const s of ["campus food delivery for students","education tutoring exam prep","college internship jobs","social network for college students","IoT agriculture","campus bus shuttle carpool","students housing","campus mental health therapy","study notes and textbooks"]){
    console.log(s, predict(topics(s)).toFixed(3));
  }
}
main().catch(error=>{console.error(error); process.exitCode=1;});
