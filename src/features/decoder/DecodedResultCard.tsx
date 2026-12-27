import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CopyButton,
} from '@devbrock/comic-ui';
import { AlertTriangle, CheckCircle2, Copy, FileSearch, XCircle } from 'lucide-react';
import type { DecodedIdentifierResult } from '../../types/cinova';
import { formatResultText } from '../../lib/validation/cinParser';

interface DecodedResultCardProps {
  result: DecodedIdentifierResult;
  onResearch: (identifier: string) => void;
}

const SEGMENT_TONES = [
  'bg-hero-red/10 border-hero-red/60',
  'bg-hero-blue/10 border-hero-blue/60',
  'bg-hero-yellow/25 border-ink/70',
  'bg-gamma-green/10 border-gamma-green/60',
  'bg-mutant-purple/10 border-mutant-purple/60',
  'bg-cosmic-orange/15 border-cosmic-orange/70',
];

export function DecodedResultCard({ result, onResearch }: DecodedResultCardProps) {
  const isValid = result.isValidFormat;

  return (
    <Card
      className={`border-3 border-ink bg-card shadow-panel transition-transform ${
        isValid ? '' : 'ring-2 ring-hero-red/40'
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
              <span className="tabular-nums">Line {result.lineNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{result.type}</span>
              {result.isDuplicate && result.duplicateOfLine && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-cosmic-orange">
                    <Copy className="h-3 w-3" />
                    Duplicate of Line {result.duplicateOfLine}
                  </span>
                </>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <code className="break-all font-mono text-lg font-bold tracking-wide text-foreground sm:text-xl">
                {result.normalized}
              </code>
              <Badge
                variant={isValid ? 'default' : 'destructive'}
                className={`border-2 border-ink font-bold ${
                  isValid
                    ? 'bg-gamma-green text-white hover:bg-gamma-green'
                    : 'bg-hero-red text-white hover:bg-hero-red'
                }`}
              >
                {isValid ? (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Valid Format
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <XCircle className="h-3.5 w-3.5" />
                    Invalid Format
                  </span>
                )}
              </Badge>
            </div>

            {result.originalInput.trim() !== result.normalized && (
              <p className="mt-1 text-xs text-muted-foreground">
                Normalized from <span className="font-mono">{result.originalInput.trim()}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CopyButton
              text={result.normalized}
              successMessage="Identifier copied!"
              variant="outline"
              size="sm"
              aria-label={`Copy identifier ${result.normalized}`}
            >
              Copy ID
            </CopyButton>
            <CopyButton
              text={formatResultText(result)}
              successMessage="Decoded breakdown copied!"
              variant="outline"
              size="sm"
              aria-label={`Copy full breakdown for ${result.normalized}`}
            >
              Copy Result
            </CopyButton>
            {(result.type === 'CIN' || result.type === 'LLPIN') && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onResearch(result.normalized)}
                aria-label={`Research ${result.normalized} in Company Intelligence`}
              >
                <FileSearch className="mr-1.5 h-3.5 w-3.5" />
                Research
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Segment Grid */}
        {result.segments.length > 0 && (
          <div className="comic-segment-grid">
            {result.segments.map((seg, idx) => (
              <div
                key={`${result.id}-${seg.key}`}
                className={`border-2 p-2.5 ${
                  seg.valid
                    ? SEGMENT_TONES[idx % SEGMENT_TONES.length]
                    : 'border-hero-red bg-hero-red/15'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-muted-foreground">
                  <span>{seg.label}</span>
                  <span className="tabular-nums">#{seg.position}</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-foreground">
                  {seg.rawValue}
                </div>
                {seg.valid ? (
                  <p className="mt-1 text-xs leading-snug text-foreground/90">
                    {seg.decoded ?? 'Valid'}
                  </p>
                ) : (
                  <p className="mt-1 flex items-start gap-1 text-xs font-bold text-hero-red">
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{seg.error ?? 'Invalid segment'}</span>
                  </p>
                )}
                {seg.historical && (
                  <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                    Historical/alternate code
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Exact Validation Errors */}
        {result.issues.length > 0 && (
          <div className="border-2 border-hero-red bg-hero-red/10 p-3">
            <p className="text-xs font-bold text-hero-red">Validation Errors</p>
            <ul className="mt-1.5 space-y-1 text-xs text-foreground">
              {result.issues.map((issue, idx) => (
                <li key={`${issue.segment}-${idx}`} className="flex items-start gap-1.5">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-hero-red" />
                  <span>
                    <strong>{issue.label}:</strong> {issue.message}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Warnings / NIC & MCA Notes */}
        {result.warnings.length > 0 && (
          <div className="border-2 border-ink/30 bg-hero-yellow/15 p-3">
            <ul className="space-y-1 text-xs text-foreground">
              {result.warnings.map((w, idx) => (
                <li key={`${w.segment}-${idx}`} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cosmic-orange" />
                  <span>
                    <strong>{w.label}:</strong> {w.message}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Key Metadata Row for Valid CIN */}
        {result.type === 'CIN' && result.summary.industryBasisNote && (
          <div className="flex flex-col gap-1 border-t border-ink/15 pt-2.5 text-xs text-muted-foreground">
            {result.summary.rocHint && (
              <span>
                <strong className="text-foreground">ROC Jurisdiction Hint:</strong> {result.summary.rocHint}
              </span>
            )}
            <span>
              <strong className="text-foreground">NIC Basis Note:</strong> {result.summary.industryBasisNote}
            </span>
          </div>
        )}

        {/* LLPIN Scope Note */}
        {result.type === 'LLPIN' && result.summary.llpinNote && (
          <div className="border-t border-ink/15 pt-2.5 text-xs text-muted-foreground">
            <strong className="text-foreground">LLPIN Scope:</strong> {result.summary.llpinNote}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">{result.verificationDisclaimer}</p>
      </CardContent>
    </Card>
  );
}
