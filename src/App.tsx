import { useCallback, useState } from 'react';
import { Toaster } from '@devbrock/comic-ui';
import type { AppRoute } from './types/cinova';
import { useTheme } from './hooks/useTheme';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { DecoderPage } from './pages/DecoderPage';
import { IntelligencePage } from './pages/IntelligencePage';
import { AboutPage } from './pages/AboutPage';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [pendingDecodeInput, setPendingDecodeInput] = useState<string>('');
  const [pendingResearchQuery, setPendingResearchQuery] = useState<string>('');
  const [pendingResearchIdentifier, setPendingResearchIdentifier] = useState<string>('');

  const handleNavigate = useCallback((route: AppRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickDecode = useCallback((identifier: string) => {
    setPendingDecodeInput(identifier);
    setActiveRoute('decoder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickResearch = useCallback((companyName: string, cin?: string) => {
    setPendingResearchQuery(companyName);
    setPendingResearchIdentifier(cin ?? '');
    setActiveRoute('intelligence');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResearchFromDecoder = useCallback((identifier: string) => {
    setPendingResearchQuery('');
    setPendingResearchIdentifier(identifier);
    setActiveRoute('intelligence');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearPendingDecode = useCallback(() => setPendingDecodeInput(''), []);
  const clearPendingResearch = useCallback(() => {
    setPendingResearchQuery('');
    setPendingResearchIdentifier('');
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground cinova-halftone-subtle">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {activeRoute === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onQuickDecode={handleQuickDecode}
            onQuickResearch={handleQuickResearch}
          />
        )}
        {activeRoute === 'decoder' && (
          <DecoderPage
            initialInput={pendingDecodeInput}
            onConsumeInitialInput={clearPendingDecode}
            onResearchIdentifier={handleResearchFromDecoder}
          />
        )}
        {activeRoute === 'intelligence' && (
          <IntelligencePage
            initialQuery={pendingResearchQuery}
            initialIdentifier={pendingResearchIdentifier}
            onConsumeInitial={clearPendingResearch}
          />
        )}
        {activeRoute === 'about' && <AboutPage />}
      </main>

      <Footer onNavigate={handleNavigate} />
      <Toaster />
    </div>
  );
}
