export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type AnalysisMetric = {
  level: RiskLevel;
  score: number;
  rationale: string;
};

export type ExpertView = {
  question?: string;
  action?: string;
  headline: string;
  points: string[];
};

export type FailureScenario = {
  title: string;
  cause: string;
  warningSigns: string[];
  consequences: string;
  prevention: string;
};

export type AnalysisReport = {
  assisted?: boolean;
  calculations?: string[];
  source: "local" | "sample" | "empty";
  comparison?: import("./prediction").Comparison;
  meta: {
    overallRisk: RiskLevel;
    riskScore: number;
    verdict: string;
    summary: string;
    assumptions: string[];
    facts: string[];
  };
  metrics: {
    technicalComplexity: AnalysisMetric;
    marketCompetition: AnalysisMetric;
    financialFeasibility: AnalysisMetric;
    resourceRequirements: AnalysisMetric;
  };
  revenueModel: {
    primary: string;
    secondary: string;
    notes: string;
  };
  weaknessHighlights: string[];
  missingFeatures: string[];
  risks: Array<{ title: string; level: RiskLevel; explanation: string; mitigation: string }>;
  alternatives: Array<{ title: string; description: string; tradeoff: string }>;
  experts: {
    critic: ExpertView;
    investor: ExpertView;
    technicalMentor: ExpertView;
  };
  failureScenarios: FailureScenario[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  improvedIdea: {
    oneLiner: string;
    fullDescription: string;
    changes: string[];
    reducedRisks: string[];
    remainingProblems: string[];
    tradeoffs: string[];
  };
  validationExperiment: {
    hypothesis: string;
    steps: string[];
    target: string;
    signals: string;
    nextSteps: string[];
  };
};

export type Idea = {
  idea: string;
  targetAudience: string;
  budget: string;
  teamSize: string;
  developmentTime: string;
};

export const example: Idea = {
  idea: "A campus food delivery app where students can pre-order affordable meals from nearby restaurants and split delivery costs with classmates.",
  targetAudience: "College students living on campus",
  budget: "50,000",
  teamSize: "3 people",
  developmentTime: "6 weeks",
};

export const emptyReport: AnalysisReport = {
  source: "empty",
  meta: {
    overallRisk: "Low",
    riskScore: 0,
    verdict: "Add an idea to calculate risk.",
    summary: "Your dashboard starts at zero until you enter an idea and its constraints.",
    assumptions: ["No assumptions have been added yet."],
    facts: ["No idea has been submitted."],
  },
  metrics: {
    technicalComplexity: { level: "Low", score: 0, rationale: "No input yet." },
    marketCompetition: { level: "Low", score: 0, rationale: "No input yet." },
    financialFeasibility: { level: "Low", score: 0, rationale: "No input yet." },
    resourceRequirements: { level: "Low", score: 0, rationale: "No input yet." },
  },
  revenueModel: { primary: "No revenue model yet", secondary: "No alternative yet", notes: "Add an idea to begin." },
  weaknessHighlights: [], missingFeatures: [], risks: [], alternatives: [],
  experts: {
    critic: { headline: "Waiting for your idea", points: [] },
    investor: { headline: "Waiting for your idea", points: [] },
    technicalMentor: { headline: "Waiting for your idea", points: [] },
  },
  failureScenarios: [],
  swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
  improvedIdea: {
    oneLiner: "No improved idea yet", fullDescription: "Submit an idea to generate a more practical version.",
    changes: [], reducedRisks: [], remainingProblems: [], tradeoffs: [],
  },
  validationExperiment: {
    hypothesis: "Add an idea to create a 24-hour test.", steps: [], target: "No target yet.",
    signals: "No signals yet.", nextSteps: [],
  },
};

export const sampleReport: AnalysisReport = {
  source: "sample",
  meta: {
    overallRisk: "Medium",
    riskScore: 58,
    verdict: "Test group orders before building the app.",
    summary: "Shared delivery only saves money if enough students order at the same time. Try one lunch slot with one restaurant to see if the numbers work.",
    assumptions: [
      "Students will trade delivery flexibility for a lower price.",
      "One restaurant can prepare a batch of meals for a fixed pickup time.",
      "The campus allows a shared handover point.",
    ],
    facts: [
      "The example serves college students living on campus.",
      "Three people have six weeks and a budget of ₹50,000.",
      "Students would pre-order meals and share delivery costs.",
    ],
  },
  metrics: {
    technicalComplexity: { level: "Medium", score: 54, rationale: "A simple order form is feasible. Coordinating multiple payments, cancellations and restaurant updates adds work for three people." },
    marketCompetition: { level: "High", score: 78, rationale: "Students may already use the canteen or delivery services. Compare the total price and waiting time against their usual lunch." },
    financialFeasibility: { level: "Medium", score: 56, rationale: "₹50,000 can fund a small trial. With a thin margin per meal, even one extra trip could wipe out the savings." },
    resourceRequirements: { level: "Low", score: 29, rationale: "One person can manage orders, one can coordinate with the restaurant and one can cover handover during a single lunch slot." },
  },
  revenueModel: {
    primary: "A fee per group delivery",
    secondary: "A restaurant fee for confirmed bulk orders",
    notes: "Get a written quote for one batch. Subtract delivery, packaging, refunds and staff time before offering a discount.",
  },
  weaknessHighlights: [
    "The first student to order has no guarantee that enough classmates will join.",
    "A missing meal could delay an entire group.",
    "Lunch demand may fall during exams and holidays.",
  ],
  missingFeatures: ["Order cutoff and minimum group size", "A refund process for cancelled batches", "Restaurant confirmation and pickup instructions"],
  risks: [
    { title: "Too few orders per delivery", level: "High", explanation: "Students on different class schedules may prefer separate lunch times. Small groups leave each person paying more.", mitigation: "Test one pickup window in a single hostel. Confirm a batch only when the quoted delivery fee fits the price students accepted." },
    { title: "Students stick with the canteen", level: "High", explanation: "A familiar meal with no collection delay may beat a small saving.", mitigation: "Offer a dish students cannot get on campus and ask for actual reservations." },
    { title: "Late arrivals during short breaks", level: "Medium", explanation: "A restaurant delay could leave customers choosing between lunch and class.", mitigation: "Agree on a prep cutoff and a backup collection plan before accepting orders." },
  ],
  alternatives: [
    { title: "One hostel, one lunch slot", description: "Run one batch through a group chat and a shared order form.", tradeoff: "Less flexibility, simpler handover." },
    { title: "Pickup at the restaurant", description: "Negotiate a bulk price for students who can collect their own meals.", tradeoff: "No courier expense, but fewer students can use it." },
  ],
  experts: {
    critic: { headline: "Which students can actually eat together?", points: ["Ask students for their lunch schedules.", "Check if they will commit before the morning cutoff.", "Compare the full cost against their last lunch."] },
    investor: { headline: "Prove a batch can pay for itself.", points: ["Include the team's time in the cost of handover.", "Track repeat orders without a discount.", "I would wait for a second profitable batch before funding expansion."] },
    technicalMentor: { headline: "Run the first service with a form and a spreadsheet.", points: ["Use a single menu and order cutoff.", "Assign a unique collection code to each student.", "Only build a live order tracker if manual updates cause delays."] },
  },
  failureScenarios: [
    { title: "A batch never fills up", cause: "Students have different breaks and cannot agree on a pickup time.", warningSigns: ["Most responses request another slot.", "Orders arrive after the kitchen cutoff."], consequences: "The delivery charge per meal exceeds what students accepted.", prevention: "Start with a class that shares a timetable and confirm the minimum group size up front." },
    { title: "The kitchen misses the deadline", cause: "The restaurant accepts a batch during its busiest period.", warningSigns: ["Confirmation arrives late.", "The kitchen asks to substitute dishes."], consequences: "Students leave for class and request refunds.", prevention: "Limit the first menu to one dish and reserve a prep slot with the kitchen." },
    { title: "Handover costs eat the margin", cause: "Several students miss collection and need individual deliveries.", warningSigns: ["Unclaimed meals pile up.", "Team members keep making extra trips."], consequences: "Time and transport costs exceed the fee per batch.", prevention: "Agree on one approved pickup point and send a reminder before dispatch." },
  ],
  swot: {
    strengths: ["A clear reason to order together", "One campus makes a small pilot practical", "Pre-orders can reduce kitchen uncertainty"],
    weaknesses: ["Reliance on group size", "Little room for delivery delays", "Manual refund handling"],
    opportunities: ["Hostel lunch clubs", "Pre-booked meals for campus events", "Restaurant partnerships for quiet hours"],
    threats: ["Canteen price changes", "Campus delivery restrictions", "Different class timetables"],
  },
  improvedIdea: {
    oneLiner: "A pre-order lunch club for one hostel.",
    fullDescription: "Offer one fixed-price lunch from a nearby restaurant through a simple order form. Students in one hostel reserve by 10 am and collect at one agreed point. Confirm the batch only when delivery costs are covered.",
    changes: ["Replaced app development with an order form", "Limited the pilot to one restaurant and pickup window"],
    reducedRisks: ["Lower upfront spending", "Fewer handover errors"],
    remainingProblems: ["Minimum group size", "Kitchen reliability"],
    tradeoffs: ["Less menu choice", "Manual coordination for each batch"],
  },
  validationExperiment: {
    hypothesis: "Students will reserve lunch in advance if a shared pickup lowers the total price.",
    steps: ["Ask a restaurant for a quote that covers ten meals and delivery to one approved pickup point.", "Compare the per-person cost with what students usually spend.", "Send twenty students the menu, final price and pickup time. Explain that this is a trial.", "Count confirmed reservations within 24 hours. Take no payments during the test."],
    target: "Get at least 10 of 20 students to reserve the same slot at a price that covers the full quoted cost.",
    signals: "Count named reservations for a specific slot. Expressions of interest alone do not show that students can coordinate.",
    nextSteps: ["If the target is met, run one supervised lunch and track actual collection times.", "If fewer than ten reserve, ask which constraint stopped them and test one change."],
  },
};
