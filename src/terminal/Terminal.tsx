import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { getInlineGhostSuggestion } from '../shell/commands/suggest';
import { buildPlainPrompt } from '../shell/ShellEngine';
import type { ShellType, TuiViewPayload } from '../shell/types';
import { useTerminalStore, type TerminalTabState } from '../store/useTerminalStore';
import { completeInput } from './Autocomplete';
import { AnsiText } from './ansiRenderer';
import { MarkdownView } from './markdown';
import { playTerminalSound } from './sound';
import { TerminalSession } from './TerminalSession';
import { TuiViewRenderer, WelcomeBanner } from './TuiViews';

interface TerminalPaneProps {
  tab: TerminalTabState;
  isActive: boolean;
}

type OutputEntry =
  | { id: string; kind: 'welcome'; shell: ShellType }
  | { id: string; kind: 'prompt-echo'; prompt: string; command: string; interrupted?: boolean }
  | { id: string; kind: 'tui'; view: TuiViewPayload }
  | { id: string; kind: 'stdout'; text: string; interactive?: boolean }
  | { id: string; kind: 'markdown'; text: string }
  | { id: string; kind: 'stderr'; text: string }
  | { id: string; kind: 'info'; text: string }
  | { id: string; kind: 'spacer' };

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isStandaloneMarkdownCat(cmdText: string): boolean {
  const trimmed = cmdText.trim();
  if (/[|>;]/.test(trimmed)) return false;
  const parts = trimmed.split(/\s+/);
  if (parts.length !== 2) return false;
  const cmd = parts[0].toLowerCase();
  if (!['cat', 'less', 'more', 'get-content', 'gc'].includes(cmd)) return false;
  return parts[1].toLowerCase().endsWith('.md');
}

function hasUnclosedQuotesOrSlash(text: string): boolean {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && !inSingle && i + 1 < text.length) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
  }
  return inSingle || inDouble || /\\$/.test(text);
}

export function TerminalPane({ tab, isActive }: TerminalPaneProps) {
  const outRef = useRef<HTMLDivElement | null>(null);
  const plineRef = useRef<HTMLDivElement | null>(null);
  const kbdRef = useRef<HTMLInputElement | null>(null);
  const sessionRef = useRef<TerminalSession | null>(null);
  const prevShellRef = useRef(tab.shell);

  const [entries, setEntries] = useState<OutputEntry[]>(() => [
    { id: 'welcome-0', kind: 'welcome', shell: tab.shell },
    { id: 'spacer-0', kind: 'spacer' },
  ]);
  const [line, setLine] = useState('');
  const [cursor, setCursor] = useState(0);
  const [multilinePrefix, setMultilinePrefix] = useState('');
  const [promptText, setPromptText] = useState(() =>
    tab.shell === 'powershell' ? 'PS C:\\Users\\Zain> ' : 'zain@portfolio:~$ '
  );
  const [reverseMode, setReverseMode] = useState(false);
  const [reverseQuery, setReverseQuery] = useState('');
  const [reverseMatchIdx, setReverseMatchIdx] = useState<number | undefined>(undefined);
  const [flickTick, setFlickTick] = useState(0);

  const fontSize = useTerminalStore((s) => s.fontSize);
  const focusNonce = useTerminalStore((s) => s.focusNonce);
  const history = useTerminalStore((s) => s.history);
  const soundEnabled = useTerminalStore((s) => s.soundEnabled);
  const pendingCommand = useTerminalStore((s) => s.pendingCommand);
  const pendingKeyAction = useTerminalStore((s) => s.pendingKeyAction);

  if (!sessionRef.current) {
    const store = useTerminalStore.getState();
    sessionRef.current = new TerminalSession(tab.id, store.vfs, {
      shell: tab.shell,
      cwd: tab.cwd,
      prevCwd: tab.prevCwd,
      env: tab.env,
      history: store.history,
    });
  }

  const syncPrompt = useCallback(() => {
    const sess = sessionRef.current;
    if (!sess) return;
    if (multilinePrefix) {
      setPromptText('> ');
    } else {
      setPromptText(buildPlainPrompt(sess.getState()));
    }
  }, [multilinePrefix]);

  const copyToClipboard = useCallback((label: string, text: string) => {
    const store = useTerminalStore.getState();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
    store.showToast(`Copied ${label} to clipboard`);
  }, []);

  const setInputValue = useCallback((nextVal: string, nextCursor = nextVal.length) => {
    setLine(nextVal);
    setCursor(nextCursor);
    useTerminalStore.getState().setLiveInput(nextVal);
    const el = kbdRef.current;
    if (el) {
      el.value = nextVal;
      try {
        el.setSelectionRange(nextCursor, nextCursor);
      } catch {
        // Ignore selection errors when unfocused
      }
    }
  }, []);

  const measureSize = useCallback(() => {
    const out = outRef.current;
    const pline = plineRef.current;
    if (!out || !pline) return;
    const probe = document.createElement('span');
    probe.style.visibility = 'hidden';
    probe.style.position = 'absolute';
    probe.textContent = 'M'.repeat(10);
    pline.appendChild(probe);
    const charW = probe.getBoundingClientRect().width / 10;
    probe.remove();
    if (!charW) return;
    const cols = Math.max(20, Math.floor((out.clientWidth - 48) / charW));
    const rows = Math.max(10, Math.floor(out.clientHeight / (fontSize * 1.55)));
    useTerminalStore.getState().setTerminalSize(cols, rows);
  }, [fontSize]);

  useEffect(() => {
    if (!isActive) return;
    measureSize();
    const out = outRef.current;
    if (!out) return;
    const ro = new ResizeObserver(() => measureSize());
    ro.observe(out);
    return () => ro.disconnect();
  }, [isActive, measureSize]);

  useEffect(() => {
    const sess = sessionRef.current;
    if (!sess) return;
    sess.updateConfig(tab.shell, history);
    if (prevShellRef.current !== tab.shell) {
      prevShellRef.current = tab.shell;
      setInputValue('', 0);
      setMultilinePrefix('');
      setReverseMode(false);
      setEntries((prev) => [
        ...prev,
        { id: uid(), kind: 'info', text: `Switched shell to ${tab.shell}` },
      ]);
      setPromptText(buildPlainPrompt(sess.getState()));
    }
  }, [tab.shell, history, setInputValue]);

  useEffect(() => {
    if (isActive) {
      kbdRef.current?.focus({ preventScroll: true });
    }
  }, [isActive, focusNonce]);

  useLayoutEffect(() => {
    if (outRef.current) {
      outRef.current.scrollTop = outRef.current.scrollHeight;
    }
  }, [entries, line]);

  const runCommand = useCallback(
    (cmdText: string) => {
      const sess = sessionRef.current;
      if (!sess) return;
      const store = useTerminalStore.getState();
      const currPrompt = buildPlainPrompt(sess.getState());
      const trimmed = cmdText.trim();

      const nextEntries: OutputEntry[] = [
        { id: uid(), kind: 'prompt-echo', prompt: currPrompt, command: cmdText },
      ];

      if (trimmed) {
        store.pushHistory(trimmed);
        const res = sess.execute(cmdText);
        if (res.view) {
          nextEntries.push({ id: uid(), kind: 'tui', view: res.view });
        } else if (res.stdout) {
          nextEntries.push({
            id: uid(),
            kind: isStandaloneMarkdownCat(cmdText) ? 'markdown' : 'stdout',
            text: res.stdout,
            interactive: true,
          });
        }
        if (res.stderr) {
          nextEntries.push({ id: uid(), kind: 'stderr', text: res.stderr });
          playTerminalSound('err', store.soundEnabled);
        }

        const sState = sess.getState();
        store.updateTabState(tab.id, {
          cwd: sState.cwd,
          prevCwd: sState.prevCwd,
          env: sState.env,
        });
        store.syncWorkspace();

        let cleared = false;
        if (res.actions) {
          for (const action of res.actions) {
            if (action.type === 'clear') {
              cleared = true;
            } else if (action.type === 'open-viewer') {
              store.openViewer(action.screenshots, action.initialIndex);
            } else if (action.type === 'open-editor') {
              store.openEditor(action.filePath, action.initialContent);
            } else if (action.type === 'open-url') {
              window.open(action.url, '_blank', 'noopener,noreferrer');
            } else if (action.type === 'switch-shell') {
              store.setTabShell(tab.id, action.shell);
            } else if (action.type === 'set-theme') {
              store.setTheme(action.themeId);
            } else if (action.type === 'set-sound') {
              store.setSoundEnabled(action.enabled);
            } else if (action.type === 'set-crt') {
              store.setCrtEnabled(action.enabled);
            } else if (action.type === 'copy-text') {
              copyToClipboard(action.label, action.text);
            } else if (action.type === 'print-cv') {
              store.setPrintCvOpen(true);
            } else if (action.type === 'shake') {
              store.triggerShake();
            }
          }
        }

        if (cleared) {
          setEntries([]);
          setPromptText(buildPlainPrompt(sess.getState()));
          setInputValue('', 0);
          return;
        }
      }

      nextEntries.push({ id: uid(), kind: 'spacer' });
      setEntries((prev) => [...prev, ...nextEntries]);
      setPromptText(buildPlainPrompt(sess.getState()));
      setInputValue('', 0);
    },
    [tab.id, setInputValue, copyToClipboard]
  );

  useEffect(() => {
    if (!pendingCommand || pendingCommand.tabId !== tab.id) return;
    const cmd = pendingCommand.command;
    useTerminalStore.getState().clearPendingCommand();
    setMultilinePrefix('');
    setReverseMode(false);
    runCommand(cmd);
  }, [pendingCommand, tab.id, runCommand]);

  const handleTabComplete = useCallback(() => {
    const sess = sessionRef.current;
    if (!sess) return;
    const sState = sess.getState();
    const comp = completeInput(line, cursor, sState.shell, sState.vfs, sState.cwd);
    if (comp.completedLine !== line) {
      setInputValue(comp.completedLine, comp.newCursor);
      setFlickTick((t) => t + 1);
      playTerminalSound('tab', soundEnabled);
      return;
    }
    const ghost =
      cursor === line.length ? getInlineGhostSuggestion(line, history, sState.shell) : '';
    if (ghost) {
      const completed = line + ghost;
      setInputValue(completed, completed.length);
      setFlickTick((t) => t + 1);
      playTerminalSound('tab', soundEnabled);
      return;
    }
    if (comp.candidates.length > 1) {
      setEntries((prev) => [
        ...prev,
        { id: uid(), kind: 'prompt-echo', prompt: promptText, command: line },
        { id: uid(), kind: 'info', text: comp.candidates.join('   ') },
      ]);
      playTerminalSound('tab', soundEnabled);
      return;
    }
    playTerminalSound('err', soundEnabled);
  }, [line, cursor, history, soundEnabled, promptText, setInputValue]);

  const handleHistoryUp = useCallback(() => {
    const sess = sessionRef.current;
    if (!sess) return;
    const prev = sess.historyManager.previous(line);
    if (prev !== null) {
      setInputValue(prev, prev.length);
    }
  }, [line, setInputValue]);

  useEffect(() => {
    if (!pendingKeyAction || pendingKeyAction.tabId !== tab.id) return;
    useTerminalStore.getState().clearPendingKeyAction();
    if (pendingKeyAction.action === 'tab') {
      handleTabComplete();
    } else if (pendingKeyAction.action === 'hist-up') {
      handleHistoryUp();
    }
  }, [pendingKeyAction, tab.id, handleTabComplete, handleHistoryUp]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const sess = sessionRef.current;
    if (!sess) return;
    const key = e.key.toLowerCase();

    if (reverseMode) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setReverseMode(false);
        setReverseQuery('');
        return;
      }
      if (e.ctrlKey && key === 'r') {
        e.preventDefault();
        const hit = sess.historyManager.reverseSearch(
          reverseQuery,
          reverseMatchIdx !== undefined ? reverseMatchIdx - 1 : undefined
        );
        if (hit) {
          setReverseMatchIdx(hit.index);
          setInputValue(hit.match, hit.match.length);
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        setReverseMode(false);
        setReverseQuery('');
        runCommand(line);
        return;
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      handleTabComplete();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      playTerminalSound('enter', soundEnabled);
      const combined = multilinePrefix + line;
      if (e.shiftKey || hasUnclosedQuotesOrSlash(combined)) {
        const prefix = combined.endsWith('\\') ? combined.slice(0, -1) : combined + '\n';
        setEntries((prev) => [
          ...prev,
          { id: uid(), kind: 'prompt-echo', prompt: promptText, command: line },
        ]);
        setMultilinePrefix(prefix);
        setPromptText('> ');
        setInputValue('', 0);
        return;
      }
      setMultilinePrefix('');
      runCommand(combined);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleHistoryUp();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = sess.historyManager.next();
      if (next !== null) {
        setInputValue(next, next.length);
      }
      return;
    }

    if (e.key === 'ArrowRight' && cursor === line.length) {
      const ghost = getInlineGhostSuggestion(line, history, sess.getState().shell);
      if (ghost) {
        e.preventDefault();
        const completed = line + ghost;
        setInputValue(completed, completed.length);
        playTerminalSound('tab', soundEnabled);
        return;
      }
    }

    if (e.ctrlKey && !e.shiftKey && key === 'l') {
      e.preventDefault();
      setEntries([]);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'c') {
      const selected = window.getSelection()?.toString();
      if (selected) return;
      e.preventDefault();
      setMultilinePrefix('');
      setReverseMode(false);
      if (line) {
        setEntries((prev) => [
          ...prev,
          { id: uid(), kind: 'prompt-echo', prompt: promptText, command: line, interrupted: true },
        ]);
      }
      setInputValue('', 0);
      syncPrompt();
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'a') {
      e.preventDefault();
      setInputValue(line, 0);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'e') {
      e.preventDefault();
      setInputValue(line, line.length);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'u') {
      e.preventDefault();
      setInputValue(line.slice(cursor), 0);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'k') {
      e.preventDefault();
      if (cursor === line.length) {
        useTerminalStore.getState().setPaletteOpen(true);
      } else {
        setInputValue(line.slice(0, cursor), cursor);
      }
      return;
    }

    if ((e.metaKey && key === 'k') || ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 'k')) {
      e.preventDefault();
      useTerminalStore.getState().setPaletteOpen(true);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'w') {
      e.preventDefault();
      const before = line.slice(0, cursor);
      const after = line.slice(cursor);
      const trimmedBefore = before.replace(/\S+\s*$/, '');
      setInputValue(trimmedBefore + after, trimmedBefore.length);
      return;
    }

    if (e.ctrlKey && !e.shiftKey && key === 'r') {
      e.preventDefault();
      setReverseMode(true);
      setReverseQuery('');
      setReverseMatchIdx(undefined);
      return;
    }

    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'Home' ||
      e.key === 'End'
    ) {
      setTimeout(() => {
        const el = kbdRef.current;
        if (el && el.selectionStart !== null) {
          setCursor(el.selectionStart);
        }
      }, 0);
      return;
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
      playTerminalSound('key', soundEnabled);
    }
  };

  const ghost =
    !reverseMode && !multilinePrefix && cursor === line.length
      ? getInlineGhostSuggestion(line, history, tab.shell)
      : '';

  const activePromptDisplay = reverseMode
    ? `(reverse-i-search)\`${reverseQuery}': `
    : promptText;

  return (
    <div
      className="terminal-pane"
      style={{ display: isActive ? 'flex' : 'none', fontSize: `${fontSize}px` }}
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('a, button')) return;
        const selected = window.getSelection()?.toString();
        if (selected) return;
        kbdRef.current?.focus({ preventScroll: true });
      }}
      data-testid={`terminal-pane-${tab.id}`}
    >
      <div
        ref={outRef}
        className="terminal-output"
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
      >
        <div className="terminal-stream">
          {entries.map((entry) => {
            if (entry.kind === 'spacer') {
              return <div key={entry.id} className="sp" />;
            }
            if (entry.kind === 'welcome') {
              return (
                <WelcomeBanner
                  key={entry.id}
                  shell={entry.shell}
                  onRunCommand={runCommand}
                />
              );
            }
            if (entry.kind === 'tui') {
              return (
                <TuiViewRenderer
                  key={entry.id}
                  view={entry.view}
                  onRunCommand={runCommand}
                  onCopyText={copyToClipboard}
                />
              );
            }
            if (entry.kind === 'prompt-echo') {
              return (
                <div key={entry.id} className="ln echo-line">
                  <span className="ps1">{entry.prompt}</span>
                  <span>{entry.command}</span>
                  {entry.interrupted && <span className="c-red">^C</span>}
                </div>
              );
            }
            if (entry.kind === 'markdown') {
              return (
                <div key={entry.id} className="ln">
                  <MarkdownView source={entry.text} />
                </div>
              );
            }
            if (entry.kind === 'stderr') {
              return (
                <div key={entry.id} className="ln c-red">
                  <AnsiText text={entry.text} interactive onRunCommand={runCommand} />
                </div>
              );
            }
            if (entry.kind === 'info') {
              return (
                <div key={entry.id} className="ln c-muted">
                  {entry.text}
                </div>
              );
            }
            return (
              <div key={entry.id} className="ln">
                <AnsiText
                  text={entry.text}
                  interactive={entry.interactive}
                  onRunCommand={runCommand}
                />
              </div>
            );
          })}

          {/* Inline active prompt flowing naturally below latest output */}
          <div
            ref={plineRef}
            key={flickTick}
            className={`pline ${flickTick > 0 ? 'flick' : ''}`}
          >
            <span className="ps1">{activePromptDisplay}</span>
            <span className="input-text">{line.slice(0, cursor)}</span>
            <span className="cur">{cursor < line.length ? line[cursor] : ' '}</span>
            <span className="input-text">
              {cursor < line.length ? line.slice(cursor + 1) : ''}
            </span>
            {ghost && <span className="ghost pop">{ghost}</span>}
            {!line && !reverseMode && (
              <span className="idle-hint">
                type a command (e.g. projects) or press Ctrl+K
              </span>
            )}
            <input
              ref={kbdRef}
              className="kbd-input"
              type="text"
              value={line}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label={`${tab.shell} terminal input`}
              onChange={(e) => {
                const val = e.target.value;
                const pos = e.target.selectionStart ?? val.length;
                if (reverseMode) {
                  const added = val.slice(line.length);
                  const nextQ =
                    val.length < line.length ? reverseQuery.slice(0, -1) : reverseQuery + added;
                  setReverseQuery(nextQ);
                  const hit = sessionRef.current?.historyManager.reverseSearch(nextQ);
                  if (hit) {
                    setReverseMatchIdx(hit.index);
                    setInputValue(hit.match, hit.match.length);
                    return;
                  }
                }
                setLine(val);
                setCursor(pos);
                useTerminalStore.getState().setLiveInput(val);
              }}
              onSelect={(e) => {
                const target = e.currentTarget;
                if (target.selectionStart !== null) {
                  setCursor(target.selectionStart);
                }
              }}
              onKeyDown={onKeyDown}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
