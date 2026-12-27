import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ComicBadge,
  ComicPanel,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Empty,
  Input,
  Skeleton,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from '@devbrock/comic-ui';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageSquareText,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  CompanyReport,
  CopilotMessage,
  SavedCopilotInsight,
} from '../types/cinova';
import { DOCUMENTED_COMPANIES } from '../data/samples';
import { decodeSingleIdentifier } from '../lib/validation/cinParser';
import { sanitizeExternalUrl } from '../lib/security';
import { generateCompanyReportPdf } from '../lib/pdf/reportPdf';
import { FinancialChart } from '../features/intelligence/FinancialChart';
import { CinovaCopilot } from '../features/intelligence/CinovaCopilot';

const INTELLIGENCE_BANNER = '/src/assets/images/cinova_intelligence_banner_1798348902633.jpg';

interface IntelligencePageProps {
  initialQuery?: string;
  initialIdentifier?: string;
  onConsumeInitial?: () => void;
}

export function IntelligencePage({
  initialQuery,
  initialIdentifier,
  onConsumeInitial,
}: IntelligencePageProps) {
  const [companyQuery, setCompanyQuery] = useState('');
  const [identifierInput, setIdentifierInput] = useState('');
  const [researchTab, setResearchTab] = useState<'live' | 'evidence'>('live');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [evidenceConsent, setEvidenceConsent] = useState(false);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const [report, setReport] = useState<CompanyReport | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<'overview' | 'financials' | 'governance' | 'sources' | 'copilot'>('overview');

  // Company-scoped Copilot conversations (keyed by report.id so threads never mix)
  const [conversations, setConversations] = useState<Record<string, CopilotMessage[]>>({});

  // Confirmation dialog when switching company with an active chat
  const [pendingSwitch, setPendingSwitch] = useState<{
    query: string;
    identifier?: string;
    mode: 'live_grounded' | 'user_evidence';
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (active && typeof data.aiConfigured === 'boolean') {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        if (active) setAiConfigured(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const executeResearch = useCallback(
    async (params: {
      query: string;
      identifier?: string;
      mode: 'live_grounded' | 'user_evidence';
    }) => {
      setIsLoading(true);
      setErrorMsg(null);

      try {
        const response = await fetch('/api/research', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: params.query,
            identifier: params.identifier || undefined,
            mode: params.mode,
            userEvidenceTitle: params.mode === 'user_evidence' ? evidenceTitle || undefined : undefined,
            userEvidenceText: params.mode === 'user_evidence' ? evidenceText : undefined,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Company research request failed.');
        }

        const nextReport = data.report as CompanyReport;
        setReport(nextReport);
        setActiveViewTab('overview');
        toast({
          title: 'Company report ready',
          description: `Generated ${nextReport.companyName} dossier with ${nextReport.sources.length} source reference${nextReport.sources.length === 1 ? '' : 's'}.`,
        });
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to complete company research right now.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [evidenceText, evidenceTitle]
  );

  const requestResearch = useCallback(
    (params: {
      query: string;
      identifier?: string;
      mode: 'live_grounded' | 'user_evidence';
    }) => {
      const currentMessages = report ? conversations[report.id] ?? [] : [];
      if (report && currentMessages.length > 0 && params.query.toLowerCase() !== report.companyName.toLowerCase()) {
        setPendingSwitch(params);
        return;
      }
      void executeResearch(params);
    },
    [conversations, executeResearch, report]
  );

  useEffect(() => {
    if (initialQuery || initialIdentifier) {
      const q = initialQuery || initialIdentifier || '';
      setCompanyQuery(q);
      if (initialIdentifier) {
        setIdentifierInput(initialIdentifier);
      }
      onConsumeInitial?.();
    }
  }, [initialQuery, initialIdentifier, onConsumeInitial]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuery = companyQuery.trim() || identifierInput.trim();
    if (!trimmedQuery) {
      setErrorMsg('Enter a company name or CIN/LLPIN to start research.');
      return;
    }

    if (researchTab === 'evidence') {
      if (!evidenceText.trim()) {
        setErrorMsg('Paste company filings, annual report excerpts, or notes before analyzing supplied evidence.');
        return;
      }
      if (!evidenceConsent) {
        setErrorMsg('Please confirm consent before sending supplied documents for AI analysis.');
        return;
      }
      requestResearch({
        query: trimmedQuery,
        identifier: identifierInput.trim() || undefined,
        mode: 'user_evidence',
      });
      return;
    }

    requestResearch({
      query: trimmedQuery,
      identifier: identifierInput.trim() || undefined,
      mode: 'live_grounded',
    });
  };

  const handleQuickCompany = (name: string, cin: string) => {
    setCompanyQuery(name);
    setIdentifierInput(cin);
    setResearchTab('live');
    requestResearch({ query: name, identifier: cin, mode: 'live_grounded' });
  };

  const handleBuildLocalIdentityPreview = () => {
    const idRaw = identifierInput.trim() || companyQuery.trim();
    const decoded = decodeSingleIdentifier(idRaw);
    const title = companyQuery.trim() || decoded.normalized;
    const localReport: CompanyReport = {
      id: `local-${Date.now()}`,
      query: title,
      companyName: title,
      identifier: decoded.type !== 'UNKNOWN' ? decoded.normalized : undefined,
      identifierType: decoded.type,
      decodedIdentity: decoded,
      researchMode: 'user_evidence',
      generatedAt: new Date().toISOString().slice(0, 10),
      overview:
        decoded.type === 'CIN'
          ? `Structural identity decoded locally for ${decoded.normalized}. ${decoded.summary.listingStatus ?? ''} ${decoded.summary.companyCategoryName ?? ''} incorporated in ${decoded.summary.incorporationYear ?? 'an unrecognised year'} (${decoded.summary.stateName ?? 'unrecognised state'}). Live company narrative and financial statements require online research or user-supplied evidence.`
          : decoded.type === 'LLPIN'
          ? `Structural LLPIN check completed locally for ${decoded.normalized}. Entity name, partners, state, and financials require official MCA records or user-supplied filings.`
          : 'No valid CIN/LLPIN was detected. Provide a valid identifier or run live company research.',
      whatCompanyDoes: 'Information not available from the retrieved sources.',
      mainBusinessActivities: [],
      productsAndServices: [],
      industry: decoded.summary.industryDescription ?? 'Information not available from the retrieved sources.',
      businessModel: 'Information not available from the retrieved sources.',
      historicalDevelopments: [],
      financials: {
        summary: 'Information not available from the retrieved sources. Run Live Web Research or supply financial statements to populate charts.',
        available: false,
        unit: 'INR Crore',
        points: [],
      },
      directors: [],
      corporateFilings: [],
      expansionsAndAcquisitions: [],
      risks: [],
      verifiedFacts: [
        `Format check status: ${decoded.isValidFormat ? 'VALID FORMAT' : 'INVALID FORMAT'} (${decoded.type}).`,
        decoded.verificationDisclaimer,
      ],
      aiInterpretation: [],
      dataLimitations: [
        'Local structural preview only — no external search or Gemini API call was made.',
      ],
      sources: [
        {
          title: 'CINOVA Local Structural Validation Engine',
          url: '',
          publicationDate: new Date().toISOString().slice(0, 10),
          sourceType: 'User Document',
        },
      ],
      evidenceChunks: [],
      savedCopilotInsights: [],
    };
    setReport(localReport);
    setActiveViewTab('overview');
    setErrorMsg(null);
  };

  const handleDownloadPdf = () => {
    if (!report) return;
    setIsExportingPdf(true);
    window.setTimeout(() => {
      try {
        const filename = generateCompanyReportPdf(report);
        toast({
          title: 'PDF report downloaded',
          description: `Saved ${filename}.`,
        });
      } catch (err) {
        toast({
          title: 'PDF export failed',
          description: err instanceof Error ? err.message : 'Unable to generate company PDF.',
          variant: 'destructive',
        });
      } finally {
        setIsExportingPdf(false);
      }
    }, 24);
  };

  const handleMessagesChange = (next: CopilotMessage[]) => {
    if (!report) return;
    setConversations((prev) => ({
      ...prev,
      [report.id]: next,
    }));
  };

  const handleAddInsightToReport = (insight: SavedCopilotInsight) => {
    if (!report) return;
    setReport({
      ...report,
      savedCopilotInsights: [...(report.savedCopilotInsights ?? []), insight],
    });
  };

  const currentMessages = report ? conversations[report.id] ?? [] : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header Banner */}
      <ComicPanel variant="thick" className="overflow-hidden bg-card">
        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <ComicBadge variant="caption" color="secondary" className="mb-2 text-black">
              Source-Grounded Corporate Research
            </ComicBadge>
            <h1 className="text-4xl text-foreground sm:text-5xl">Company Intelligence</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Search an Indian company or analyze your own pasted filings to build a source-traceable dossier, inspect reported financials, export a complete PDF report, and chat with CINOVA Copilot.
            </p>
          </div>
          <div className="border-t-4 border-ink lg:col-span-5 lg:border-l-4 lg:border-t-0">
            {!bannerFailed ? (
              <img
                src={INTELLIGENCE_BANNER}
                alt="Comic-book editorial illustration of stylized corporate headquarters, filing binders, magnifying lens, and rising chart bars"
                className="aspect-[16/9] h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
              />
            ) : (
              <div className="flex aspect-[16/9] h-full w-full flex-col items-center justify-center bg-hero-blue/15 p-6 text-center">
                <Building2 className="h-12 w-12 text-hero-blue" />
                <p className="mt-2 font-display text-2xl text-foreground">Grounded Intelligence</p>
              </div>
            )}
          </div>
        </div>
      </ComicPanel>

      {/* Search & Research Mode Form */}
      <ComicPanel variant="default" headerLabel="Start Company Research" className="bg-card overflow-hidden">
        <div className="p-5 sm:p-6">
        <Tabs value={researchTab} onValueChange={(v) => setResearchTab(v as 'live' | 'evidence')}>
          <TabsList className="mb-4 border-3 border-ink bg-muted">
            <TabsTrigger value="live" className="font-bold">Live Web Research</TabsTrigger>
            <TabsTrigger value="evidence" className="font-bold">Analyze Supplied Evidence</TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="company-name-input" className="mb-1.5 block text-sm font-bold text-foreground">
                  Company Name
                </label>
                <Input
                  id="company-name-input"
                  value={companyQuery}
                  onChange={(e) => setCompanyQuery(e.target.value)}
                  placeholder="e.g. Tata Consultancy Services Limited"
                  className="border-3 border-ink bg-background"
                />
              </div>
              <div>
                <label htmlFor="company-id-input" className="mb-1.5 block text-sm font-bold text-foreground">
                  CIN or LLPIN (optional)
                </label>
                <Input
                  id="company-id-input"
                  value={identifierInput}
                  onChange={(e) => setIdentifierInput(e.target.value)}
                  placeholder="e.g. L22210MH1995PLC084781"
                  className="border-3 border-ink bg-background font-mono"
                />
              </div>
            </div>

            <TabsContent value="evidence" className="mt-0 space-y-3">
              <div>
                <label htmlFor="evidence-title-input" className="mb-1.5 block text-sm font-bold text-foreground">
                  Document / Source Title
                </label>
                <Input
                  id="evidence-title-input"
                  value={evidenceTitle}
                  onChange={(e) => setEvidenceTitle(e.target.value)}
                  placeholder="e.g. FY2025 Annual Report — Board Summary"
                  className="border-3 border-ink bg-background"
                />
              </div>
              <div>
                <label htmlFor="evidence-text-input" className="mb-1.5 block text-sm font-bold text-foreground">
                  Paste Public Filing Excerpt or Company Notes
                </label>
                <Textarea
                  id="evidence-text-input"
                  value={evidenceText}
                  onChange={(e) => setEvidenceText(e.target.value)}
                  rows={5}
                  placeholder="Paste text from annual reports, financial statements, press releases, or filings here…"
                  className="border-3 border-ink bg-background text-sm"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={evidenceConsent}
                  onChange={(e) => setEvidenceConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[hsl(var(--hero-blue))]"
                />
                <span>
                  I understand this pasted text will be sent to the server-side Gemini API for structured analysis and Q&A. Do not paste confidential or privileged material without permission.
                </span>
              </label>
            </TabsContent>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="hero" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Spinner className="mr-2 h-4 w-4" />
                    Researching…
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {researchTab === 'live' ? 'Generate Grounded Report' : 'Analyze Supplied Evidence'}
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={!companyQuery.trim() && !identifierInput.trim()}
                onClick={handleBuildLocalIdentityPreview}
              >
                <Search className="mr-1.5 h-4 w-4" />
                Decode Identity Only (Offline)
              </Button>
            </div>
          </form>
        </Tabs>

        {aiConfigured === false && (
          <Alert className="mt-4 border-2 border-hero-red bg-hero-red/10">
            <ShieldAlert className="h-4 w-4 text-hero-red" />
            <AlertTitle className="font-display text-lg text-foreground">
              Live AI Research Not Configured
            </AlertTitle>
            <AlertDescription className="text-xs leading-relaxed text-foreground">
              <code className="font-mono">GEMINI_API_KEY</code> is not set on this server. You can still use <strong>Decode Identity Only (Offline)</strong> and the full <strong>CIN & LLPIN Decoder</strong>. To enable live web research and CINOVA Copilot, configure <code className="font-mono">GEMINI_API_KEY</code> in Settings &gt; Secrets or Vercel Environment Variables.
            </AlertDescription>
          </Alert>
        )}

        {/* Quick Documented Companies */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t-2 border-ink/15 pt-4 text-xs">
          <span className="font-bold text-foreground">Documented examples:</span>
          {DOCUMENTED_COMPANIES.map((co) => (
            <button
              key={co.cin}
              type="button"
              onClick={() => handleQuickCompany(co.name, co.cin)}
              className="border-2 border-ink bg-background px-2.5 py-1 font-semibold text-foreground transition-colors hover:bg-hero-yellow hover:text-black"
            >
              {co.name.replace(' Limited', '')}
            </button>
          ))}
        </div>
        </div>
      </ComicPanel>

      {/* Error State */}
      {errorMsg && (
        <Alert variant="destructive" className="border-3 border-ink shadow-panel">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle className="font-display text-lg">Research Unavailable</AlertTitle>
          <AlertDescription className="text-sm">{errorMsg}</AlertDescription>
        </Alert>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <ComicPanel variant="default" className="bg-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Spinner className="h-5 w-5" />
            <p className="text-sm font-bold text-foreground">
              Collecting grounded sources, verifying references, and building dossier…
            </p>
          </div>
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        </ComicPanel>
      )}

      {/* Empty State */}
      {!report && !isLoading && (
        <Empty
          icon={<Building2 className="h-10 w-10 text-hero-blue" />}
          title="No company report open yet"
          description="Search an Indian company, click a documented example above, or paste your own filing excerpt to generate a structured research dossier and unlock CINOVA Copilot."
        />
      )}

      {/* Populated Report + Integrated Copilot */}
      {report && !isLoading && (
        <div className="space-y-6">
          {/* Identity Header */}
          <ComicPanel variant="thick" className="bg-card p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
                  <span>
                    {report.researchMode === 'live_grounded'
                      ? 'Grounded Public Web Research'
                      : 'Local / Supplied Evidence'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Generated {report.generatedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{report.sources.length} source{report.sources.length === 1 ? '' : 's'}</span>
                </div>
                <h2 className="text-3xl leading-tight text-foreground sm:text-4xl">
                  {report.companyName}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {report.identifier && (
                    <Badge variant="outline" className="border-2 border-ink font-mono text-xs font-bold">
                      {report.identifierType}: {report.identifier}
                    </Badge>
                  )}
                  {report.decodedIdentity?.summary.listingStatus && (
                    <Badge variant="secondary" className="border-2 border-ink text-xs font-bold">
                      {report.decodedIdentity.summary.listingStatus}
                    </Badge>
                  )}
                  {report.decodedIdentity?.summary.stateName && (
                    <Badge variant="outline" className="border-2 border-ink text-xs font-bold">
                      {report.decodedIdentity.summary.stateName}
                    </Badge>
                  )}
                  {report.decodedIdentity?.summary.incorporationYear && (
                    <Badge variant="outline" className="border-2 border-ink text-xs font-bold tabular-nums">
                      Inc. {report.decodedIdentity.summary.incorporationYear}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  variant="heroBlue"
                  onClick={() => setActiveViewTab('copilot')}
                >
                  <MessageSquareText className="mr-1.5 h-4 w-4" />
                  Open Copilot
                </Button>
                <Button
                  variant="hero"
                  onClick={handleDownloadPdf}
                  disabled={isExportingPdf}
                >
                  {isExportingPdf ? (
                    <>
                      <Spinner className="mr-1.5 h-4 w-4" />
                      Building PDF…
                    </>
                  ) : (
                    <>
                      <FileText className="mr-1.5 h-4 w-4" />
                      Download Complete PDF Report
                    </>
                  )}
                </Button>
              </div>
            </div>
          </ComicPanel>

          {/* Report Sections */}
          <Tabs
            value={activeViewTab}
            onValueChange={(v) =>
              setActiveViewTab(v as 'overview' | 'financials' | 'governance' | 'sources' | 'copilot')
            }
          >
            <TabsList className="flex h-auto flex-wrap justify-start gap-1 border-3 border-ink bg-muted p-1.5">
              <TabsTrigger value="overview" className="font-bold">Overview & Timeline</TabsTrigger>
              <TabsTrigger value="financials" className="font-bold">Financials</TabsTrigger>
              <TabsTrigger value="governance" className="font-bold">Directors & Filings</TabsTrigger>
              <TabsTrigger value="sources" className="font-bold">Sources & Risks ({report.sources.length})</TabsTrigger>
              <TabsTrigger value="copilot" className="font-bold">
                CINOVA Copilot ({currentMessages.length})
              </TabsTrigger>
            </TabsList>

            {/* OVERVIEW & TIMELINE */}
            <TabsContent value="overview" className="mt-5 space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="border-3 border-ink bg-card shadow-panel lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-2xl">Company Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm leading-relaxed text-foreground">
                    <p>{report.overview}</p>
                    <div>
                      <h4 className="font-display text-lg text-hero-blue">What the company does</h4>
                      <p className="mt-1 text-muted-foreground">{report.whatCompanyDoes}</p>
                    </div>
                    <div>
                      <h4 className="font-display text-lg text-hero-blue">Business Model</h4>
                      <p className="mt-1 text-muted-foreground">{report.businessModel}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="text-2xl">Activities & Offerings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div>
                      <p className="font-bold text-foreground">Industry</p>
                      <p className="mt-0.5 text-muted-foreground">{report.industry}</p>
                    </div>
                    <div>
                      <p className="font-bold text-foreground">Main Business Activities</p>
                      {report.mainBusinessActivities.length > 0 ? (
                        <ul className="mt-1 space-y-1 text-muted-foreground">
                          {report.mainBusinessActivities.map((a, idx) => (
                            <li key={idx}>• {a}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Information not available from the retrieved sources.
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-foreground">Products & Services</p>
                      {report.productsAndServices.length > 0 ? (
                        <ul className="mt-1 space-y-1 text-muted-foreground">
                          {report.productsAndServices.map((p, idx) => (
                            <li key={idx}>• {p}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Information not available from the retrieved sources.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Historical Timeline */}
              <Card className="border-3 border-ink bg-card shadow-panel">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-5 w-5 text-hero-blue" />
                    <CardTitle className="text-2xl">Historical Developments (3–5 Years)</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {report.historicalDevelopments.length > 0 ? (
                    <div className="space-y-3">
                      {report.historicalDevelopments.map((evt, idx) => {
                        const safeUrl = sanitizeExternalUrl(evt.sourceUrl);
                        return (
                          <div
                            key={`${evt.year}-${idx}`}
                            className="border-2 border-ink bg-background p-4"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
                              <span className="font-mono text-hero-blue">{evt.date || evt.year}</span>
                              <span aria-hidden="true">·</span>
                              <span>{evt.category}</span>
                              {evt.sourceTitle && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{evt.sourceTitle}</span>
                                </>
                              )}
                            </div>
                            <h4 className="mt-1 font-display text-xl text-foreground">{evt.title}</h4>
                            <p className="mt-1 text-sm text-muted-foreground">{evt.description}</p>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-hero-blue hover:underline"
                              >
                                View source <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Information not available from the retrieved sources.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Verified Facts vs AI Interpretation */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl">
                      <CheckCircle2 className="h-5 w-5 text-gamma-green" />
                      Verified Facts
                    </CardTitle>
                    <CardDescription>Extracted directly from retrieved sources or format checks.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {report.verifiedFacts.length > 0 ? (
                      <ul className="space-y-2 text-sm text-foreground">
                        {report.verifiedFacts.map((fact, idx) => (
                          <li key={idx}>• {fact}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">Review attached sources for verified factual items.</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl">
                      <Sparkles className="h-5 w-5 text-hero-blue" />
                      AI Interpretation
                    </CardTitle>
                    <CardDescription>Analytical synthesis — distinct from verified factual filings.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {report.aiInterpretation.length > 0 ? (
                      <ul className="space-y-2 text-sm text-foreground">
                        {report.aiInterpretation.map((note, idx) => (
                          <li key={idx}>• {note}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No analytical interpretation recorded.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* FINANCIALS */}
            <TabsContent value="financials" className="mt-5 space-y-6">
              <Card className="border-3 border-ink bg-card shadow-panel">
                <CardHeader>
                  <CardTitle className="text-2xl">Revenue & Profit Trends</CardTitle>
                  <CardDescription>{report.financials.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {report.financials.available && report.financials.points.length > 0 ? (
                    <>
                      <FinancialChart
                        points={report.financials.points}
                        unit={report.financials.unit}
                      />
                      <div className="overflow-x-auto border-3 border-ink">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b-3 border-ink bg-hero-yellow text-xs font-bold text-black">
                            <tr>
                              <th className="px-3 py-2.5">Period</th>
                              <th className="px-3 py-2.5">Basis</th>
                              <th className="px-3 py-2.5 text-right">Revenue ({report.financials.unit})</th>
                              <th className="px-3 py-2.5 text-right">Net Profit ({report.financials.unit})</th>
                              <th className="px-3 py-2.5">Source</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-ink/20 bg-background">
                            {report.financials.points.map((pt, idx) => (
                              <tr key={`${pt.period}-${idx}`}>
                                <td className="px-3 py-2 font-mono font-bold">{pt.period}</td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">{pt.basis ?? 'Unspecified'}</td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {pt.revenueCr !== null ? pt.revenueCr.toLocaleString('en-IN') : 'N/A'}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {pt.netProfitCr !== null ? pt.netProfitCr.toLocaleString('en-IN') : 'N/A'}
                                </td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">{pt.sourceTitle}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <Empty
                      icon={<FileText className="h-8 w-8 text-muted-foreground" />}
                      title="No verified financial figures available"
                      description="CINOVA never generates charts from invented or estimated numbers. Re-run Live Web Research or paste verified financial statement excerpts to plot trends."
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* DIRECTORS & FILINGS */}
            <TabsContent value="governance" className="mt-5 space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl">
                      <Users className="h-5 w-5 text-hero-blue" />
                      Directors & Management
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {report.directors.length > 0 ? (
                      <div className="space-y-3">
                        {report.directors.map((d, idx) => (
                          <div key={`${d.name}-${idx}`} className="border-2 border-ink bg-background p-3">
                            <p className="font-bold text-foreground">{d.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {d.role}
                              {d.din ? ` · DIN: ${d.din}` : ''}
                              {d.appointmentDate ? ` · Appointed ${d.appointmentDate}` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Information not available from the retrieved sources.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="text-2xl">Corporate Filings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {report.corporateFilings.length > 0 ? (
                      <div className="space-y-3">
                        {report.corporateFilings.map((f, idx) => (
                          <div key={`${f.title}-${idx}`} className="border-2 border-ink bg-background p-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-hero-blue">
                              <span>{f.formType ?? 'Filing'}</span>
                              {f.date && <span>· {f.date}</span>}
                            </div>
                            <p className="mt-0.5 text-sm font-bold text-foreground">{f.title}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">{f.summary}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Information not available from the retrieved sources.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* SOURCES & RISKS */}
            <TabsContent value="sources" className="mt-5 space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="text-2xl">Expansions & Acquisitions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {report.expansionsAndAcquisitions.length > 0 ? (
                      <ul className="space-y-2 text-sm text-foreground">
                        {report.expansionsAndAcquisitions.map((e, idx) => (
                          <li key={idx}>• {e}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Information not available from the retrieved sources.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-3 border-ink bg-card shadow-panel">
                  <CardHeader>
                    <CardTitle className="text-2xl">Noteworthy Risks</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {report.risks.length > 0 ? (
                      <ul className="space-y-2 text-sm text-foreground">
                        {report.risks.map((r, idx) => (
                          <li key={idx}>• {r}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Information not available from the retrieved sources.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="border-3 border-ink bg-card shadow-panel">
                <CardHeader>
                  <CardTitle className="text-2xl">Retrieved Sources & Publication Dates</CardTitle>
                </CardHeader>
                <CardContent>
                  {report.sources.length > 0 ? (
                    <ul className="space-y-3">
                      {report.sources.map((s, idx) => {
                        const safeUrl = sanitizeExternalUrl(s.url);
                        return (
                          <li key={`${s.title}-${idx}`} className="border-2 border-ink bg-background p-3 text-sm">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
                              <span className="text-hero-blue">{s.sourceType}</span>
                              {s.publisher && <span>· {s.publisher}</span>}
                              {s.publicationDate && <span>· {s.publicationDate}</span>}
                            </div>
                            <p className="mt-1 font-bold text-foreground">{s.title}</p>
                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-flex items-center gap-1 break-all text-xs font-semibold text-hero-blue hover:underline"
                              >
                                {safeUrl}
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="mt-1 block text-xs text-muted-foreground">Local / user-supplied reference</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No external source URLs available.</p>
                  )}

                  {report.dataLimitations.length > 0 && (
                    <div className="mt-5 border-t-2 border-ink/20 pt-4">
                      <p className="text-xs font-bold text-foreground">Data Limitations</p>
                      <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                        {report.dataLimitations.map((lim, idx) => (
                          <li key={idx}>• {lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* CINOVA COPILOT */}
            <TabsContent value="copilot" className="mt-5">
              <CinovaCopilot
                report={report}
                messages={currentMessages}
                onMessagesChange={handleMessagesChange}
                onAddInsightToReport={handleAddInsightToReport}
                aiConfigured={aiConfigured}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Company Switch Confirmation Dialog */}
      <Dialog open={pendingSwitch !== null} onOpenChange={(open) => !open && setPendingSwitch(null)}>
        <DialogContent className="border-4 border-ink bg-card shadow-impact">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Switch company context?</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              You have an active CINOVA Copilot conversation for <strong>{report?.companyName}</strong>. Switching to <strong>{pendingSwitch?.query}</strong> will start a fresh company-specific conversation without mixing contexts.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPendingSwitch(null)}>
              Stay on Current Company
            </Button>
            <Button
              variant="hero"
              onClick={() => {
                if (pendingSwitch) {
                  void executeResearch(pendingSwitch);
                  setPendingSwitch(null);
                }
              }}
            >
              Switch Company
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
