import { Separator } from '@devbrock/comic-ui';
import type { AppRoute } from '../types/cinova';
import { CinovaMark } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-16 border-t-4 border-ink bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <CinovaMark />
              <span className="comic-wordmark text-2xl text-hero-blue">CINOVA</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Decode. Discover. Understand.
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Built for Indian Chartered Accountants, lawyers, founders, and researchers to validate CINs and LLPINs cleanly.
            </p>
          </div>

          <div>
            <h3 className="text-lg text-foreground">Navigation</h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="font-semibold text-muted-foreground hover:text-hero-blue"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('decoder')}
                  className="font-semibold text-muted-foreground hover:text-hero-blue"
                >
                  CIN & LLPIN Decoder
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('intelligence')}
                  className="font-semibold text-muted-foreground hover:text-hero-blue"
                >
                  Company Intelligence & Copilot
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="font-semibold text-muted-foreground hover:text-hero-blue"
                >
                  Methodology & Reference Codes
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg text-foreground">Data & Design Notes</h3>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Structural validation checks format rules locally and never replaces official Ministry of Corporate Affairs (MCA) verification.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Interface powered by{' '}
              <a
                href="https://github.com/devbrock/comic-ui"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-foreground underline underline-offset-2 hover:text-hero-blue"
              >
                @devbrock/comic-ui
              </a>
              .
            </p>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="flex flex-col items-start justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} CINOVA. All rights reserved.</span>
          <span>Zero fabricated financial figures · Client-side PDF generation</span>
        </div>
      </div>
    </footer>
  );
}
