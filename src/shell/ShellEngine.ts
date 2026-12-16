import { formatBashPromptPath, posixToWindowsPath } from '../filesystem/PathResolver';
import { ANSI, stripAnsi } from './ansi';
import { executeBashCommand } from './bash/BashEngine';
import { executePowerShellCommand } from './powershell/PowerShellEngine';
import { expandToken, parseCommandLine } from './parser/CommandParser';
import type { CommandResult, PsObject, ShellAction, ShellState, TuiViewPayload } from './types';

export function buildPrompt(state: ShellState): string {
  if (state.shell === 'powershell') {
    const winPath = posixToWindowsPath(state.cwd);
    return `${ANSI.fg}PS ${winPath}> ${ANSI.reset}`;
  }
  const pathPart = formatBashPromptPath(state.cwd);
  return `${ANSI.green}zain@portfolio${ANSI.reset}:${ANSI.blue}${pathPart}${ANSI.reset}$ `;
}

export function buildPlainPrompt(state: ShellState): string {
  return stripAnsi(buildPrompt(state));
}

export function executeLine(input: string, state: ShellState): CommandResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { stdout: '', stderr: '', exitCode: 0 };
  }

  const parsed = parseCommandLine(trimmed, state.shell);
  if (!parsed.ok) {
    const err =
      state.shell === 'powershell'
        ? `ParserError: ${parsed.error}`
        : `bash: ${parsed.error}`;
    state.lastExitCode = 2;
    return { stdout: '', stderr: err, exitCode: 2 };
  }

  const allStdout: string[] = [];
  const allStderr: string[] = [];
  const allActions: ShellAction[] = [];
  let lastCode = 0;
  let lastView: TuiViewPayload | undefined;

  for (const stmt of parsed.statements) {
    if (stmt.operator === 'and' && lastCode !== 0) continue;
    if (stmt.operator === 'or' && lastCode === 0) continue;

    const pipeline = stmt.pipeline.commands;
    let pipeStdout: string | undefined;
    let pipeObjects: PsObject[] | undefined;
    let stmtResult: CommandResult = { stdout: '', stderr: '', exitCode: 0 };

    for (let i = 0; i < pipeline.length; i++) {
      const cmd = pipeline[i];
      const hasNextPipe = i < pipeline.length - 1;

      stmtResult =
        state.shell === 'powershell'
          ? executePowerShellCommand(cmd, state, pipeStdout, pipeObjects)
          : executeBashCommand(cmd, state, pipeStdout, hasNextPipe);

      if (stmtResult.stderr) {
        allStderr.push(stmtResult.stderr);
      }
      if (stmtResult.actions?.length) {
        allActions.push(...stmtResult.actions);
      }

      if (cmd.redirection) {
        const targetToken = {
          kind: 'word' as const,
          value: cmd.redirection.target,
        };
        const targetExpanded = expandToken(
          targetToken,
          state.env,
          state.lastExitCode,
          state.shell,
          state.vfs,
          state.cwd,
          false
        )[0];
        const textToWrite = stripAnsi(stmtResult.stdout);
        const contentWithNl = textToWrite.endsWith('\n') || textToWrite === '' ? textToWrite : `${textToWrite}\n`;
        const writeRes = state.vfs.writeFile(targetExpanded, state.cwd, contentWithNl, {
          append: cmd.redirection.mode === 'append',
          caseInsensitive: state.shell === 'powershell',
        });
        if (!writeRes.ok) {
          allStderr.push(
            state.shell === 'powershell'
              ? `Out-File : ${writeRes.error}`
              : `bash: ${targetExpanded}: ${writeRes.error}`
          );
          stmtResult = { ...stmtResult, stdout: '', exitCode: 1 };
        } else {
          stmtResult = { ...stmtResult, stdout: '' };
        }
      }

      pipeStdout = stmtResult.stdout;
      pipeObjects = stmtResult.objects;
      lastView = stmtResult.view;
    }

    if (stmtResult.stdout) {
      allStdout.push(stmtResult.stdout);
    }
    lastCode = stmtResult.exitCode;
    state.lastExitCode = lastCode;
  }

  const onlySingleNonRedirected =
    parsed.statements.length === 1 &&
    parsed.statements[0].pipeline.commands.length === 1 &&
    !parsed.statements[0].pipeline.commands[0].redirection;

  return {
    stdout: allStdout.join('\n'),
    stderr: allStderr.join('\n'),
    exitCode: lastCode,
    actions: allActions.length > 0 ? allActions : undefined,
    view: onlySingleNonRedirected ? lastView : undefined,
  };
}
