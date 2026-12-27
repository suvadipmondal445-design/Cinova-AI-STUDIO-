import { useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ComicBadge,
  ComicPanel,
  HalftoneBackground,
} from '@devbrock/comic-ui';
import { ArrowRight, FileSearch, FileText, Landmark, SearchCheck, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppRoute } from '../types/cinova';
import { DOCUMENTED_COMPANIES } from '../data/samples';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onQuickDecode: (identifier: string) => void;
  onQuickResearch: (companyName: string, cin?: string) => void;
}

const ANATOMY_SEGMENTS = [
  { pos: 'Pos 1', code: 'L', label: 'Listing', desc: 'L (Listed) or U (Unlisted)', tone: 'bg-hero-red text-white' },
  { pos: 'Pos 2–6', code: '22210', label: 'Industry', desc: '5-digit NIC code (at inc.)', tone: 'bg-hero-blue text-white' },
  { pos: 'Pos 7–8', code: 'MH', label: 'State / UT', desc: '2-letter ROC jurisdiction', tone: 'bg-hero-yellow text-black' },
  { pos: 'Pos 9–12', code: '1995', label: 'Year', desc: '4-digit inc. year', tone: 'bg-gamma-green text-white' },
  { pos: 'Pos 13–15', code: 'PLC', label: 'Category', desc: 'PTC, PLC, OPC, GOI, NPL…', tone: 'bg-mutant-purple text-white' },
  { pos: 'Pos 16–21', code: '084781', label: 'ROC No.', desc: '6-digit sequential ID', tone: 'bg-cosmic-orange text-black' },
];

const HERO_IMG = '/src/assets/images/cinova_hero_illustration_1798348903242.jpg';

export function HomePage({ onNavigate, onQuickDecode, onQuickResearch }: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* HERO */}
      <ComicPanel variant="thick" className="relative overflow-hidden bg-card p-6 sm:p-10 lg:p-12">
        <HalftoneBackground variant="dots" color="ink" opacity={0.07} />
        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <ComicBadge variant="caption" color="accent" className="text-black">
                Decode. Discover. Understand.
              </ComicBadge>
            </div>

            <h1
              className="text-4xl leading-[1.03] tracking-wide text-foreground sm:text-5xl lg:text-6xl"
              style={{ textWrap: 'balance' }}
            >
              Every company has a story.{' '}
              <span className="text-hero-red">Decode yours!</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Decode Indian corporate identities, validate CINs and LLPINs, and discover the companies behind the numbers.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button
                variant="hero"
                size="lg"
                onClick={() => onNavigate('decoder')}
                className="whitespace-nowrap shrink-0"
              >
                Start decoding
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="heroBlue"
                size="lg"
                onClick={() => onNavigate('intelligence')}
                className="whitespace-nowrap shrink-0"
              >
                Explore company intelligence
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gamma-green" />
                Works offline without AI
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-hero-blue" />
                One-click CSV & PDF dossiers
              </span>
              <span aria-hidden="true">·</span>
              <span>Built for Indian CAs, lawyers & researchers</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden border-4 border-ink bg-muted shadow-impact">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMG}
                  alt="Comic-book editorial illustration of Indian corporate skyscrapers, magnifying glass inspecting structured identifier blocks, and ledger sheets"
                  className="aspect-[4/3] w-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-hero-yellow/25 p-8 text-center">
                  <Landmark className="h-14 w-14 text-hero-blue" />
                  <p className="mt-3 font-display text-2xl text-foreground">
                    Indian Corporate Identity
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    L22210MH1995PLC084781
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </ComicPanel>

      {/* TWO PRIMARY FEATURE CARDS */}
      <section aria-labelledby="core-features-heading" className="mt-12">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="core-features-heading" className="text-3xl text-foreground sm:text-4xl">
              Two Powerful Workspaces
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Run deterministic structural checks in bulk, then research companies with grounded sources.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="flex flex-col border-4 border-ink bg-card shadow-impact">
            <CardHeader>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex h-11 w-11 items-center justify-center border-3 border-ink bg-hero-yellow text-black">
                  <SearchCheck className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-muted-foreground">01 · Core Engine</span>
              </div>
              <CardTitle className="text-3xl text-foreground">CIN & LLPIN Decoder</CardTitle>
              <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                Paste a single identifier or hundreds of lines at once. CINOVA normalizes casing, flags duplicates, separates all six CIN segments, validates LLPIN structure, pinpoints exact errors, and exports CSV or multi-page PDF reports.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2 text-sm text-foreground">
                <li>• Segment-by-segment error diagnosis (never just a regex fail)</li>
                <li>• Current & legacy MCA state codes plus NIC 2004/2008 notes</li>
                <li>• Strict LLPIN separation without guessing missing metadata</li>
              </ul>
            </CardContent>
            <CardFooter className="pt-2">
              <Button variant="hero" onClick={() => onNavigate('decoder')} className="w-full sm:w-auto">
                Open Decoder Workspace
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>

          <Card className="flex flex-col border-4 border-ink bg-card shadow-impact">
            <CardHeader>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex h-11 w-11 items-center justify-center border-3 border-ink bg-hero-blue text-white">
                  <Sparkles className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-muted-foreground">02 · Grounded AI</span>
              </div>
              <CardTitle className="text-3xl text-foreground">Company Intelligence</CardTitle>
              <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                Research Indian companies with source-grounded web lookups or your own pasted filings. Explore timelines, reported financials, directors, risks, download complete PDF dossiers, and ask follow-up questions in CINOVA Copilot.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2 text-sm text-foreground">
                <li>• Every key claim tied to a retrieved source URL or user document</li>
                <li>• Zero fabricated revenue, profit, or director names</li>
                <li>• Built-in CINOVA Copilot chat with PDF transcript export</li>
              </ul>
            </CardContent>
            <CardFooter className="pt-2">
              <Button variant="heroBlue" onClick={() => onNavigate('intelligence')} className="w-full sm:w-auto">
                Explore Intelligence
                <FileSearch className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </section>

      {/* INTERACTIVE 6-SEGMENT ANATOMY STRIP */}
      <section aria-labelledby="anatomy-heading" className="mt-14">
        <ComicPanel variant="default" headerLabel="Anatomy of a 21-Character Indian CIN" className="bg-card overflow-hidden">
          <div className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 id="anatomy-heading" className="text-2xl text-foreground sm:text-3xl">
                Example: Tata Consultancy Services Limited
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Click below to decode or inspect this documented MCA Corporate Identification Number.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onQuickDecode('L22210MH1995PLC084781')}
              >
                Decode TCS CIN
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onQuickResearch('Tata Consultancy Services Limited', 'L22210MH1995PLC084781')}
              >
                Research TCS
              </Button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ANATOMY_SEGMENTS.map((seg) => (
              <div key={seg.pos} className="flex flex-col border-3 border-ink bg-background p-3 shadow-panel">
                <span className="text-[11px] font-bold text-muted-foreground">{seg.pos}</span>
                <div className={`mt-1.5 px-2 py-1 text-center font-mono text-base font-bold ${seg.tone}`}>
                  {seg.code}
                </div>
                <span className="mt-2 text-sm font-bold text-foreground">{seg.label}</span>
                <span className="mt-0.5 text-xs text-muted-foreground">{seg.desc}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-ink/20 pt-4 text-xs">
            <span className="font-bold text-foreground">Try documented CINs:</span>
            {DOCUMENTED_COMPANIES.map((co) => (
              <button
                key={co.cin}
                type="button"
                onClick={() => onQuickDecode(co.cin)}
                className="font-mono font-semibold text-hero-blue underline-offset-2 hover:underline"
              >
                {co.name.split(' ')[0]} ({co.cin.slice(0, 8)}…)
              </button>
            ))}
          </div>
          </div>
        </ComicPanel>
      </section>
    </div>
  );
}
