export type ResearchMode = 'QUICK_DISCOVERY' | 'DEEP_INVESTIGATION' | 'COMPARATIVE_EXPERIMENT';

export type InvestigationStatus =
  | 'QUEUED'
  | 'PLANNING'
  | 'RESEARCHING'
  | 'ANALYZING'
  | 'GENERATING_REPORT'
  | 'COMPLETED'
  | 'PARTIAL'
  | 'FAILED'
  | 'CANCELLED';

export type EvidenceClassification =
  | 'SUPPORTING'
  | 'CONTRADICTING'
  | 'MIXED'
  | 'INCONCLUSIVE'
  | 'NOT_RELEVANT';

export type ExtractionStatus = 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'TIMEOUT' | 'BLOCKED';

export interface UserPreferences {
  theme: 'science-kingdom' | 'obsidian-high-contrast';
  animationsEnabled: boolean;
  reducedMotion: boolean;
  notificationsEnabled: boolean;
  defaultResearchMode: ResearchMode;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'RESEARCHER' | 'ADMIN';
  emailVerified: boolean;
  affiliation?: string;
  preferences: UserPreferences;
  createdAt: string;
}

export interface AgentRoleStatus {
  agentKey: string;
  agentName: string;
  characterName: string;
  characterTitle: string;
  responsibilities: string[];
  status: 'IDLE' | 'ACTIVE' | 'COMPLETED' | 'ERROR';
  currentInvestigationId?: string;
  lastActivityAt?: string;
  lastSummary?: string;
  errorMessage?: string;
}

export interface Investigation {
  id: string;
  userId: string;
  title: string;
  question: string;
  objectives: string[];
  comparisonTargets?: string[];
  mode: ResearchMode;
  status: InvestigationStatus;
  currentStage: string;
  progressPercent: number;
  sourcesCollectedCount: number;
  sourcesTargetCount: number;
  evidenceCount: number;
  contradictionCount: number;
  errorMessage?: string;
  partialCompletionNote?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  activeAgents?: Record<string, string>;
}

export interface SourceRecord {
  id: string;
  investigationId: string;
  title: string;
  url: string;
  domain: string;
  authors: string[];
  publicationDate?: string;
  retrievedAt: string;
  publicationType: string;
  abstractText?: string;
  extractedText?: string;
  extractionStatus: ExtractionStatus;
  sourceReliabilityAssessment: string;
  limitations?: string;
  errorMessage?: string;
  tinyfishRunId?: string;
}

export interface EvidenceRecord {
  id: string;
  investigationId: string;
  sourceId: string;
  sourceTitle: string;
  sourceUrl: string;
  claim: string;
  supportingPassage: string;
  studyType: string;
  population?: string;
  sampleSize?: string;
  interventions: string[];
  comparators: string[];
  outcomes: string;
  isCausal: boolean;
  classification: EvidenceClassification;
  limitations: string[];
  reliabilityNote: string;
  rubricExplanation: string;
}

export interface ContradictionItem {
  id: string;
  topic: string;
  summary: string;
  studyATitle: string;
  studyAUrl: string;
  studyAFinding: string;
  studyBTitle: string;
  studyBUrl: string;
  studyBFinding: string;
  conflictType: 'GENUINE_CONTRADICTION' | 'METHODOLOGICAL_DIFFERENCE' | 'POPULATION_DIFFERENCE' | 'SCOPE_DIFFERENCE';
  explanation: string;
}

export interface ReportCitation {
  index: number;
  sourceId: string;
  title: string;
  url: string;
  domain: string;
  publicationDate?: string;
  authors?: string[];
}

export interface ReportClaimItem {
  statement: string;
  classification: EvidenceClassification;
  citationIndices: number[];
  supportingPassage?: string;
}

export interface ResearchReport {
  id: string;
  investigationId: string;
  title: string;
  researchQuestion: string;
  researchDate: string;
  mode: ResearchMode;
  methodology: string;
  sourcesSearchedCount: number;
  keyFindings: ReportClaimItem[];
  supportingEvidence: ReportClaimItem[];
  contradictingEvidence: ReportClaimItem[];
  mixedOrInconclusiveEvidence: ReportClaimItem[];
  studyComparison: string;
  contradictions: ContradictionItem[];
  limitations: string[];
  uncertainties: string[];
  finalSummary: string;
  references: ReportCitation[];
  disclaimer: string;
  generatedAt: string;
}

export interface ConversationMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  citations: ReportCitation[];
  uncertaintyNote?: string;
  createdAt: string;
}

export interface BookmarkRecord {
  id: string;
  investigationId: string;
  investigationTitle: string;
  category: string;
  collectionName: string;
  notes: string;
  createdAt: string;
}

export interface SessionInfo {
  id: string;
  current: boolean;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
}

export interface AuditEvent {
  id: string;
  eventType: string;
  description: string;
  ipAddress?: string;
  timestamp: string;
  status: string;
}

export interface ScienceConsoleStatus {
  overallStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  springBootStatus: string;
  pythonServiceStatus: string;
  mongoStatus: string;
  redisStatus: string;
  tinyfishConfigured: boolean;
  tinyfishConnectivity: string;
  llmProvider: string;
  llmModel: string;
  llmConfigured: boolean;
  queueDepth: number;
  activeWorkers: number;
  averageLatencyMs: number;
  recentFailures: Array<{ timestamp: string; service: string; message: string }>;
  recentSecurityEvents: AuditEvent[];
}
