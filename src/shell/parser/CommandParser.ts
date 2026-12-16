import type { VirtualFileSystem } from '../../filesystem/VirtualFileSystem';
import type { ShellType } from '../types';
import { tokenizeCommandLine, type Token, type WordSegment } from './Tokenizer';

export interface Redirection {
  mode: 'overwrite' | 'append';
  target: string;
}

export interface ParsedCommand {
  name: string;
  args: string[];
  rawTokens: Token[];
  redirection?: Redirection;
}

export interface Pipeline {
  commands: ParsedCommand[];
}

export interface ChainedStatement {
  operator: 'start' | 'semi' | 'and' | 'or';
  pipeline: Pipeline;
}

export interface ParseResult {
  ok: boolean;
  statements: ChainedStatement[];
  error?: string;
}

function expandEnvInSegment(
  seg: WordSegment,
  env: Record<string, string>,
  lastExitCode: number,
  shell: ShellType
): string {
  if (seg.quote === 'single') {
    return seg.value;
  }

  if (shell === 'powershell') {
    return seg.value
      .replace(/\$env:([A-Za-z_][A-Za-z0-9_]*)/gi, (_, k: string) => {
        const key = Object.keys(env).find((ek) => ek.toLowerCase() === k.toLowerCase());
        return key ? env[key] : '';
      })
      .replace(/\$\?/g, lastExitCode === 0 ? 'True' : 'False')
      .replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, k: string) => {
        const key = Object.keys(env).find((ek) => ek.toLowerCase() === k.toLowerCase());
        return key ? env[key] : '';
      });
  }

  return seg.value
    .replace(/\$\?/g, String(lastExitCode))
    .replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, k: string) => env[k] ?? '')
    .replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, k: string) => env[k] ?? '');
}

export function expandToken(
  token: Token,
  env: Record<string, string>,
  lastExitCode: number,
  shell: ShellType,
  vfs: VirtualFileSystem,
  cwd: string,
  allowGlob = true
): string[] {
  const segs = token.segments ?? [{ value: token.value, quote: 'none' as const }];
  const expanded = segs.map((s) => expandEnvInSegment(s, env, lastExitCode, shell)).join('');

  if (allowGlob && !token.hasQuotes && /[*?]/.test(expanded)) {
    return vfs.expandGlob(expanded, cwd, shell === 'powershell');
  }
  return [expanded];
}

export function parseCommandLine(input: string, shell: ShellType = 'bash'): ParseResult {
  const tokRes = tokenizeCommandLine(input, shell);
  if (!tokRes.ok) {
    return { ok: false, statements: [], error: tokRes.error };
  }

  const tokens = tokRes.tokens;
  if (tokens.length === 0) {
    return { ok: true, statements: [] };
  }

  const statements: ChainedStatement[] = [];
  let currentOp: ChainedStatement['operator'] = 'start';
  let currentPipeline: ParsedCommand[] = [];
  let currentTokens: Token[] = [];

  const flushCommand = (): string | null => {
    if (currentTokens.length === 0) {
      return 'syntax error: expected command';
    }
    const wordTokens: Token[] = [];
    let redirection: Redirection | undefined;

    for (let i = 0; i < currentTokens.length; i++) {
      const t = currentTokens[i];
      if (t.kind === 'redir-out' || t.kind === 'redir-append') {
        const next = currentTokens[i + 1];
        if (!next || next.kind !== 'word') {
          return 'syntax error near unexpected token `newline`';
        }
        redirection = {
          mode: t.kind === 'redir-append' ? 'append' : 'overwrite',
          target: next.value,
        };
        i++;
      } else if (t.kind === 'word') {
        wordTokens.push(t);
      }
    }

    if (wordTokens.length === 0) {
      return 'syntax error: missing command before redirection';
    }

    currentPipeline.push({
      name: wordTokens[0].value,
      args: wordTokens.slice(1).map((t) => t.value),
      rawTokens: wordTokens,
      redirection,
    });
    currentTokens = [];
    return null;
  };

  for (const tok of tokens) {
    if (tok.kind === 'pipe') {
      const err = flushCommand();
      if (err) return { ok: false, statements: [], error: err };
    } else if (tok.kind === 'semi' || tok.kind === 'and' || tok.kind === 'or') {
      if (currentTokens.length === 0 && tok.kind === 'semi') {
        continue;
      }
      const err = flushCommand();
      if (err) return { ok: false, statements: [], error: err };
      statements.push({ operator: currentOp, pipeline: { commands: currentPipeline } });
      currentPipeline = [];
      currentOp = tok.kind;
    } else {
      currentTokens.push(tok);
    }
  }

  if (currentTokens.length > 0) {
    const err = flushCommand();
    if (err) return { ok: false, statements: [], error: err };
    statements.push({ operator: currentOp, pipeline: { commands: currentPipeline } });
  } else if (currentPipeline.length > 0) {
    return { ok: false, statements: [], error: 'syntax error near unexpected token `|`' };
  }

  return { ok: true, statements };
}
