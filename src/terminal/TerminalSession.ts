import { OWNER_PROFILE } from '../portfolio/profile';
import { ANSI } from './ansiShim';
import { buildPlainPrompt, buildPrompt, executeLine } from '../shell/ShellEngine';
import type { CommandResult, ShellState, ShellType } from '../shell/types';
import { HistoryManager } from './HistoryManager';
import { InputHandler } from './InputHandler';
import type { VirtualFileSystem } from '../filesystem/VirtualFileSystem';

export function buildInitialBanner(shell: ShellType): string {
  return [
    `${ANSI.muted}┌────────────────────────────────────────────────────────────────────┐${ANSI.reset}`,
    `${ANSI.muted}│${ANSI.reset}  ${ANSI.bold}${OWNER_PROFILE.fullName}${ANSI.reset}  ${ANSI.muted}·${ANSI.reset}  ${ANSI.blue}Software Engineer${ANSI.reset}                               ${ANSI.muted}│${ANSI.reset}`,
    `${ANSI.muted}│${ANSI.reset}  ${ANSI.muted}Enterprise Systems & Full-Stack Development${ANSI.reset}                       ${ANSI.muted}│${ANSI.reset}`,
    `${ANSI.muted}├────────────────────────────────────────────────────────────────────┤${ANSI.reset}`,
    `${ANSI.muted}│${ANSI.reset}  Shell: ${ANSI.green}${shell.padEnd(10)}${ANSI.reset}  Session: interactive  Focus: .NET / ERP / Full-Stack ${ANSI.muted}│${ANSI.reset}`,
    `${ANSI.muted}│${ANSI.reset}  Quick: ${ANSI.blue}about${ANSI.reset}  ${ANSI.blue}experience${ANSI.reset}  ${ANSI.blue}projects${ANSI.reset}  ${ANSI.blue}skills${ANSI.reset}  ${ANSI.blue}contact${ANSI.reset}            ${ANSI.muted}│${ANSI.reset}`,
    `${ANSI.muted}│${ANSI.reset}  ${ANSI.muted}Type 'help' to get started. Press Tab to complete or Ctrl+K.     ${ANSI.reset}${ANSI.muted}│${ANSI.reset}`,
    `${ANSI.muted}└────────────────────────────────────────────────────────────────────┘${ANSI.reset}`,
  ].join('\r\n');
}

export class TerminalSession {
  readonly tabId: string;
  readonly historyManager: HistoryManager;
  readonly inputHandler: InputHandler;
  private state: ShellState;

  constructor(
    tabId: string,
    vfs: VirtualFileSystem,
    initial: {
      shell: ShellType;
      cwd: string;
      prevCwd: string;
      env: Record<string, string>;
      history: string[];
    }
  ) {
    this.tabId = tabId;
    this.historyManager = new HistoryManager(initial.history);
    this.inputHandler = new InputHandler(this.historyManager);
    this.state = {
      vfs,
      shell: initial.shell,
      cwd: initial.cwd,
      prevCwd: initial.prevCwd,
      env: { ...initial.env },
      history: initial.history,
      lastExitCode: 0,
    };
  }

  getState(): ShellState {
    return this.state;
  }

  updateConfig(shell: ShellType, history: string[]): void {
    this.state.shell = shell;
    this.state.env.SHELL = shell === 'bash' ? '/bin/bash' : 'powershell';
    this.state.history = history;
    this.historyManager.sync(history);
  }

  getPrompt(): string {
    if (this.inputHandler.isMultiline()) {
      return '> ';
    }
    return buildPrompt(this.state);
  }

  getPlainPromptLength(): number {
    if (this.inputHandler.isMultiline()) return 2;
    return buildPlainPrompt(this.state).length;
  }

  execute(commandText: string): CommandResult {
    const trimmed = commandText.trim();
    if (trimmed) {
      this.historyManager.push(trimmed);
    }
    return executeLine(commandText, this.state);
  }
}
