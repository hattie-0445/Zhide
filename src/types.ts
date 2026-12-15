export interface MaterialInput {
  role: string;
  industry: string;
  company: string;
  stage: string;
  abilities: string;
  jd: string;
  resume: string;
  extra: string;
}
export type RewriteStyle = 'original' | 'concise' | 'modest' | 'ai' | 'saas';
export interface ResumeSection { title: string; lines: string[] }
export interface ResumeDocument {
  name: string;
  contact: string;
  role: string;
  style: RewriteStyle;
  sections: ResumeSection[];
}
export interface MatchRow {
  requirement: string;
  evidence: string;
  strength: '强' | '中' | '弱';
  supplement: boolean;
  advice: string;
}
export interface Revision { before: string; after: string; reason: string; risk: string }
export interface FollowUp { id: string; tag: string; title: string; hint: string; placeholder: string }
export interface InterviewMaterial {
  questions: string[];
  evidence: string[];
  risks: string[];
  data: string[];
  intro: string;
}
export interface AnalysisResult {
  source: MaterialInput;
  score: number;
  dimensions: { name: string; score: number; note: string }[];
  jd: {
    responsibilities: string[];
    hard: string[];
    implicit: string[];
    keywords: string[];
    ideal: string;
    competencies: { name: string; importance: string; evidence: string }[];
  };
  issues: { priority: string; title: string; detail: string; action: string }[];
  matches: MatchRow[];
  questions: FollowUp[];
  revisions: Revision[];
  resume: ResumeDocument;
  interview: InterviewMaterial;
}
export interface AgentService {
  analyze(input: MaterialInput): Promise<AnalysisResult>;
  generateBullet(context: { input: MaterialInput; question: string }, answer: string): Promise<string>;
  rewriteResume(context: { result: AnalysisResult; bullets: Record<string, string> }, style: RewriteStyle): Promise<ResumeDocument>;
}
export interface Workspace {
  input: MaterialInput;
  result: AnalysisResult | null;
  step: number;
  answers: Record<string, string>;
  bullets: Record<string, string>;
  style: RewriteStyle;
}
