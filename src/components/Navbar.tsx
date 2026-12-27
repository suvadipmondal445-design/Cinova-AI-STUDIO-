import { useState } from 'react';
import { Button } from '@devbrock/comic-ui';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { AppRoute } from '../types/cinova';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'decoder', label: 'CIN Decoder' },
  { route: 'intelligence', label: 'Company Intelligence' },
  { route: 'about', label: 'About' },
];

export function CinovaMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        fill="hsl(var(--hero-yellow))"
        stroke="hsl(var(--ink-black))"
        strokeWidth="2.5"
      />
      <circle
        cx="14.5"
        cy="14.5"
        r="6.5"
        fill="hsl(var(--card))"
        stroke="hsl(var(--ink-black))"
        strokeWidth="2.5"
      />
      <path
        d="M19.5 19.5L25.5 25.5"
        stroke="hsl(var(--hero-red))"
        strokeWidth="3.5"
        strokeLinecap="square"
      />
      <path
        d="M12.5 14.5H16.5"
        stroke="hsl(var(--hero-blue))"
        strokeWidth="2.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function Navbar({ activeRoute, onNavigate, theme, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b-4 border-ink bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-offset-4"
          aria-label="CINOVA Home"
        >
          <CinovaMark />
          <span className="comic-wordmark text-2xl sm:text-3xl leading-none text-hero-blue">
            CINOVA
          </span>
        </button>

        {/* Zone 2: Desktop Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-2 lg:gap-4">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelect(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 px-3 py-1.5 text-sm font-bold tracking-wide transition-colors ${
                  active
                    ? 'border-3 border-ink bg-hero-yellow text-black shadow-panel'
                    : 'text-foreground hover:text-hero-blue'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Mobile Menu Button */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-10 w-10"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            variant="default"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="h-10 w-10 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="border-t-3 border-ink bg-card px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleSelect(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full px-4 py-3 text-left text-sm font-bold tracking-wide transition-colors ${
                    active
                      ? 'border-3 border-ink bg-hero-yellow text-black shadow-panel'
                      : 'border-2 border-transparent text-foreground hover:border-ink hover:bg-muted'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
