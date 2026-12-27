import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ComicBadge,
  ComicPanel,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@devbrock/comic-ui';
import { Search } from 'lucide-react';
import { STATE_CODES_LIST } from '../data/state-codes/index';
import { COMPANY_CATEGORY_LIST } from '../data/company-codes/index';
import { NIC_DIVISIONS } from '../data/industry-codes/index';

export function AboutPage() {
  const [stateFilter, setStateFilter] = useState('');

  const filteredStates = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    if (!q) return STATE_CODES_LIST;
    return STATE_CODES_LIST.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.rocHint.toLowerCase().includes(q)
    );
  }, [stateFilter]);

  const nicSample = useMemo(
    () =>
      Object.values(NIC_DIVISIONS)
        .filter((d) => ['17', '22', '32', '62', '64', '70', '72', '85'].includes(d.division))
        .sort((a, b) => a.division.localeCompare(b.division)),
    []
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <ComicBadge variant="caption" color="secondary" className="mb-2 text-black">
          Reference & Methodology
        </ComicBadge>
        <h1 className="text-4xl text-foreground sm:text-5xl">About CINOVA</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          CINOVA helps Indian Chartered Accountants, lawyers, founders, and corporate researchers decode Corporate Identification Numbers (CIN) and LLP Identification Numbers (LLPIN), understand structural nuances, and optionally investigate companies using source-grounded AI research.
        </p>
      </div>

      {/* Methodology Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="border-4 border-ink bg-card shadow-panel">
          <CardHeader>
            <CardTitle className="text-2xl">How the CIN Format Works</CardTitle>
            <CardDescription>
              21 alphanumeric characters split into six independently validated segments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-foreground">
            <p><strong>1. Listing Status (Pos 1):</strong> <code className="font-mono">L</code> (Listed) or <code className="font-mono">U</code> (Unlisted).</p>
            <p><strong>2. Industry Code (Pos 2–6):</strong> 5-digit NIC code assigned at incorporation.</p>
            <p><strong>3. State / UT Code (Pos 7–8):</strong> 2-letter jurisdiction code (current & historical aliases supported).</p>
            <p><strong>4. Incorporation Year (Pos 9–12):</strong> 4-digit year between 1850 and the current year.</p>
            <p><strong>5. Ownership / Category (Pos 13–15):</strong> Legal type such as <code className="font-mono">PTC</code>, <code className="font-mono">PLC</code>, <code className="font-mono">OPC</code>, <code className="font-mono">NPL</code>, <code className="font-mono">GOI</code>, <code className="font-mono">FTC</code>.</p>
            <p><strong>6. ROC Registration No. (Pos 16–21):</strong> 6-digit sequential registration number.</p>
          </CardContent>
        </Card>

        <Card className="border-4 border-ink bg-card shadow-panel">
          <CardHeader>
            <CardTitle className="text-2xl">How LLPIN Validation Differs</CardTitle>
            <CardDescription>
              Sequential Limited Liability Partnership identifier (<code className="font-mono">AAA-1234</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground">
            <p>
              An Indian LLPIN contains three uppercase letters, a hyphen, and four digits.
            </p>
            <p>
              Unlike a CIN, an LLPIN does <strong>not</strong> encode state, incorporation year, listing status, industry, or ownership. CINOVA intentionally refuses to guess those details from an LLPIN and explains when official MCA Master Data lookup is required.
            </p>
            <p className="text-xs text-muted-foreground">
              <strong>Important Limitation:</strong> Structural format checks never confirm whether an entity is currently active or officially registered on the Ministry of Corporate Affairs (MCA) portal.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Reference Tables */}
      <ComicPanel variant="default" headerLabel="Bundled MCA Reference Tables" className="bg-card overflow-hidden">
        <div className="p-5 sm:p-6">
        <Tabs defaultValue="states">
          <TabsList className="flex flex-wrap border-3 border-ink bg-muted">
            <TabsTrigger value="states" className="font-bold">State & UT Codes ({STATE_CODES_LIST.length})</TabsTrigger>
            <TabsTrigger value="categories" className="font-bold">Company Categories ({COMPANY_CATEGORY_LIST.length})</TabsTrigger>
            <TabsTrigger value="nic" className="font-bold">NIC 2004 vs 2008 Shifts</TabsTrigger>
          </TabsList>

          <TabsContent value="states" className="mt-4 space-y-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                placeholder="Search state code, name, or ROC…"
                aria-label="Filter state codes"
                className="pl-9 border-2 border-ink bg-background"
              />
            </div>

            <div className="overflow-x-auto border-3 border-ink">
              <table className="w-full text-left text-sm">
                <thead className="border-b-3 border-ink bg-hero-yellow text-xs font-bold text-black">
                  <tr>
                    <th className="px-3 py-2.5">Code</th>
                    <th className="px-3 py-2.5">State / Union Territory</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">ROC Jurisdiction Hint</th>
                    <th className="px-3 py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20 bg-background">
                  {filteredStates.map((s) => (
                    <tr key={s.code}>
                      <td className="px-3 py-2 font-mono font-bold text-hero-blue">{s.code}</td>
                      <td className="px-3 py-2 font-semibold text-foreground">{s.name}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{s.type}</td>
                      <td className="px-3 py-2 text-xs text-foreground">{s.rocHint}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">
                        {s.historical ? s.note ?? 'Historical / alternate code' : 'Current standard'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="categories" className="mt-4">
            <div className="overflow-x-auto border-3 border-ink">
              <table className="w-full text-left text-sm">
                <thead className="border-b-3 border-ink bg-hero-blue text-xs font-bold text-white">
                  <tr>
                    <th className="px-3 py-2.5">Code</th>
                    <th className="px-3 py-2.5">Company Category</th>
                    <th className="px-3 py-2.5">Class</th>
                    <th className="px-3 py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20 bg-background">
                  {COMPANY_CATEGORY_LIST.map((c) => (
                    <tr key={c.code}>
                      <td className="px-3 py-2 font-mono font-bold text-hero-red">{c.code}</td>
                      <td className="px-3 py-2 font-semibold text-foreground">{c.name}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{c.ownershipClass}</td>
                      <td className="px-3 py-2 text-xs text-foreground">
                        {c.description}
                        {c.modernNote ? ` ${c.modernNote}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="nic" className="mt-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              MCA stores the NIC code assigned at incorporation and does not always update it when newer NIC revisions arrive. Notable divisions where meanings shifted between NIC 2004 and NIC 2008:
            </p>
            <div className="overflow-x-auto border-3 border-ink">
              <table className="w-full text-left text-sm">
                <thead className="border-b-3 border-ink bg-hero-yellow text-xs font-bold text-black">
                  <tr>
                    <th className="px-3 py-2.5">Division</th>
                    <th className="px-3 py-2.5">NIC 2004</th>
                    <th className="px-3 py-2.5">NIC 2008</th>
                    <th className="px-3 py-2.5">Why It Matters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20 bg-background">
                  {nicSample.map((d) => (
                    <tr key={d.division}>
                      <td className="px-3 py-2 font-mono font-bold text-foreground">{d.division}xxx</td>
                      <td className="px-3 py-2 text-xs text-foreground">{d.nic2004 ?? '—'}</td>
                      <td className="px-3 py-2 text-xs text-foreground">{d.nic2008 ?? '—'}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{d.note ?? 'Shifted classification between revisions.'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
        </div>
      </ComicPanel>

      {/* Privacy & Attribution */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="border-3 border-ink bg-card shadow-panel">
          <CardHeader>
            <CardTitle className="text-2xl">Privacy & Security Safeguards</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• Decoder processing, CSV exports, and all PDF report generations run locally in your browser.</p>
            <p>• Gemini API keys stay strictly on the server inside environment variables and never reach browser code.</p>
            <p>• User-supplied company evidence requires explicit consent before being sent for AI analysis.</p>
            <p>• External source links are sanitized to <code className="font-mono">http/https</code> only, and CSV cells neutralize formula injection.</p>
          </CardContent>
        </Card>

        <Card className="border-3 border-ink bg-card shadow-panel">
          <CardHeader>
            <CardTitle className="text-2xl">Design System Attribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              CINOVA is built using the official{' '}
              <a
                href="https://github.com/devbrock/comic-ui"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-hero-blue underline underline-offset-2"
              >
                @devbrock/comic-ui
              </a>{' '}
              React component library, importing its stylesheet and design tokens directly.
            </p>
            <p>
              Typography uses <strong>Bangers</strong> for display headings, <strong>Outfit</strong> for readable corporate copy, and <strong>JetBrains Mono</strong> for CIN/LLPIN codes and tabular numbers.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
