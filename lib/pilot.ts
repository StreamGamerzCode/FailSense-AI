import type { Idea } from "./report";

export function pilot(input: Idea) {
  const text = input.idea.toLowerCase();
  const audience = input.targetAudience || (/student|college/.test(text) ? "college students" : "one reachable group of prospective users");
  const profiles: [RegExp,string,string,string,string,string,string,string,string,string][] = [
    [/grocer|vegetable|supermarket/, "grocery pre-orders", "Offer ten essentials through a weekly grocery order form. Buy confirmed quantities from one supplier and use a single pickup point", "a nearby shop", "reserve a grocery bundle", "supplier prices, spoilage and delivery expenses", "a supplier quote for ten items and a sample basket", "Confirm inventory before promising pickup", "Set a delivery radius and divide route cost by gross margin rate to estimate the minimum basket value before acquisition costs", "a margin on each collected basket"],
    [/educat|tutor|lesson|quiz|learning platform/, "guided lessons", "Publish one reviewed lesson and a short quiz. Check every explanation against a teacher’s answer key before release", "free tutorials", "finish the quiz and request another lesson", "content review time and tutoring costs", "a five-question quiz and a teacher’s answer key", "Flag incorrect explanations and withhold unreviewed answers", "Compare repeat sessions with learning gains on a second quiz", "a paid course module"],
    [/clothing|fashion|apparel|shirt|garment/, "clothing pre-orders", "Show one garment in three sizes with measurements. Collect size reservations before placing a production order", "trying clothes in a shop", "reserve a specific size", "returns, fabric and shipping", "a sizing chart and one garment mockup", "Check size selections against measurements", "Calculate the margin after one exchange", "a markup per garment"],
    [/social media|social network|community feed/, "a moderated community feed", "Seed a private community feed with three discussion prompts and invite one existing group. Review reports manually", "a group chat", "post and reply to another participant", "moderation and media hosting", "a private discussion board and posting rules", "Assign a moderator and add a reporting channel", "Measure return visits after prompts stop", "a sponsored community event"],
    [/career|portfolio|internship|job search|become a/, "a career portfolio", "Choose one target role and complete one portfolio task from a real job description. Request a review before buying a course", "a course certificate", "review the work against the role requirements", "training fees and time away from applications", "a work sample and role description", "Map each required skill to a visible example", "Ask reviewers which missing skill would prevent an interview", "career value measured by interview invitations"],
    [/deliver|restaurant|meal|orders per trip/, "scheduled delivery", "Collect delivery reservations for a single route and time slot. Dispatch only after checking round-trip capacity", "self pickup", "reserve the same dispatch window", "worker pay, packaging and extra trips", "a route map and timed round trip", "Cap orders at available trip capacity", "Compare delivery fees with shift wages before adding routes", "a fee per completed delivery"],
  ];
  const topic = input.idea.replace(/^(?:test\s+)+/i,"").replace(/^i (?:want|plan) to (?:build|create|start) /i,"").split(/[.!?\n]/)[0].trim();
  const focus = input.idea.match(/^Pilot (.+?) for .+? over .+? with /)?.[1] || topic.split(/\s+/).filter(w=>w.length>3 && !/^(want|build|make|something|that|with|will|very|this|idea)$/i.test(w)).slice(0,6).join(" ") || "the proposed service";
  const chosen = profiles.find(([,name])=>text.startsWith("pilot "+name+" for ")) ?? profiles.find(([pattern])=>pattern.test(text.split(" before committing ")[0]));
  const [,name,workflow,alternative,action,cost,resources,quality,economics,revenue] = chosen ||
    [null,focus,"Demonstrate one end-to-end use case for “"+focus+"” with a paper walkthrough. Ask participants to bring a real task and record where they need help","the current workaround","book a follow-up trial","setup and support time","a task description and paper prototype","Record the first step that needs assistance","Compare time saved with the effort of supporting each trial","a fixed fee for a completed trial"];
  const ai = /\bai\b|artificial intelligence|chatbot/i.test(text);
  const model = /subscription|membership/.test(text) ? "a subscription contingent on repeat use" : /commission/.test(text) ? "a commission on completed transactions" : revenue;
  const time = parseFloat(input.developmentTime) ? input.developmentTime : "a time-boxed trial";
  const team = parseInt(input.teamSize) ? input.teamSize : "one designated owner";
  const budget = input.budget && input.budget !== "0" ? "₹"+input.budget : "any cash";
  const plan = workflow + (ai ? ". Limit AI to one reviewed task and log API usage per accepted result" : "");
  const expense = cost + (ai ? ", AI API charges and correction time" : "");
  const description = "Pilot "+name+" for "+audience+" over "+time+" with "+team+". "+plan+". Ask 20 participants to "+action+" before committing "+budget+". Assess "+model+" against "+expense+".";
  return {name,plan,alternative,action,expense,resources,quality,economics,model,description,audience,team,time,budget};
}
