import { useEffect, useRef, useState } from 'react';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { useTerminalStore } from '../store/useTerminalStore';
import { NanoEditor } from '../terminal/NanoEditor';
import { TerminalPane } from '../terminal/Terminal';
import { TERMINAL_THEMES } from '../themes/themes';
import { ScreenshotViewer } from '../viewer/ScreenshotViewer';
import { AccessiblePortfolioModal } from './AccessiblePortfolioModal';
import { CommandPalette } from './CommandPalette';
import { PrintableCvModal } from './PrintableCvModal';
import { SettingsMenu } from './SettingsMenu';
import { StatusBar } from './StatusBar';
import { TabBar } from './TabBar';

export function App() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const themeId = useTerminalStore((s) => s.themeId);
  const crtEnabled = useTerminalStore((s) => s.crtEnabled);
  const toast = useTerminalStore((s) => s.toast);
  const shakeTick = useTerminalStore((s) => s.shakeTick);
  const theme = TERMINAL_THEMES[themeId];

  const deepLinkRanRef = useRef(false);
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (shakeTick === 0) return;
    setIsShaking(true);
    const id = window.setTimeout(() => setIsShaking(false), 450);
    return () => window.clearTimeout(id);
  }, [shakeTick]);

  // URL Deep-Linking: ?cmd=projects+show+showroom-os
  useEffect(() => {
    if (deepLinkRanRef.current) return;
    deepLinkRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const cmd = params.get('cmd')?.trim();
    if (cmd && cmd.length <= 160) {
      setTimeout(() => {
        useTerminalStore.getState().dispatchCommand(cmd);
      }, 60);
    }
  }, []);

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
    <div className={`terminal-shell-root ${isShaking ? 'shake-once' : ''}`}>
      <div className="no-print terminal-chrome-wrap">
        <TabBar />
        <SettingsMenu />

        <main className="terminal-workspace" aria-label="Interactive portfolio terminal">
          {tabs.map((tab) => (
            <TerminalPane key={tab.id} tab={tab} isActive={tab.id === activeTabId} />
          ))}
        </main>

        <StatusBar />
      </div>

      <CommandPalette />
      <ScreenshotViewer />
      <NanoEditor />
      <AccessiblePortfolioModal />
      <PrintableCvModal />

      {toast && (
        <div className="toast-pill no-print" role="status" aria-live="polite" data-testid="toast">
          [ok] {toast}
        </div>
      )}

      {crtEnabled && !theme.isLight && (
        <>
          <div id="scan" className="no-print" aria-hidden="true" />
          <div id="vig" className="no-print" aria-hidden="true" />
        </>
      )}

      {/* Semantic screen-reader and crawler summary */}
      <section className="sr-only no-print" aria-label="Portfolio summary">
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
