export type IdentifierType = 'CIN' | 'LLPIN' | 'UNKNOWN';

export type SegmentKey =
  | 'listingStatus'
  | 'industryCode'
  | 'stateCode'
  | 'incorporationYear'
  | 'companyCategory'
  | 'registrationNumber'
  | 'llpinPrefix'
  | 'llpinSeparator'
  | 'llpinSequence';

export interface SegmentDetail {
  key: SegmentKey;
  label: string;
  position: string;
  rawValue: string;
  valid: boolean;
  decoded?: string;
  note?: string;
  error?: string;
  historical?: boolean;
}

export interface ValidationIssue {
  segment: SegmentKey | 'format' | 'length';
  label: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface DecodedIdentifierResult {
  id: string;
  originalInput: string;
  normalized: string;
  type: IdentifierType;
  isValidFormat: boolean;
  isDuplicate: boolean;
  duplicateOfLine?: number;
  lineNumber: number;
  segments: SegmentDetail[];
  issues: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: {
    listingStatus?: string;
    listingCode?: string;
    industryCode?: string;
    industryDescription?: string;
    industryBasisNote?: string;
    stateCode?: string;
    stateName?: string;
    rocHint?: string;
    incorporationYear?: number;
    companyCategoryCode?: string;
    companyCategoryName?: string;
    registrationNumber?: string;
    llpinNote?: string;
  };
  verificationDisclaimer: string;
}

export interface BatchDecodeSummary {
  totalEntered: number;
  nonEmptyCount: number;
  blankLinesSkipped: number;
  validCount: number;
  invalidCount: number;
  cinCount: number;
  llpinCount: number;
  unknownCount: number;
  duplicateCount: number;
  uniqueCount: number;
  processingTimeMs: number;
}

export interface BatchDecodeOutput {
  results: DecodedIdentifierResult[];
  summary: BatchDecodeSummary;
}

export interface SourceReference {
  title: string;
  url: string;
  publisher?: string;
  publicationDate?: string;
  sourceType: 'MCA' | 'Annual Report' | 'Official Website' | 'Stock Exchange' | 'News' | 'Database' | 'User Document';
}

export interface FinancialPoint {
  period: string;
  revenueCr: number | null;
  netProfitCr: number | null;
  basis?: 'Standalone' | 'Consolidated' | 'Unspecified';
  currency?: string;
  sourceTitle: string;
  sourceUrl?: string;
}

export interface TimelineEvent {
  year: string;
  date?: string;
  title: string;
  description: string;
  category: 'Milestone' | 'Financial' | 'Expansion' | 'Acquisition' | 'Filing' | 'Leadership' | 'Risk';
  sourceTitle?: string;
  sourceUrl?: string;
}

export interface DirectorRecord {
  name: string;
  role: string;
  din?: string;
  appointmentDate?: string;
  sourceTitle?: string;
}

export interface CorporateFiling {
  title: string;
  date?: string;
  formType?: string;
  summary: string;
  sourceUrl?: string;
}

export interface CompanyReport {
  id: string;
  query: string;
  companyName: string;
  identifier?: string;
  identifierType?: IdentifierType;
  decodedIdentity?: DecodedIdentifierResult;
  researchMode: 'live_grounded' | 'user_evidence';
  generatedAt: string;
  overview: string;
  whatCompanyDoes: string;
  mainBusinessActivities: string[];
  productsAndServices: string[];
  industry: string;
  businessModel: string;
  historicalDevelopments: TimelineEvent[];
  financials: {
    summary: string;
    available: boolean;
    unit: string;
    points: FinancialPoint[];
  };
  directors: DirectorRecord[];
  corporateFilings: CorporateFiling[];
  expansionsAndAcquisitions: string[];
  risks: string[];
  verifiedFacts: string[];
  aiInterpretation: string[];
  dataLimitations: string[];
  sources: SourceReference[];
  evidenceChunks: EvidenceChunk[];
  savedCopilotInsights?: SavedCopilotInsight[];
}

export interface EvidenceChunk {
  id: string;
  title: string;
  content: string;
  sourceTitle: string;
  sourceUrl?: string;
  publicationDate?: string;
  pageNumber?: string;
}

export interface CopilotCitation {
  documentName: string;
  periodOrDate?: string;
  pageNumber?: string;
  url?: string;
  snippet?: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: CopilotCitation[];
  factVsInterpretationNote?: string;
  isUnverifiedFallback?: boolean;
  addedToReport?: boolean;
}

export interface SavedCopilotInsight {
  id: string;
  question: string;
  answer: string;
  citations: CopilotCitation[];
  savedAt: string;
}

export type AppRoute = 'home' | 'decoder' | 'intelligence' | 'about';
