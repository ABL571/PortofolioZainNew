import { useEffect } from 'react';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { useTerminalStore } from '../store/useTerminalStore';
import { NanoEditor } from '../terminal/NanoEditor';
import { TerminalPane } from '../terminal/Terminal';
import { TERMINAL_THEMES } from '../themes/themes';
import { ScreenshotViewer } from '../viewer/ScreenshotViewer';
import { AccessiblePortfolioModal } from './AccessiblePortfolioModal';
import { CommandPalette } from './CommandPalette';
import { SettingsMenu } from './SettingsMenu';
import { StatusBar } from './StatusBar';
import { TabBar } from './TabBar';

export function App() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const themeId = useTerminalStore((s) => s.themeId);
  const crtEnabled = useTerminalStore((s) => s.crtEnabled);
  const theme = TERMINAL_THEMES[themeId];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--term-bg', theme.ui.background);
    root.style.setProperty('--term-surface', theme.ui.surface);
    root.style.setProperty('--term-surface-elevated', theme.ui.surfaceElevated);
    root.style.setProperty('--term-border', theme.ui.border);
    root.style.setProperty('--term-line', theme.ui.line);
    root.style.setProperty('--term-fg', theme.ui.foreground);
    root.style.setProperty('--term-bright', theme.ui.bright);
    root.style.setProperty('--term-muted', theme.ui.muted);
    root.style.setProperty('--term-dimmer', theme.ui.dimmer);
    root.style.setProperty('--term-accent', theme.ui.accent);
    root.style.setProperty('--term-green', theme.ui.green);
    root.style.setProperty('--term-yellow', theme.ui.yellow);
    root.style.setProperty('--term-red', theme.ui.red);
    root.style.setProperty('--term-purple', theme.ui.purple);
    root.style.setProperty('--term-selection', theme.ui.selection);
    root.style.setProperty('--term-glow', theme.ui.glow);
  }, [theme]);

  return (
    <div className="terminal-shell-root">
      <TabBar />
      <SettingsMenu />

      <main className="terminal-workspace" aria-label="Interactive portfolio terminal">
        {tabs.map((tab) => (
          <TerminalPane key={tab.id} tab={tab} isActive={tab.id === activeTabId} />
        ))}
      </main>

      <StatusBar />
      <CommandPalette />
      <ScreenshotViewer />
      <NanoEditor />
      <AccessiblePortfolioModal />

      {crtEnabled && !theme.isLight && (
        <>
          <div id="scan" aria-hidden="true" />
          <div id="vig" aria-hidden="true" />
        </>
      )}

      {/* Semantic screen-reader and crawler summary */}
      <section className="sr-only" aria-label="Portfolio summary">
        <h1>
          {OWNER_PROFILE.fullName} — {OWNER_PROFILE.positioning}
        </h1>
        <p>{OWNER_PROFILE.summary}</p>
        <ul>
          {PROJECTS.map((p) => (
            <li key={p.id}>
              {p.name}: {p.shortOverview}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
