import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ComicBadge,
  ComicPanel,
  Empty,
  Input,
  Spinner,
  Textarea,
  toast,
} from '@devbrock/comic-ui';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BatchDecodeOutput } from '../types/cinova';
import { buildCsvContent, decodeBatch } from '../lib/validation/cinParser';
import { formatIsoDate, triggerFileDownload } from '../lib/security';
import { generateBulkDecoderPdf } from '../lib/pdf/reportPdf';
import { EXAMPLE_BATCH_INPUT } from '../data/samples';
import { DecodedResultCard } from '../features/decoder/DecodedResultCard';

type FilterMode = 'all' | 'valid' | 'invalid' | 'cin' | 'llpin' | 'duplicates';

const PAGE_SIZE = 30;

interface DecoderPageProps {
  initialInput?: string;
  onConsumeInitialInput?: () => void;
  onResearchIdentifier: (identifier: string) => void;
}

export function DecoderPage({
  initialInput,
  onConsumeInitialInput,
  onResearchIdentifier,
}: DecoderPageProps) {
  const [rawInput, setRawInput] = useState<string>('');
  const [batch, setBatch] = useState<BatchDecodeOutput | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (initialInput && initialInput.trim()) {
      setRawInput(initialInput);
      const output = decodeBatch(initialInput);
      setBatch(output);
      setFilterMode('all');
      setSearchQuery('');
      setVisibleCount(PAGE_SIZE);
      onConsumeInitialInput?.();
    }
  }, [initialInput, onConsumeInitialInput]);

  const enteredCount = useMemo(() => {
    if (!rawInput.trim()) return 0;
    return rawInput
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0).length;
  }, [rawInput]);

  const handleDecode = () => {
    if (!rawInput.trim()) {
      setBatch(null);
      toast({
        title: 'Input is empty',
        description: 'Paste at least one CIN or LLPIN (one per line) or click Load Examples.',
      });
      return;
    }

    setIsDecoding(true);
    setVisibleCount(PAGE_SIZE);
    // Yield to browser paint before processing large inputs (hundreds/thousands of lines)
    window.setTimeout(() => {
      try {
        const output = decodeBatch(rawInput);
        setBatch(output);
        setFilterMode('all');
        setSearchQuery('');
        toast({
          title: `Decoded ${output.summary.nonEmptyCount} identifier${output.summary.nonEmptyCount === 1 ? '' : 's'}`,
          description: `${output.summary.validCount} valid format, ${output.summary.invalidCount} invalid format (${output.summary.processingTimeMs} ms).`,
        });
      } finally {
        setIsDecoding(false);
      }
    }, 16);
  };

  const handleLoadExamples = () => {
    setRawInput(EXAMPLE_BATCH_INPUT);
    setBatch(null);
    toast({
      title: 'Example batch loaded',
      description: 'Includes documented CINs, lowercase/whitespace cases, an LLPIN, a duplicate, and invalid formats.',
    });
  };

  const handleClearAll = () => {
    setRawInput('');
    setBatch(null);
    setSearchQuery('');
    setFilterMode('all');
    setVisibleCount(PAGE_SIZE);
  };

  const filteredResults = useMemo(() => {
    if (!batch) return [];
    const q = searchQuery.trim().toLowerCase();

    return batch.results.filter((item) => {
      if (filterMode === 'valid' && !item.isValidFormat) return false;
      if (filterMode === 'invalid' && item.isValidFormat) return false;
      if (filterMode === 'cin' && item.type !== 'CIN') return false;
      if (filterMode === 'llpin' && item.type !== 'LLPIN') return false;
      if (filterMode === 'duplicates' && !item.isDuplicate) return false;

      if (!q) return true;
      return (
        item.normalized.toLowerCase().includes(q) ||
        (item.summary.stateName?.toLowerCase().includes(q) ?? false) ||
        (item.summary.companyCategoryName?.toLowerCase().includes(q) ?? false) ||
        (item.summary.industryDescription?.toLowerCase().includes(q) ?? false) ||
        item.issues.some((iss) => iss.message.toLowerCase().includes(q))
      );
    });
  }, [batch, filterMode, searchQuery]);

  const visibleResults = useMemo(
    () => filteredResults.slice(0, visibleCount),
    [filteredResults, visibleCount]
  );

  const handleExportCsv = () => {
    if (!batch || batch.results.length === 0) return;
    const csv = buildCsvContent(batch.results);
    const filename = `CINOVA_Bulk_Decoder_${formatIsoDate()}.csv`;
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8;');
    toast({
      title: 'CSV exported',
      description: `Downloaded ${filename} with ${batch.results.length} rows.`,
    });
  };

  const handleExportPdf = () => {
    if (!batch || batch.results.length === 0) return;
    setIsExportingPdf(true);
    window.setTimeout(() => {
      try {
        const filename = generateBulkDecoderPdf(batch);
        toast({
          title: 'PDF report ready',
          description: `Downloaded ${filename}.`,
        });
      } catch (err) {
        toast({
          title: 'PDF generation failed',
          description: err instanceof Error ? err.message : 'Unable to generate PDF report.',
          variant: 'destructive',
        });
      } finally {
        setIsExportingPdf(false);
      }
    }, 24);
  };

  const filterButtons: Array<{ id: FilterMode; label: string; count: number }> = batch
    ? [
        { id: 'all', label: 'All', count: batch.summary.nonEmptyCount },
        { id: 'valid', label: 'Valid', count: batch.summary.validCount },
        { id: 'invalid', label: 'Invalid', count: batch.summary.invalidCount },
        { id: 'cin', label: 'CIN', count: batch.summary.cinCount },
        { id: 'llpin', label: 'LLPIN', count: batch.summary.llpinCount },
        { id: 'duplicates', label: 'Duplicates', count: batch.summary.duplicateCount },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <ComicBadge variant="caption" color="accent" className="mb-2 text-black">
            Offline Structural Validation
          </ComicBadge>
          <h1 className="text-4xl text-foreground sm:text-5xl">CIN & LLPIN Decoder</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Paste one or hundreds of Indian CINs or LLPINs (one per line). Works 100% locally in your browser without AI or external APIs.
          </p>
        </div>
      </div>

      {/* Input Workspace */}
      <ComicPanel variant="thick" headerLabel="Input Workspace" className="bg-card overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="identifier-batch-input" className="text-sm font-bold text-foreground">
              Corporate Identifiers (one CIN or LLPIN per line)
            </label>
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {enteredCount} {enteredCount === 1 ? 'identifier' : 'identifiers'} entered
            </span>
          </div>

          <Textarea
            id="identifier-batch-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={'L22210MH1995PLC084781\nL17110MH1973PLC019786\nAAB-1234'}
            rows={6}
            className="font-mono text-sm leading-relaxed border-3 border-ink bg-background text-foreground"
            aria-describedby="decoder-input-help"
          />

          <p id="decoder-input-help" className="mt-2 text-xs text-muted-foreground">
            Handles lowercase input, leading/trailing spaces, blank lines, duplicates, mixed CIN & LLPIN batches, and malformed entries.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Button
              variant="hero"
              onClick={handleDecode}
              disabled={isDecoding}
              className="whitespace-nowrap shrink-0"
            >
              {isDecoding ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Decoding…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Decode Identifiers
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleLoadExamples}
              className="whitespace-nowrap shrink-0"
            >
              Load Examples
            </Button>
            <Button
              variant="ghost"
              onClick={handleClearAll}
              disabled={!rawInput && !batch}
              className="whitespace-nowrap shrink-0"
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Clear All
            </Button>
          </div>
        </div>
      </ComicPanel>

      {/* Honest Verification Disclaimer */}
      <Alert className="mt-6 border-3 border-ink bg-card shadow-panel">
        <Info className="h-4 w-4 text-hero-blue" />
        <AlertTitle className="font-display text-lg tracking-wide text-foreground">
          Format Validation vs. Official MCA Verification
        </AlertTitle>
        <AlertDescription className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Passing format validation confirms the structure, state code, year range, and ownership code follow documented rules. It does <strong>not</strong> confirm the entity is active or officially registered on the Ministry of Corporate Affairs (MCA) portal.
        </AlertDescription>
      </Alert>

      {/* Results Section */}
      {!batch ? (
        <div className="mt-8">
          <Empty
            icon={<Search className="h-10 w-10 text-hero-blue" />}
            title="Ready to decode"
            description="Enter one or more CINs (21 characters) or LLPINs (AAA-1234) above, or load our example batch to see segment-by-segment breakdowns immediately."
            action={
              <Button variant="heroBlue" onClick={handleLoadExamples}>
                Try Example Batch
              </Button>
            }
          />
        </div>
      ) : (
        <section aria-label="Decoded results" className="mt-8 space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Checked', value: batch.summary.nonEmptyCount, tone: 'bg-card' },
              { label: 'Valid Format', value: batch.summary.validCount, tone: 'bg-gamma-green/15' },
              { label: 'Invalid Format', value: batch.summary.invalidCount, tone: 'bg-hero-red/15' },
              { label: 'CIN Count', value: batch.summary.cinCount, tone: 'bg-hero-blue/15' },
              { label: 'LLPIN Count', value: batch.summary.llpinCount, tone: 'bg-mutant-purple/15' },
              { label: 'Duplicates', value: batch.summary.duplicateCount, tone: 'bg-hero-yellow/25' },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`border-3 border-ink ${stat.tone} p-3.5 shadow-panel`}
              >
                <p className="text-xs font-bold text-muted-foreground">{stat.label}</p>
                <p className="mt-1 font-display text-3xl leading-none tabular-nums text-foreground">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {batch.summary.nonEmptyCount >= 100 && (
            <p className="text-xs font-semibold text-muted-foreground">
              Processed {batch.summary.nonEmptyCount} entries in {batch.summary.processingTimeMs} ms ({batch.summary.blankLinesSkipped} blank lines skipped). Showing paginated cards for smooth scrolling.
            </p>
          )}

          {/* Toolbar: Search, Filters, Exports */}
          <div className="flex flex-col gap-4 border-3 border-ink bg-card p-4 shadow-panel">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Filter by ID, state, category, or error…"
                  aria-label="Search decoded results"
                  className="pl-9 border-2 border-ink bg-background"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  className="whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                  Export CSV
                </Button>
                <Button
                  variant="heroBlue"
                  size="sm"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="whitespace-nowrap shrink-0"
                >
                  {isExportingPdf ? (
                    <>
                      <Spinner className="mr-1.5 h-4 w-4" />
                      Generating PDF…
                    </>
                  ) : (
                    <>
                      <FileText className="mr-1.5 h-4 w-4" />
                      Download All Results as PDF
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Result filters">
              {filterButtons.map((btn) => {
                const active = filterMode === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => {
                      setFilterMode(btn.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    aria-pressed={active}
                    className={`whitespace-nowrap shrink-0 border-2 border-ink px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                      active
                        ? 'bg-hero-yellow text-black shadow-panel'
                        : 'bg-background text-foreground hover:bg-muted'
                    }`}
                  >
                    {btn.label} ({btn.count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Result Cards */}
          {filteredResults.length === 0 ? (
            <Empty
              icon={<RotateCcw className="h-8 w-8 text-muted-foreground" />}
              title="No matching results"
              description="Try clearing your search term or switching back to the All filter."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilterMode('all');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {visibleResults.map((result) => (
                <DecodedResultCard
                  key={result.id}
                  result={result}
                  onResearch={onResearchIdentifier}
                />
              ))}

              {filteredResults.length > visibleCount && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    <Download className="mr-1.5 h-4 w-4" />
                    Show next {Math.min(PAGE_SIZE, filteredResults.length - visibleCount)} of{' '}
                    {filteredResults.length - visibleCount} remaining
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
