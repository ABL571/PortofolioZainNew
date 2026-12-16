import { useTerminalStore } from '../store/useTerminalStore';
import type { ShellType } from '../shell/types';

export function TabBar() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const settingsOpen = useTerminalStore((s) => s.settingsOpen);
  const accessibleViewOpen = useTerminalStore((s) => s.accessibleViewOpen);

  const createTab = useTerminalStore((s) => s.createTab);
  const closeTab = useTerminalStore((s) => s.closeTab);
  const setActiveTab = useTerminalStore((s) => s.setActiveTab);
  const setTabShell = useTerminalStore((s) => s.setTabShell);
  const setSettingsOpen = useTerminalStore((s) => s.setSettingsOpen);
  const setAccessibleViewOpen = useTerminalStore((s) => s.setAccessibleViewOpen);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  return (
    <header className="tab-bar" role="banner">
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
              <span className="tab-label">
                {tab.shell} · {idx + 1}
              </span>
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
          className="tb-icon-btn"
          onClick={() => createTab(activeTab?.shell ?? 'bash')}
          aria-label="New terminal tab"
          title="New terminal tab"
          disabled={tabs.length >= 8}
        >
          +
        </button>
      </div>

      <div className="tab-actions">
        <label className="sr-only" htmlFor="shell-selector">
          Active shell
        </label>
        <select
          id="shell-selector"
          className="tb-select"
          value={activeTab?.shell ?? 'bash'}
          onChange={(e) => {
            if (activeTab) {
              setTabShell(activeTab.id, e.target.value as ShellType);
            }
          }}
          aria-label="Select shell environment"
        >
          <option value="bash">bash</option>
          <option value="powershell">powershell</option>
        </select>

        <button
          type="button"
          className="tb-btn"
          onClick={() => setAccessibleViewOpen(!accessibleViewOpen)}
          aria-expanded={accessibleViewOpen}
        >
          Plain Text
        </button>

        <button
          type="button"
          className="tb-btn"
          onClick={() => setSettingsOpen(!settingsOpen)}
          aria-expanded={settingsOpen}
        >
          Settings
        </button>
      </div>
    </header>
  );
}
