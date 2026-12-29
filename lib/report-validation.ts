import type { AnalysisMetric, AnalysisReport, ExpertView, RiskLevel } from "./report";

const riskLevels: RiskLevel[] = ["Low", "Medium", "High", "Critical"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function textList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(text);
}

function level(value: unknown): value is RiskLevel {
  return typeof value === "string" && riskLevels.includes(value as RiskLevel);
}

function metric(value: unknown): value is AnalysisMetric {
  if (!isRecord(value)) return false;
  return level(value.level) && typeof value.score === "number" && Number.isInteger(value.score) && value.score >= 0 && value.score <= 100 && text(value.rationale);
}

function expert(value: unknown): value is ExpertView {
  return isRecord(value) && text(value.headline) && textList(value.points);
}

export function normalizeReport(value: unknown): Omit<AnalysisReport, "source"> | null {
  if (!isRecord(value)) return null;
  const meta = value.meta;
  const metrics = value.metrics;
  const revenueModel = value.revenueModel;
  const experts = value.experts;
  const swot = value.swot;
  const improvedIdea = value.improvedIdea;
  const validationExperiment = value.validationExperiment;

  if (!isRecord(meta) || !level(meta.overallRisk) || typeof meta.riskScore !== "number" || !Number.isInteger(meta.riskScore) || meta.riskScore < 0 || meta.riskScore > 100 || !text(meta.verdict) || !text(meta.summary) || !textList(meta.assumptions) || !textList(meta.facts)) return null;
  if (!isRecord(metrics) || !metric(metrics.technicalComplexity) || !metric(metrics.marketCompetition) || !metric(metrics.financialFeasibility) || !metric(metrics.resourceRequirements)) return null;
  if (!isRecord(revenueModel) || !text(revenueModel.primary) || !text(revenueModel.secondary) || !text(revenueModel.notes)) return null;
  if (!textList(value.weaknessHighlights) || !textList(value.missingFeatures)) return null;
  if (!Array.isArray(value.risks) || !value.risks.every((risk) => isRecord(risk) && text(risk.title) && level(risk.level) && text(risk.explanation) && text(risk.mitigation))) return null;
  if (!Array.isArray(value.alternatives) || !value.alternatives.every((item) => isRecord(item) && text(item.title) && text(item.description) && text(item.tradeoff))) return null;
  if (!isRecord(experts) || !expert(experts.critic) || !expert(experts.investor) || !expert(experts.technicalMentor)) return null;
  if (!Array.isArray(value.failureScenarios) || !value.failureScenarios.every((item) => isRecord(item) && text(item.title) && text(item.cause) && textList(item.warningSigns) && text(item.consequences) && text(item.prevention))) return null;
  if (!isRecord(swot) || !textList(swot.strengths) || !textList(swot.weaknesses) || !textList(swot.opportunities) || !textList(swot.threats)) return null;
  if (!isRecord(improvedIdea) || !text(improvedIdea.oneLiner) || !text(improvedIdea.fullDescription) || !textList(improvedIdea.changes) || !textList(improvedIdea.reducedRisks) || !textList(improvedIdea.remainingProblems) || !textList(improvedIdea.tradeoffs)) return null;
  if (!isRecord(validationExperiment) || !text(validationExperiment.hypothesis) || !textList(validationExperiment.steps) || !text(validationExperiment.target) || !text(validationExperiment.signals) || !textList(validationExperiment.nextSteps)) return null;

  return {
    meta: {
      overallRisk: meta.overallRisk,
      riskScore: meta.riskScore,
      verdict: meta.verdict,
      summary: meta.summary,
      assumptions: meta.assumptions,
      facts: meta.facts,
    },
    metrics: {
      technicalComplexity: metrics.technicalComplexity,
      marketCompetition: metrics.marketCompetition,
      financialFeasibility: metrics.financialFeasibility,
      resourceRequirements: metrics.resourceRequirements,
    },
    revenueModel: { primary: revenueModel.primary, secondary: revenueModel.secondary, notes: revenueModel.notes },
    weaknessHighlights: value.weaknessHighlights,
    missingFeatures: value.missingFeatures,
    risks: value.risks.map((risk) => ({ title: risk.title, level: risk.level as RiskLevel, explanation: risk.explanation, mitigation: risk.mitigation })),
    alternatives: value.alternatives.map((item) => ({ title: item.title, description: item.description, tradeoff: item.tradeoff })),
    experts: { critic: experts.critic, investor: experts.investor, technicalMentor: experts.technicalMentor },
    failureScenarios: value.failureScenarios.map((item) => ({ title: item.title, cause: item.cause, warningSigns: item.warningSigns, consequences: item.consequences, prevention: item.prevention })),
    swot: { strengths: swot.strengths, weaknesses: swot.weaknesses, opportunities: swot.opportunities, threats: swot.threats },
    improvedIdea: { oneLiner: improvedIdea.oneLiner, fullDescription: improvedIdea.fullDescription, changes: improvedIdea.changes, reducedRisks: improvedIdea.reducedRisks, remainingProblems: improvedIdea.remainingProblems, tradeoffs: improvedIdea.tradeoffs },
    validationExperiment: { hypothesis: validationExperiment.hypothesis, steps: validationExperiment.steps, target: validationExperiment.target, signals: validationExperiment.signals, nextSteps: validationExperiment.nextSteps },
  };
}
