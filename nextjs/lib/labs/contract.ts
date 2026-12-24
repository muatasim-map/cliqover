export type Category = {
  id: string;
  label: string;
  description: string;
  score: number | null;
  coveragePercent: number | null;
  assessedCount: number;
  totalApplicableCount: number;
};

export type Module = {
  id: string;
  name: string;
  categoryId: string;
  status: string;
  checksCount: number;
  assessedCount: number;
};

export type Check = {
  id: string;
  moduleId: string;
  categoryId: string;
  name: string;
  status: string;
  severity: string | null;
  observedResult: string | null;
  evidence: string | null;
  evidenceType?: string | null;
  businessImpact: string | null;
  relevantService: string | null;
  confidence: string | null;
  score: number | null;
  sourceUrl: string | null;
};

export type Report = {
  auditId: string;
  finalUrl: string;
  identity: { title: string };
  overallScore: number | null;
  overallCoveragePercent: number | null;
  coverageLabel: string;
  scoreLabel: string;
  categories: Category[];
  modules: Module[];
  checks: Check[];
  priorityFindings: Check[];
  recommendedServices: { service: string; findingCount: number }[];
  providers: { id: string; name: string; status: string; message: string }[];
  webVitals: Record<string, unknown>;
  aiSummary?: {
    executiveSummary?: string;
    caveat?: string;
    uiuxInterpretation?: string | null;
    mobileInterpretation?: string | null;
    conversionInterpretation?: string | null;
  };
  metrics: Record<string, number | boolean | null>;
  scopeNote: string;
  limitations: string[];
};

export type Packet = Record<string, unknown>;
export type AuditStage = { id: string; title: string; status: string; category?: string; detail?: string };
export type AuditFeedEntry = {
  id: string;
  text: string;
  status: 'complete' | 'active' | 'warning' | 'unavailable' | 'info';
  elapsedSec: number;
};
export type AuditModuleProgress = {
  id: string;
  name: string;
  group?: string;
  status: string;
  assessedCount?: number;
  checksCount?: number;
};
export type AuditTelemetry = {
  completedModules?: number;
  totalModules?: number;
  partialChecksCount?: number;
  pulseSeq?: number;
};
export const object = (value: unknown): Packet =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Packet : {};
export const label = (value: string) => value.replace(/_/g, ' ');
export const measure = (value: unknown, suffix = '') =>
  typeof value === 'number' && Number.isFinite(value) ? String(value) + suffix : 'Not assessed';

export function asReport(value: unknown): Report | undefined {
  const data = object(value);
  if (typeof data.auditId === 'string' && Array.isArray(data.categories) &&
      Array.isArray(data.modules) && Array.isArray(data.checks)) return data as Report;
}

export type SpecimenData = Pick<Report, 'overallScore' | 'finalUrl' | 'categories'> & {
  checks: Pick<Check, 'id' | 'categoryId' | 'name' | 'status' | 'observedResult'>[];
};
