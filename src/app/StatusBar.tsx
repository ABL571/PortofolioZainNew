import { formatBashPromptPath, posixToWindowsPath } from '../filesystem/PathResolver';
import { filterCommandHints } from '../shell/commands/suggest';
import { useTerminalStore } from '../store/useTerminalStore';

export function StatusBar() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const liveInput = useTerminalStore((s) => s.liveInput);
  const terminalSize = useTerminalStore((s) => s.terminalSize);
  const dispatchCommand = useTerminalStore((s) => s.dispatchCommand);
  const dispatchKeyAction = useTerminalStore((s) => s.dispatchKeyAction);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const shell = activeTab?.shell ?? 'bash';
  const cwdDisplay =
    shell === 'powershell'
      ? posixToWindowsPath(activeTab?.cwd ?? '/home/zain')
      : formatBashPromptPath(activeTab?.cwd ?? '/home/zain');

  const hints = filterCommandHints(liveInput, shell, 6);

  return (
    <footer className="status-dock" aria-label="Command suggestions and terminal status">
      <div className="suggestion-strip" data-testid="suggestion-strip">
        <span className="strip-label">
          {liveInput.trim() ? 'match:' : 'run:'}
        </span>
        <div className="strip-items">
          {hints.map((h) => (
            <button
              key={h.command}
              type="button"
              className="hint-cmd-btn"
              title={h.description}
              onClick={() => dispatchCommand(h.command)}
            >
              {h.command}
            </button>
          ))}
        </div>
        <div className="strip-right">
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
          >
            ↑hist
          </button>
          <span className="strip-meta">{cwdDisplay}</span>
          <span className="strip-meta sb-hide-sm">
            {terminalSize.cols}×{terminalSize.rows}
          </span>
        </div>
      </div>
    </footer>
  );
}
