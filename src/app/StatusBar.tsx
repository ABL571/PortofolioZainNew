import { formatBashPromptPath, posixToWindowsPath } from '../filesystem/PathResolver';
import { filterCommandHints } from '../shell/commands/suggest';
import { useTerminalStore } from '../store/useTerminalStore';

export function StatusBar() {
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const liveInput = useTerminalStore((s) => s.liveInput);
  const dispatchCommand = useTerminalStore((s) => s.dispatchCommand);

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
          {liveInput.trim() ? 'suggestions:' : 'quick run:'}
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
      </div>

      <div className="tmux-bar">
        <div className="tmux-left">
          <span className="tmux-mode">{shell === 'bash' ? 'BASH' : 'PWSH'}</span>
          <span className="tmux-segment">{cwdDisplay}</span>
          <span className="tmux-segment tmux-muted">git:main</span>
        </div>
        <div className="tmux-right">
          <span className="tmux-hint">Tab / → accept</span>
          <span className="tmux-hint">↑↓ history</span>
          <span className="tmux-hint">Ctrl+K commands</span>
        </div>
      </div>
    </footer>
  );
}
