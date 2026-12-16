import { useTerminalStore } from '../store/useTerminalStore';
import { TERMINAL_THEMES } from '../themes/themes';

export function TabBar() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const settingsOpen = useTerminalStore((s) => s.settingsOpen);
  const accessibleViewOpen = useTerminalStore((s) => s.accessibleViewOpen);
  const themeId = useTerminalStore((s) => s.themeId);
  const soundEnabled = useTerminalStore((s) => s.soundEnabled);
  const crtEnabled = useTerminalStore((s) => s.crtEnabled);
  const terminalSize = useTerminalStore((s) => s.terminalSize);

  const createTab = useTerminalStore((s) => s.createTab);
  const closeTab = useTerminalStore((s) => s.closeTab);
  const setActiveTab = useTerminalStore((s) => s.setActiveTab);
  const setTabShell = useTerminalStore((s) => s.setTabShell);
  const setSettingsOpen = useTerminalStore((s) => s.setSettingsOpen);
  const setAccessibleViewOpen = useTerminalStore((s) => s.setAccessibleViewOpen);
  const setPaletteOpen = useTerminalStore((s) => s.setPaletteOpen);
  const cycleTheme = useTerminalStore((s) => s.cycleTheme);
  const setSoundEnabled = useTerminalStore((s) => s.setSoundEnabled);
  const setCrtEnabled = useTerminalStore((s) => s.setCrtEnabled);
  const dispatchKeyAction = useTerminalStore((s) => s.dispatchKeyAction);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const activeShell = activeTab?.shell ?? 'bash';

  return (
    <header className="tab-bar" role="banner">
      <div className="tab-left-group">
        <span className="window-title" aria-hidden="true">
          zain@portfolio — /dev/pts/{tabs.findIndex((t) => t.id === activeTab?.id)}
        </span>
        <div className="tab-list" role="tablist" aria-label="Terminal sessions">
          {tabs.map((tab, idx) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                className={`tab-item ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveTab(tab.id);
                  }
                }}
              >
                <span className="tab-index">{idx + 1}:</span>
                <span className="tab-label">{tab.shell}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    className="tab-close"
                    aria-label={`Close ${tab.shell} tab ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.id);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            className="sbtn"
            onClick={() => createTab(activeShell)}
            aria-label="New terminal tab"
            title="New terminal tab"
            disabled={tabs.length >= 8}
          >
            +
          </button>
        </div>
      </div>

      <div className="tab-actions">
        <div className="shell-segmented" role="group" aria-label="Shell environment">
          <button
            type="button"
            className={`seg-btn ${activeShell === 'bash' ? 'is-active' : ''}`}
            onClick={() => activeTab && setTabShell(activeTab.id, 'bash')}
            aria-pressed={activeShell === 'bash'}
          >
            bash
          </button>
          <button
            type="button"
            className={`seg-btn ${activeShell === 'powershell' ? 'is-active' : ''}`}
            onClick={() => activeTab && setTabShell(activeTab.id, 'powershell')}
            aria-pressed={activeShell === 'powershell'}
          >
            pwsh
          </button>
        </div>

        <button
          type="button"
          className="sbtn sb-hide-sm"
          onClick={() => dispatchKeyAction('tab')}
          title="Tab completion"
        >
          ⇥tab
        </button>
        <button
          type="button"
          className="sbtn sb-hide-sm"
          onClick={() => dispatchKeyAction('hist-up')}
          title="Previous command"
          aria-label="Previous command"
        >
          ↑
        </button>
        <button
          type="button"
          className="sbtn sb-hide-sm"
          onClick={() => setSoundEnabled(!soundEnabled)}
          title="Keypress sounds (opt-in)"
        >
          snd:{soundEnabled ? 'on' : 'off'}
        </button>
        <button
          type="button"
          className="sbtn sb-hide-sm"
          onClick={() => setCrtEnabled(!crtEnabled)}
          title="CRT scanline overlay"
        >
          crt:{crtEnabled ? 'on' : 'off'}
        </button>
        <button
          type="button"
          className="sbtn"
          onClick={cycleTheme}
          title="Cycle terminal theme"
        >
          thm:{TERMINAL_THEMES[themeId].shortName}
        </button>

        <button
          type="button"
          className="sbtn"
          onClick={() => setPaletteOpen(true)}
          title="Open command palette (Ctrl+K)"
        >
          Commands
        </button>

        <button
          type="button"
          className="sbtn"
          onClick={() => setAccessibleViewOpen(!accessibleViewOpen)}
          aria-expanded={accessibleViewOpen}
        >
          Plain Text
        </button>

        <button
          type="button"
          className="sbtn"
          onClick={() => setSettingsOpen(!settingsOpen)}
          aria-expanded={settingsOpen}
        >
          Settings
        </button>

        <span className="sb-size sb-hide-sm" aria-hidden="true">
          {terminalSize.cols}×{terminalSize.rows}
        </span>
      </div>
    </header>
  );
}
