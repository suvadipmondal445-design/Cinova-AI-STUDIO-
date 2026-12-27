import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ComicPanel,
  CopyButton,
  Input,
  SpeechBubble,
  Spinner,
  toast,
} from '@devbrock/comic-ui';
import {
  BookmarkPlus,
  Bot,
  Check,
  ExternalLink,
  FileText,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import type {
  CompanyReport,
  CopilotCitation,
  CopilotMessage,
  SavedCopilotInsight,
} from '../../types/cinova';
import { buildReportEvidenceChunks, retrieveRelevantChunks } from '../../lib/research/retrieval';
import { sanitizeExternalUrl } from '../../lib/security';
import { generateCopilotTranscriptPdf } from '../../lib/pdf/reportPdf';

const COPILOT_AVATAR = '/src/assets/images/cinova_copilot_avatar_1798348902481.jpg';

const SUGGESTED_QUESTIONS = [
  'What does this company do?',
  'Who are its current directors?',
  'How has revenue changed over recent years?',
  'What are the key risks identified?',
  'Summarise the latest filings and milestones.',
];

interface CinovaCopilotProps {
  report: CompanyReport;
  messages: CopilotMessage[];
  onMessagesChange: (next: CopilotMessage[]) => void;
  onAddInsightToReport: (insight: SavedCopilotInsight) => void;
  aiConfigured: boolean | null;
}

export function CinovaCopilot({
  report,
  messages,
  onMessagesChange,
  onAddInsightToReport,
  aiConfigured,
}: CinovaCopilotProps) {
  const [questionInput, setQuestionInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const allChunks = useMemo(() => buildReportEvidenceChunks(report), [report]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const askQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    const userMessage: CopilotMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMessage];
    onMessagesChange(nextHistory);
    setQuestionInput('');
    setIsLoading(true);

    try {
      const relevantChunks = retrieveRelevantChunks(allChunks, trimmed, 6);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: report.companyName,
          identifier: report.identifier,
          question: trimmed,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          evidenceChunks: relevantChunks,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'CINOVA Copilot could not answer this question.');
      }

      const assistantMessage: CopilotMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content:
          typeof data.answer === 'string' && data.answer.trim()
            ? data.answer
            : "I couldn't verify this information from the available company sources.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citations: Array.isArray(data.citations) ? (data.citations as CopilotCitation[]) : [],
        factVsInterpretationNote:
          typeof data.factVsInterpretationNote === 'string'
            ? data.factVsInterpretationNote
            : undefined,
        isUnverifiedFallback: Boolean(data.isUnverifiedFallback),
      };

      onMessagesChange([...nextHistory, assistantMessage]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach CINOVA Copilot. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToReport = (assistantMsg: CopilotMessage, index: number) => {
    const prevUser = [...messages]
      .slice(0, index)
      .reverse()
      .find((m) => m.role === 'user');

    onAddInsightToReport({
      id: `ins-${assistantMsg.id}`,
      question: prevUser?.content ?? `Question about ${report.companyName}`,
      answer: assistantMsg.content,
      citations: assistantMsg.citations ?? [],
      savedAt: new Date().toISOString().slice(0, 10),
    });

    onMessagesChange(
      messages.map((m) => (m.id === assistantMsg.id ? { ...m, addedToReport: true } : m))
    );

    toast({
      title: 'Added to company report',
      description: 'This Copilot answer will be included in the PDF report export.',
    });
  };

  const handleExportChatPdf = () => {
    try {
      const filename = generateCopilotTranscriptPdf(report.companyName, report.identifier, messages);
      toast({
        title: 'Conversation PDF exported',
        description: `Downloaded ${filename}.`,
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export transcript.',
        variant: 'destructive',
      });
    }
  };

  const handleClear = () => {
    onMessagesChange([]);
    setErrorMsg(null);
  };

  return (
    <ComicPanel variant="thick" className="flex h-full min-h-[540px] flex-col bg-card">
      {/* Copilot Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-ink bg-hero-yellow/35 p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-12 w-12 shrink-0 overflow-hidden border-3 border-ink bg-card shadow-panel">
            {!avatarFailed ? (
              <img
                src={COPILOT_AVATAR}
                alt="CINOVA Copilot emblem"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-hero-blue text-white">
                <Bot className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl leading-none text-foreground">CINOVA Copilot</h2>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              Your AI-powered corporate research assistant.
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-hero-blue">
              Context: {report.companyName}
              {report.identifier ? ` · ${report.identifier}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportChatPdf}
            disabled={messages.length === 0}
          >
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            Export PDF
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={messages.length === 0}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      {aiConfigured === false && (
        <div className="border-b-2 border-ink bg-hero-red/10 px-4 py-2.5 text-xs text-foreground">
          <strong>AI service unavailable:</strong> Configure <code className="font-mono">GEMINI_API_KEY</code> on the server (Settings &gt; Secrets or Vercel Environment Variables) to enable Copilot responses.
        </div>
      )}

      {/* Conversation Area */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 max-h-[520px]">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <SpeechBubble variant="narration" tailPosition="none" className="bg-background">
              <p className="text-sm font-semibold text-foreground">
                Ask anything about <strong>{report.companyName}</strong>. Answers are retrieved from {allChunks.length} indexed evidence section{allChunks.length === 1 ? '' : 's'} — never guessed or fabricated.
              </p>
            </SpeechBubble>

            <div>
              <p className="mb-2 text-xs font-bold text-muted-foreground">Suggested questions</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="border-2 border-ink bg-background px-3 py-1.5 text-left text-xs font-semibold text-foreground shadow-panel transition-colors hover:bg-hero-yellow hover:text-black"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-blue text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-[88%] sm:max-w-[82%] space-y-2 ${msg.role === 'user' ? 'items-end' : ''}`}>
                  <SpeechBubble
                    variant={msg.role === 'user' ? 'narration' : 'speech'}
                    tailPosition={msg.role === 'user' ? 'none' : 'top-left'}
                    className={
                      msg.role === 'user'
                        ? 'border-3 border-ink bg-hero-yellow/35 text-foreground'
                        : 'border-3 border-ink bg-background text-foreground'
                    }
                  >
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  </SpeechBubble>

                  {msg.role === 'assistant' && (
                    <div className="space-y-2 pl-1">
                      {msg.factVsInterpretationNote && (
                        <p className="text-[11px] font-medium text-muted-foreground">
                          <strong className="text-foreground">Fact vs. Interpretation:</strong>{' '}
                          {msg.factVsInterpretationNote}
                        </p>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="border-2 border-ink/25 bg-muted/50 p-2.5 text-xs">
                          <p className="font-bold text-foreground">Sources referenced</p>
                          <ul className="mt-1 space-y-1">
                            {msg.citations.map((cite, cIdx) => {
                              const safeUrl = sanitizeExternalUrl(cite.url);
                              return (
                                <li key={`${cite.documentName}-${cIdx}`} className="text-muted-foreground">
                                  <span className="font-semibold text-foreground">{cite.documentName}</span>
                                  {cite.periodOrDate && <span> · {cite.periodOrDate}</span>}
                                  {cite.pageNumber && <span> · {cite.pageNumber}</span>}
                                  {safeUrl && (
                                    <a
                                      href={safeUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="ml-1.5 inline-flex items-center gap-0.5 font-semibold text-hero-blue hover:underline"
                                    >
                                      Open
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">{msg.timestamp}</span>
                        <CopyButton
                          text={msg.content}
                          successMessage="Answer copied!"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                        >
                          Copy
                        </CopyButton>
                        <Button
                          variant={msg.addedToReport ? 'outline' : 'secondary'}
                          size="sm"
                          className="h-7 px-2.5 text-xs"
                          disabled={msg.addedToReport}
                          onClick={() => handleSaveToReport(msg, idx)}
                        >
                          {msg.addedToReport ? (
                            <>
                              <Check className="mr-1 h-3 w-3" />
                              Added to Report
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="mr-1 h-3 w-3" />
                              Add to Report
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {msg.role === 'user' && (
                    <p className="text-right text-[11px] text-muted-foreground">{msg.timestamp}</p>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-yellow text-black">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-blue text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2 border-3 border-ink bg-background px-4 py-2.5 text-sm font-semibold text-foreground shadow-panel">
                  <Spinner className="h-4 w-4" />
                  <span>Searching company evidence…</span>
                </div>
              </div>
            )}
          </>
        )}

        {errorMsg && (
          <Alert variant="destructive" className="border-3 border-ink">
            <AlertTitle className="font-display text-lg">Unable to answer right now</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed">{errorMsg}</AlertDescription>
          </Alert>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askQuestion(questionInput);
        }}
        className="border-t-4 border-ink bg-background p-3 sm:p-4"
      >
        <div className="flex items-center gap-2">
          <Input
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={`Ask about ${report.companyName}…`}
            aria-label="Ask CINOVA Copilot a question"
            disabled={isLoading}
            className="border-3 border-ink bg-card text-sm"
          />
          <Button
            type="submit"
            variant="hero"
            disabled={isLoading || !questionInput.trim()}
            aria-label="Send question"
            className="shrink-0 whitespace-nowrap"
          >
            <Send className="mr-1.5 h-4 w-4" />
            Send
          </Button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Retrieved evidence is treated as untrusted data. Always verify financial and statutory claims against official filings.
        </p>
      </form>
    </ComicPanel>
  );
}
