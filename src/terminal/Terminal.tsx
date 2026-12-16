import '@xterm/xterm/css/xterm.css';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { Terminal as XTerm } from '@xterm/xterm';
import { useEffect, useRef } from 'react';
import { ANSI } from '../shell/ansi';
import { useTerminalStore, type TerminalTabState } from '../store/useTerminalStore';
import { TERMINAL_THEMES } from '../themes/themes';
import { buildInitialBanner, TerminalSession } from './TerminalSession';

interface TerminalPaneProps {
  tab: TerminalTabState;
  isActive: boolean;
}

function toCrlf(text: string): string {
  return text.replace(/\r?\n/g, '\r\n');
}

export function TerminalPane({ tab, isActive }: TerminalPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const sessionRef = useRef<TerminalSession | null>(null);
  const runExternalRef = useRef<((cmd: string) => void) | null>(null);
  const composingRef = useRef(false);

  const themeId = useTerminalStore((s) => s.themeId);
  const fontSize = useTerminalStore((s) => s.fontSize);
  const focusNonce = useTerminalStore((s) => s.focusNonce);
  const history = useTerminalStore((s) => s.history);
  const pendingCommand = useTerminalStore((s) => s.pendingCommand);

  // Sync shell / history changes into live session
  useEffect(() => {
    const session = sessionRef.current;
    if (!session) return;
    const prevShell = session.getState().shell;
    session.updateConfig(tab.shell, history);
    if (prevShell !== tab.shell && xtermRef.current) {
      const term = xtermRef.current;
      session.inputHandler.reset();
      useTerminalStore.getState().setLiveInput('');
      term.write(`\r\x1b[2K${ANSI.muted}Switched shell to ${tab.shell}${ANSI.reset}\r\n`);
      renderLine(term, session, '', 0);
    }
  }, [tab.shell, history]);

  // Execute commands dispatched from the Quick Command Bar or Ctrl+K Command Palette
  useEffect(() => {
    if (!pendingCommand || pendingCommand.tabId !== tab.id) return;
    const cmd = pendingCommand.command;
    useTerminalStore.getState().clearPendingCommand();
    runExternalRef.current?.(cmd);
  }, [pendingCommand, tab.id]);

  // Update theme and font size live
  useEffect(() => {
    const term = xtermRef.current;
    if (!term) return;
    term.options.theme = TERMINAL_THEMES[themeId].xterm;
    term.options.fontSize = fontSize;
    try {
      fitRef.current?.fit();
    } catch {
      // Ignore fit during unmount
    }
  }, [themeId, fontSize]);

  // Focus active terminal when tab becomes active or viewer/editor/palette closes
  useEffect(() => {
    if (isActive && xtermRef.current) {
      try {
        fitRef.current?.fit();
      } catch {
        // Ignore fit error when hidden
      }
      xtermRef.current.focus();
    }
  }, [isActive, focusNonce]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const store = useTerminalStore.getState();
    const theme = TERMINAL_THEMES[store.themeId];
    const term = new XTerm({
      fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      fontSize: store.fontSize,
      lineHeight: 1.4,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 3000,
      allowProposedApi: false,
      theme: theme.xterm,
    });

    const fitAddon = new FitAddon();
    const linksAddon = new WebLinksAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(linksAddon);

    term.open(host);
    fitAddon.fit();

    const session = new TerminalSession(tab.id, store.vfs, {
      shell: tab.shell,
      cwd: tab.cwd,
      prevCwd: tab.prevCwd,
      env: tab.env,
      history: store.history,
    });

    xtermRef.current = term;
    fitRef.current = fitAddon;
    sessionRef.current = session;

    const executeAndRender = (cmdText: string) => {
      const currentStore = useTerminalStore.getState();
      if (cmdText.trim()) {
        currentStore.pushHistory(cmdText);
      }
      currentStore.setLiveInput('');
      const res = session.execute(cmdText);
      if (res.stdout) {
        term.writeln(toCrlf(res.stdout));
      }
      if (res.stderr) {
        term.writeln(`${ANSI.red}${toCrlf(res.stderr)}${ANSI.reset}`);
      }

      const nextState = session.getState();
      currentStore.updateTabState(tab.id, {
        cwd: nextState.cwd,
        prevCwd: nextState.prevCwd,
        env: nextState.env,
      });
      currentStore.syncWorkspace();

      if (res.actions) {
        for (const action of res.actions) {
          if (action.type === 'clear') {
            term.clear();
          } else if (action.type === 'open-viewer') {
            currentStore.openViewer(action.screenshots, action.initialIndex);
          } else if (action.type === 'open-editor') {
            currentStore.openEditor(action.filePath, action.initialContent);
          } else if (action.type === 'open-url') {
            window.open(action.url, '_blank', 'noopener,noreferrer');
          } else if (action.type === 'switch-shell') {
            currentStore.setTabShell(tab.id, action.shell);
            return;
          }
        }
      }

      term.write(session.getPrompt());
    };

    runExternalRef.current = (cmdText: string) => {
      session.inputHandler.reset();
      term.write(`\r\x1b[2K${session.getPrompt()}${cmdText}\r\n`);
      executeAndRender(cmdText);
    };

    // Preserve standard browser shortcuts & support Ctrl+K Command Palette
    term.attachCustomKeyEventHandler((ev) => {
      if (ev.type !== 'keydown') return true;
      const key = ev.key.toLowerCase();
      if (
        ev.key === 'F5' ||
        ev.key === 'F12' ||
        (ev.ctrlKey && ev.shiftKey && ['i', 'j', 'c', 'v', 'r'].includes(key)) ||
        (ev.metaKey && ['c', 'v', 'r', 't', 'w', 'l'].includes(key))
      ) {
        return false;
      }
      // Ctrl+C copies when text is selected; otherwise sends interrupt (\x03)
      if (ev.ctrlKey && !ev.shiftKey && key === 'c' && term.hasSelection()) {
        return false;
      }
      // Ctrl+K opens Command Palette when cursor is at EOL (or Meta+K / Ctrl+Shift+K anytime)
      if (
        ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && key === 'k') ||
        (ev.metaKey && key === 'k') ||
        (ev.ctrlKey &&
          !ev.shiftKey &&
          key === 'k' &&
          session.inputHandler.getCursor() === session.inputHandler.getLine().length)
      ) {
        ev.preventDefault();
        useTerminalStore.getState().setPaletteOpen(true);
        return false;
      }
      // Shift+Enter inserts multiline continuation
      if (ev.shiftKey && ev.key === 'Enter') {
        ev.preventDefault();
        handleInput('\x1b\r');
        return false;
      }
      return true;
    });

    const textarea = term.textarea;
    const onCompStart = () => {
      composingRef.current = true;
    };
    const onCompEnd = () => {
      composingRef.current = false;
    };
    if (textarea) {
      textarea.setAttribute('aria-label', `${tab.shell} terminal input`);
      textarea.addEventListener('compositionstart', onCompStart);
      textarea.addEventListener('compositionend', onCompEnd);
    }

    // Immediate initial output (zero artificial delays)
    term.writeln(buildInitialBanner(tab.shell));
    term.write(session.getPrompt());
    if (isActive) term.focus();

    const handleInput = (data: string) => {
      const currentStore = useTerminalStore.getState();
      const sState = session.getState();
      const effect = session.inputHandler.handleSequence(data, {
        shell: sState.shell,
        vfs: sState.vfs,
        cwd: sState.cwd,
      });

      if (effect.type === 'noop') return;

      if (effect.type === 'clear') {
        term.clear();
        renderLine(term, session, effect.line ?? '', effect.cursor ?? 0);
        return;
      }

      if (effect.type === 'interrupt') {
        currentStore.setLiveInput('');
        term.write('\x1b[K^C\r\n');
        term.write(session.getPrompt());
        return;
      }

      if (effect.type === 'continue-multiline') {
        currentStore.setLiveInput('');
        term.write('\x1b[K\r\n> ');
        return;
      }

      if (effect.type === 'candidates' && effect.candidates) {
        term.write(`\x1b[K\r\n${ANSI.muted}${effect.candidates.join('  ')}${ANSI.reset}\r\n`);
        renderLine(term, session, effect.line ?? '', effect.cursor ?? 0);
        return;
      }

      if (effect.type === 'render') {
        if (effect.searchPrompt !== undefined) {
          term.write(`\r\x1b[2K${effect.searchPrompt}`);
        } else {
          const lineVal = effect.line ?? '';
          currentStore.setLiveInput(lineVal);
          renderLine(term, session, lineVal, effect.cursor ?? 0);
        }
        return;
      }

      if (effect.type === 'submit') {
        // Erase any ghost suffix before advancing line
        term.write('\x1b[K\r\n');
        executeAndRender(effect.submittedText ?? '');
      }
    };

    const dataDisposable = term.onData((data) => {
      if (composingRef.current) return;
      handleInput(data);
    });

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {
        // Ignore transient resize errors
      }
    });
    resizeObserver.observe(host);

    return () => {
      dataDisposable.dispose();
      resizeObserver.disconnect();
      if (textarea) {
        textarea.removeEventListener('compositionstart', onCompStart);
        textarea.removeEventListener('compositionend', onCompEnd);
      }
      term.dispose();
      xtermRef.current = null;
      fitRef.current = null;
      sessionRef.current = null;
      runExternalRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.id]);

  return (
    <div
      className="terminal-pane"
      style={{ display: isActive ? 'block' : 'none' }}
      onClick={() => xtermRef.current?.focus()}
      data-testid={`terminal-pane-${tab.id}`}
    >
      <div ref={containerRef} className="terminal-canvas" />
    </div>
  );
}

function renderLine(
  term: XTerm,
  session: TerminalSession,
  line: string,
  cursor: number
): void {
  const prompt = session.getPrompt();
  const promptLen = session.getPlainPromptLength();
  const ghost = session.inputHandler.getGhost(session.getState().shell);
  const ghostRendered = ghost ? `${ANSI.muted}${ghost}${ANSI.reset}` : '';
  term.write(`\r\x1b[2K${prompt}${line}${ghostRendered}`);
  const targetCol = promptLen + cursor + 1;
  term.write(`\x1b[${targetCol}G`);
}
