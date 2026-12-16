import type { VfsNode } from '../../filesystem/Permissions';
import { normalizePosixPath } from '../../filesystem/PathResolver';
import { ANSI, stripAnsi } from '../ansi';
import {
  formatPortfolioHelp,
  formatSystemInfo,
  openPathOrImage,
  PORTFOLIO_ALIAS_COMMANDS,
  runPortfolioCommand,
  runSimulatedGit,
} from '../commands/portfolioCommands';
import { suggestClosestCommand } from '../commands/suggest';
import { runExtraCommand } from '../commands/extraCommands';
import { runUiUtilityCommand } from '../commands/uiCommands';
import { expandToken, type ParsedCommand } from '../parser/CommandParser';
import type { CommandResult, ShellState } from '../types';
import {
  formatLongLine,
  formatNodeName,
  parseShortFlags,
  renderTree,
  runFind,
  runGrepOnText,
} from './bashHelpers';

const BASH_BUILTINS = new Set([
  'cd',
  'pwd',
  'echo',
  'printf',
  'export',
  'env',
  'history',
  'type',
  'help',
  'true',
  'false',
]);

const BASH_UTILITIES = new Set([
  'ls',
  'cat',
  'less',
  'more',
  'head',
  'tail',
  'clear',
  'whoami',
  'hostname',
  'date',
  'uname',
  'tree',
  'find',
  'grep',
  'wc',
  'sort',
  'uniq',
  'touch',
  'mkdir',
  'rmdir',
  'cp',
  'mv',
  'rm',
  'file',
  'which',
  'man',
  'xdg-open',
  'fastfetch',
  'neofetch',
  'git',
  'nano',
  'pwsh',
  'powershell',
]);

const MAN_PAGES: Record<string, string> = {
  ls: 'ls [-l] [-a] [-h] [-1] [FILE]... — list directory contents',
  cd: 'cd [DIR] — change the shell working directory (supports ~, .., -)',
  pwd: 'pwd — print name of current working directory',
  cat: 'cat [FILE]... — concatenate files and print on standard output',
  grep: 'grep [-i] [-n] [-v] [-r] [-c] PATTERN [FILE]... — print lines matching pattern',
  find: 'find [PATH] [-name PATTERN] [-type f|d] — search for files in a directory hierarchy',
  tree: 'tree [-a] [-L LEVEL] [DIR] — list contents of directories in a tree-like format',
  open: 'open FILE — open a sanitized portfolio screenshot in the image viewer',
  portfolio: formatPortfolioHelp(),
};

function getBashHelp(): string {
  return [
    `${ANSI.bold}${ANSI.blue}GNU bash (Virtual Portfolio Shell)${ANSI.reset}`,
    '',
    'Native Shell Built-ins & Utilities:',
    '  ls [-la|-lh] [path]   cd [dir|-|~]         pwd                   cat <file>',
    '  head / tail [-n N]    grep [-invrc] pat    find [dir] [-name]    tree [-a] [-L N]',
    '  wc [-lwc]             sort [-rnu]          uniq [-cd]            file <path>',
    '  touch / mkdir / rm    cp / mv / rmdir      echo / printf         clear / history',
    '  whoami / hostname     uname [-a] / date    which / type / man    nano <writable-file>',
    '  xdg-open <image>      fastfetch / neofetch git status|log        pwsh (switch shell)',
    '',
    'Pipes, chaining, and redirection (writable inside ~/workspace and /tmp):',
    '  cat about.txt | grep -i enterprise',
    '  echo "hello" > ~/workspace/note.txt && cat ~/workspace/note.txt',
    '',
    formatPortfolioHelp(),
  ].join('\n');
}

function resolveArgs(cmd: ParsedCommand, state: ShellState): string[] {
  const out: string[] = [];
  for (let i = 1; i < cmd.rawTokens.length; i++) {
    const expanded = expandToken(
      cmd.rawTokens[i],
      state.env,
      state.lastExitCode,
      'bash',
      state.vfs,
      state.cwd,
      true
    );
    out.push(...expanded);
  }
  return out;
}

function readTextFiles(
  paths: string[],
  stdin: string | undefined,
  state: ShellState,
  cmdName: string
): { contents: { path: string; text: string }[]; stderr: string; exitCode: number } {
  if (paths.length === 0) {
    return {
      contents: [{ path: '', text: stdin ?? '' }],
      stderr: '',
      exitCode: 0,
    };
  }
  const contents: { path: string; text: string }[] = [];
  const errors: string[] = [];
  let exitCode = 0;

  for (const p of paths) {
    const res = state.vfs.resolvePath(p, state.cwd);
    if (!res.node) {
      errors.push(`${cmdName}: ${p}: No such file or directory`);
      exitCode = 1;
    } else if (res.node.type === 'dir') {
      errors.push(`${cmdName}: ${p}: Is a directory`);
      exitCode = 1;
    } else if (res.node.type === 'image') {
      errors.push(`${cmdName}: ${p}: binary image/webp data (use 'open ${p}' to view)`);
      exitCode = 1;
    } else {
      contents.push({ path: p, text: res.node.content });
    }
  }
  return { contents, stderr: errors.join('\n'), exitCode };
}

export function executeBashCommand(
  cmd: ParsedCommand,
  state: ShellState,
  stdin: string | undefined,
  isPipedOutput: boolean
): CommandResult {
  const name = cmd.name;
  const args = resolveArgs(cmd, state);
  const colored = !isPipedOutput && !cmd.redirection;

  if (PORTFOLIO_ALIAS_COMMANDS.has(name)) {
    return runPortfolioCommand(name, args, state);
  }

  const uiRes = runUiUtilityCommand(name, args);
  if (uiRes) return uiRes;

  const extraRes = runExtraCommand(name, args, state);
  if (extraRes) return extraRes;

  switch (name) {
    case 'true':
      return { stdout: '', stderr: '', exitCode: 0 };
    case 'false':
      return { stdout: '', stderr: '', exitCode: 1 };
    case 'clear':
      return { stdout: '', stderr: '', exitCode: 0, actions: [{ type: 'clear' }] };
    case 'pwsh':
    case 'powershell':
      return {
        stdout: 'Switching tab to PowerShell...',
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'switch-shell', shell: 'powershell' }],
      };
    case 'whoami':
      return { stdout: 'zain', stderr: '', exitCode: 0 };
    case 'hostname':
      return { stdout: 'portfolio', stderr: '', exitCode: 0 };
    case 'pwd':
      return { stdout: state.cwd, stderr: '', exitCode: 0 };
    case 'date':
      return { stdout: new Date().toString(), stderr: '', exitCode: 0 };
    case 'env':
      return {
        stdout: Object.entries(state.env)
          .map(([k, v]) => `${k}=${v}`)
          .join('\n'),
        stderr: '',
        exitCode: 0,
      };
    case 'export': {
      for (const a of args) {
        const eq = a.indexOf('=');
        if (eq > 0) {
          state.env[a.slice(0, eq)] = a.slice(eq + 1);
        }
      }
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'uname': {
      const parsed = parseShortFlags(args, new Set(['a', 's', 'n', 'r', 'm']), 'uname');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      if (parsed.flags.has('a')) {
        return { stdout: 'Linux portfolio 6.8.0-virtual #1 SMP PREEMPT x86_64 GNU/Linux', stderr: '', exitCode: 0 };
      }
      if (parsed.flags.has('n')) return { stdout: 'portfolio', stderr: '', exitCode: 0 };
      if (parsed.flags.has('r')) return { stdout: '6.8.0-virtual', stderr: '', exitCode: 0 };
      if (parsed.flags.has('m')) return { stdout: 'x86_64', stderr: '', exitCode: 0 };
      return { stdout: 'Linux', stderr: '', exitCode: 0 };
    }
    case 'echo': {
      let interpretEscapes = false;
      let noNewline = false;
      let startIdx = 0;
      while (startIdx < args.length && /^-[ne]+$/.test(args[startIdx])) {
        if (args[startIdx].includes('e')) interpretEscapes = true;
        if (args[startIdx].includes('n')) noNewline = true;
        startIdx++;
      }
      let out = args.slice(startIdx).join(' ');
      if (interpretEscapes) {
        out = out.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
      }
      if (noNewline) {
        return { stdout: out, stderr: '', exitCode: 0 };
      }
      return { stdout: out, stderr: '', exitCode: 0 };
    }
    case 'printf': {
      if (args.length === 0) return { stdout: '', stderr: '', exitCode: 0 };
      let fmt = args[0]
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\\\/g, '\\');
      let argIdx = 1;
      fmt = fmt.replace(/%[sd]/g, (spec) => {
        const v = args[argIdx++] ?? '';
        return spec === '%d' ? String(Number(v) || 0) : v;
      });
      return { stdout: fmt.replace(/\n$/, ''), stderr: '', exitCode: 0 };
    }
    case 'history': {
      if (args.includes('-c')) {
        state.history.length = 0;
        return { stdout: '', stderr: '', exitCode: 0 };
      }
      return {
        stdout: state.history.map((h, idx) => `${String(idx + 1).padStart(5)}  ${h}`).join('\n'),
        stderr: '',
        exitCode: 0,
      };
    }
    case 'cd': {
      const target = args[0];
      if (!target || target === '~') {
        state.prevCwd = state.cwd;
        state.cwd = '/home/zain';
        state.env.PWD = state.cwd;
        return { stdout: '', stderr: '', exitCode: 0 };
      }
      if (target === '-') {
        const next = state.prevCwd || '/home/zain';
        state.prevCwd = state.cwd;
        state.cwd = next;
        state.env.PWD = state.cwd;
        return { stdout: next, stderr: '', exitCode: 0 };
      }
      const resolved = state.vfs.resolvePath(target, state.cwd);
      if (!resolved.node) {
        return { stdout: '', stderr: `bash: cd: ${target}: No such file or directory`, exitCode: 1 };
      }
      if (resolved.node.type !== 'dir') {
        return { stdout: '', stderr: `bash: cd: ${target}: Not a directory`, exitCode: 1 };
      }
      state.prevCwd = state.cwd;
      state.cwd = resolved.path;
      state.env.PWD = state.cwd;
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'ls': {
      const parsed = parseShortFlags(args, new Set(['l', 'a', 'h', '1']), 'ls');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      const showAll = parsed.flags.has('a');
      const longFmt = parsed.flags.has('l');
      const human = parsed.flags.has('h');
      const targets = parsed.positionals.length > 0 ? parsed.positionals : ['.'];

      const chunks: string[] = [];
      const errs: string[] = [];
      let code = 0;
      let dirListView: CommandResult['view'] | undefined;

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const norm = normalizePosixPath(t, state.cwd);
        const resolved = state.vfs.resolvePath(norm, '/');
        if (!resolved.node) {
          errs.push(`ls: cannot access '${t}': No such file or directory`);
          code = 2;
          continue;
        }
        if (resolved.node.type !== 'dir') {
          chunks.push(longFmt ? formatLongLine(resolved.node, human, colored) : formatNodeName(resolved.node, colored));
          continue;
        }
        const entries = Object.values(resolved.node.children)
          .filter((n) => showAll || !n.name.startsWith('.'))
          .sort((a, b) => a.name.localeCompare(b.name));

        if (targets.length === 1 && !longFmt && !isPipedOutput && !cmd.redirection) {
          dirListView = {
            kind: 'dir-list',
            cwd: state.cwd,
            targetPath: resolved.path,
            shell: 'bash',
            items: entries.map((e) => ({
              name: e.name,
              type: e.type,
              size: e.size,
              mode: e.mode,
              modifiedAt: e.modifiedAt,
              fullPath: resolved.path === '/' ? `/${e.name}` : `${resolved.path}/${e.name}`,
            })),
          };
        }

        const header = targets.length > 1 ? `${t}:\n` : '';
        if (longFmt) {
          chunks.push(header + entries.map((e) => formatLongLine(e, human, colored)).join('\n'));
        } else if (parsed.flags.has('1')) {
          chunks.push(header + entries.map((e) => formatNodeName(e, colored)).join('\n'));
        } else {
          chunks.push(header + entries.map((e) => formatNodeName(e, colored)).join('  '));
        }
      }
      return {
        stdout: chunks.filter(Boolean).join('\n\n'),
        stderr: errs.join('\n'),
        exitCode: code,
        view: code === 0 ? dirListView : undefined,
      };
    }
    case 'cat':
    case 'less':
    case 'more': {
      const parsed = parseShortFlags(args, new Set(['n']), name);
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      const readRes = readTextFiles(parsed.positionals, stdin, state, name);
      if (readRes.contents.length === 0 && readRes.stderr) {
        return { stdout: '', stderr: readRes.stderr, exitCode: readRes.exitCode };
      }
      let out = readRes.contents.map((c) => c.text.replace(/\n$/, '')).join('\n');
      if (parsed.flags.has('n')) {
        out = out
          .split('\n')
          .map((l, idx) => `${String(idx + 1).padStart(5)}  ${l}`)
          .join('\n');
      }
      return { stdout: out, stderr: readRes.stderr, exitCode: readRes.exitCode };
    }
    case 'head':
    case 'tail': {
      let count = 10;
      const files: string[] = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-n') {
          const val = Number(args[++i]);
          if (Number.isNaN(val) || val < 0) {
            return { stdout: '', stderr: `${name}: invalid number of lines`, exitCode: 1 };
          }
          count = val;
        } else if (/^-\d+$/.test(a)) {
          count = Number(a.slice(1));
        } else if (a.startsWith('-')) {
          return { stdout: '', stderr: `${name}: invalid option '${a}'`, exitCode: 2 };
        } else {
          files.push(a);
        }
      }
      const readRes = readTextFiles(files, stdin, state, name);
      if (readRes.contents.length === 0 && readRes.stderr) {
        return { stdout: '', stderr: readRes.stderr, exitCode: readRes.exitCode };
      }
      const chunks = readRes.contents.map((c) => {
        const lines = c.text.replace(/\n$/, '').split('\n');
        const sliced = name === 'head' ? lines.slice(0, count) : lines.slice(-count);
        return readRes.contents.length > 1 ? `==> ${c.path} <==\n${sliced.join('\n')}` : sliced.join('\n');
      });
      return { stdout: chunks.join('\n'), stderr: readRes.stderr, exitCode: readRes.exitCode };
    }
    case 'tree': {
      let showAll = false;
      let maxDepth = 10;
      let target = '.';
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-a') showAll = true;
        else if (a === '-L') {
          const lvl = Number(args[++i]);
          if (Number.isNaN(lvl) || lvl < 1) {
            return { stdout: '', stderr: 'tree: Invalid level, must be greater than 0.', exitCode: 1 };
          }
          maxDepth = lvl;
        } else if (a.startsWith('-')) {
          return { stdout: '', stderr: `tree: invalid argument '${a}'`, exitCode: 2 };
        } else {
          target = a;
        }
      }
      const norm = normalizePosixPath(target, state.cwd);
      const res = renderTree(state.vfs, norm, { showAll, maxDepth, colored });
      if (res.error) return { stdout: '', stderr: res.error, exitCode: 1 };
      return { stdout: res.output, stderr: '', exitCode: 0 };
    }
    case 'find': {
      let basePath = '.';
      let namePattern: string | undefined;
      let typeFilter: 'f' | 'd' | undefined;
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-name') {
          namePattern = args[++i];
        } else if (a === '-type') {
          const t = args[++i];
          if (t !== 'f' && t !== 'd') {
            return { stdout: '', stderr: `find: Unknown argument to -type: ${t}`, exitCode: 1 };
          }
          typeFilter = t;
        } else if (a.startsWith('-')) {
          return { stdout: '', stderr: `find: unknown predicate '${a}'`, exitCode: 1 };
        } else {
          basePath = a;
        }
      }
      const res = runFind(state.vfs, basePath, state.cwd, { namePattern, typeFilter });
      if (res.error) return { stdout: '', stderr: res.error, exitCode: 1 };
      return { stdout: res.output, stderr: '', exitCode: 0 };
    }
    case 'grep': {
      const parsed = parseShortFlags(args, new Set(['i', 'n', 'v', 'r', 'c']), 'grep');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      if (parsed.positionals.length === 0) {
        return { stdout: '', stderr: 'Usage: grep [OPTION]... PATTERN [FILE]...', exitCode: 2 };
      }
      const pattern = parsed.positionals[0];
      const files = parsed.positionals.slice(1);
      const opts = {
        ignoreCase: parsed.flags.has('i'),
        lineNumbers: parsed.flags.has('n'),
        invert: parsed.flags.has('v'),
        countOnly: parsed.flags.has('c'),
      };

      if (files.length === 0) {
        if (stdin === undefined) {
          return { stdout: '', stderr: 'grep: missing file operand', exitCode: 2 };
        }
        const out = runGrepOnText(stripAnsi(stdin), pattern, opts);
        return { stdout: out.join('\n'), stderr: '', exitCode: out.length > 0 ? 0 : 1 };
      }

      const outLines: string[] = [];
      const errLines: string[] = [];
      let hadError = false;
      const collectTargets: { path: string; node: VfsNode }[] = [];

      for (const f of files) {
        const resolved = state.vfs.resolvePath(f, state.cwd);
        if (!resolved.node) {
          errLines.push(`grep: ${f}: No such file or directory`);
          hadError = true;
          continue;
        }
        if (resolved.node.type === 'dir') {
          if (!parsed.flags.has('r')) {
            errLines.push(`grep: ${f}: Is a directory`);
            hadError = true;
            continue;
          }
          const walk = (n: VfsNode, p: string) => {
            if (n.type === 'file') collectTargets.push({ path: p, node: n });
            else if (n.type === 'dir') {
              for (const ch of Object.values(n.children)) {
                walk(ch, `${p.replace(/\/+$/, '')}/${ch.name}`);
              }
            }
          };
          walk(resolved.node, f);
        } else if (resolved.node.type === 'file') {
          collectTargets.push({ path: f, node: resolved.node });
        }
      }

      const showPrefix = collectTargets.length > 1 || parsed.flags.has('r');
      for (const item of collectTargets) {
        if (item.node.type === 'file') {
          outLines.push(
            ...runGrepOnText(item.node.content, pattern, {
              ...opts,
              prefix: showPrefix ? item.path : undefined,
            })
          );
        }
      }

      return {
        stdout: outLines.join('\n'),
        stderr: errLines.join('\n'),
        exitCode: hadError ? 2 : outLines.length > 0 ? 0 : 1,
      };
    }
    case 'wc': {
      const parsed = parseShortFlags(args, new Set(['l', 'w', 'c']), 'wc');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      const showAll = parsed.flags.size === 0;
      const readRes = readTextFiles(parsed.positionals, stdin, state, 'wc');
      if (readRes.contents.length === 0 && readRes.stderr) {
        return { stdout: '', stderr: readRes.stderr, exitCode: readRes.exitCode };
      }

      const lines: string[] = [];
      let totL = 0;
      let totW = 0;
      let totC = 0;
      for (const item of readRes.contents) {
        const clean = stripAnsi(item.text);
        const lCount = clean === '' ? 0 : clean.replace(/\n$/, '').split('\n').length;
        const wCount = clean.trim() ? clean.trim().split(/\s+/).length : 0;
        const cCount = new TextEncoder().encode(clean).length;
        totL += lCount;
        totW += wCount;
        totC += cCount;
        const cols: string[] = [];
        if (showAll || parsed.flags.has('l')) cols.push(String(lCount).padStart(4));
        if (showAll || parsed.flags.has('w')) cols.push(String(wCount).padStart(4));
        if (showAll || parsed.flags.has('c')) cols.push(String(cCount).padStart(4));
        lines.push(`${cols.join(' ')}${item.path ? ' ' + item.path : ''}`.trimStart());
      }
      if (readRes.contents.length > 1) {
        const cols: string[] = [];
        if (showAll || parsed.flags.has('l')) cols.push(String(totL).padStart(4));
        if (showAll || parsed.flags.has('w')) cols.push(String(totW).padStart(4));
        if (showAll || parsed.flags.has('c')) cols.push(String(totC).padStart(4));
        lines.push(`${cols.join(' ')} total`.trimStart());
      }
      return { stdout: lines.join('\n'), stderr: readRes.stderr, exitCode: readRes.exitCode };
    }
    case 'sort': {
      const parsed = parseShortFlags(args, new Set(['r', 'n', 'u']), 'sort');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      const readRes = readTextFiles(parsed.positionals, stdin, state, 'sort');
      if (readRes.contents.length === 0 && readRes.stderr) {
        return { stdout: '', stderr: readRes.stderr, exitCode: readRes.exitCode };
      }
      let lines = readRes.contents
        .map((c) => stripAnsi(c.text).replace(/\n$/, ''))
        .join('\n')
        .split('\n');
      if (parsed.flags.has('u')) {
        lines = Array.from(new Set(lines));
      }
      lines.sort((a, b) => {
        if (parsed.flags.has('n')) {
          return (Number.parseFloat(a) || 0) - (Number.parseFloat(b) || 0);
        }
        return a.localeCompare(b);
      });
      if (parsed.flags.has('r')) lines.reverse();
      return { stdout: lines.join('\n'), stderr: readRes.stderr, exitCode: readRes.exitCode };
    }
    case 'uniq': {
      const parsed = parseShortFlags(args, new Set(['c', 'd']), 'uniq');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      const readRes = readTextFiles(parsed.positionals, stdin, state, 'uniq');
      if (readRes.contents.length === 0 && readRes.stderr) {
        return { stdout: '', stderr: readRes.stderr, exitCode: readRes.exitCode };
      }
      const lines = readRes.contents
        .map((c) => stripAnsi(c.text).replace(/\n$/, ''))
        .join('\n')
        .split('\n');
      const grouped: { line: string; count: number }[] = [];
      for (const l of lines) {
        const last = grouped[grouped.length - 1];
        if (last && last.line === l) last.count++;
        else grouped.push({ line: l, count: 1 });
      }
      const filtered = parsed.flags.has('d') ? grouped.filter((g) => g.count > 1) : grouped;
      const out = filtered.map((g) =>
        parsed.flags.has('c') ? `${String(g.count).padStart(4)} ${g.line}` : g.line
      );
      return { stdout: out.join('\n'), stderr: readRes.stderr, exitCode: readRes.exitCode };
    }
    case 'touch': {
      if (args.length === 0) return { stdout: '', stderr: 'touch: missing file operand', exitCode: 1 };
      const errs: string[] = [];
      let code = 0;
      for (const f of args) {
        const res = state.vfs.touch(f, state.cwd);
        if (!res.ok) {
          errs.push(`touch: cannot touch '${f}': ${res.error}`);
          code = 1;
        }
      }
      return { stdout: '', stderr: errs.join('\n'), exitCode: code };
    }
    case 'mkdir': {
      const parsed = parseShortFlags(args, new Set(['p']), 'mkdir');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      if (parsed.positionals.length === 0) {
        return { stdout: '', stderr: 'mkdir: missing operand', exitCode: 1 };
      }
      const errs: string[] = [];
      let code = 0;
      for (const d of parsed.positionals) {
        const res = state.vfs.mkdir(d, state.cwd, { recursive: parsed.flags.has('p') });
        if (!res.ok) {
          errs.push(`mkdir: cannot create directory '${d}': ${res.error}`);
          code = 1;
        }
      }
      return { stdout: '', stderr: errs.join('\n'), exitCode: code };
    }
    case 'rmdir': {
      if (args.length === 0) return { stdout: '', stderr: 'rmdir: missing operand', exitCode: 1 };
      const errs: string[] = [];
      let code = 0;
      for (const d of args) {
        const res = state.vfs.rmdir(d, state.cwd);
        if (!res.ok) {
          errs.push(`rmdir: failed to remove '${d}': ${res.error}`);
          code = 1;
        }
      }
      return { stdout: '', stderr: errs.join('\n'), exitCode: code };
    }
    case 'cp': {
      const parsed = parseShortFlags(args, new Set(['r', 'R']), 'cp');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      if (parsed.positionals.length < 2) {
        return { stdout: '', stderr: 'cp: missing destination file operand', exitCode: 1 };
      }
      const [src, dest] = parsed.positionals;
      const res = state.vfs.copy(src, dest, state.cwd, {
        recursive: parsed.flags.has('r') || parsed.flags.has('R'),
      });
      if (!res.ok) return { stdout: '', stderr: `cp: ${res.error}`, exitCode: 1 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'mv': {
      if (args.length < 2) {
        return { stdout: '', stderr: 'mv: missing destination file operand', exitCode: 1 };
      }
      const [src, dest] = args;
      const res = state.vfs.move(src, dest, state.cwd);
      if (!res.ok) return { stdout: '', stderr: `mv: ${res.error}`, exitCode: 1 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'rm': {
      const parsed = parseShortFlags(args, new Set(['r', 'R', 'f']), 'rm');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 2 };
      if (parsed.positionals.length === 0) {
        return { stdout: '', stderr: 'rm: missing operand', exitCode: 1 };
      }
      const errs: string[] = [];
      let code = 0;
      let triggeredRootJoke = false;
      for (const t of parsed.positionals) {
        if ((parsed.flags.has('r') || parsed.flags.has('R')) && (t === '/' || t === '/*')) {
          triggeredRootJoke = true;
          errs.push("rm: nice try — portfolio root '/' is mounted read-only. Experiment safely inside ~/workspace.");
          code = 1;
          continue;
        }
        const res = state.vfs.remove(t, state.cwd, {
          recursive: parsed.flags.has('r') || parsed.flags.has('R'),
          force: parsed.flags.has('f'),
        });
        if (!res.ok) {
          errs.push(`rm: cannot remove '${t}': ${res.error}`);
          code = 1;
        }
      }
      return {
        stdout: '',
        stderr: errs.join('\n'),
        exitCode: code,
        actions: triggeredRootJoke ? [{ type: 'shake' }] : undefined,
      };
    }
    case 'file': {
      if (args.length === 0) return { stdout: '', stderr: 'file: missing file operand', exitCode: 1 };
      const lines: string[] = [];
      let code = 0;
      for (const f of args) {
        const res = state.vfs.resolvePath(f, state.cwd);
        if (!res.node) {
          lines.push(`${f}: cannot open (No such file or directory)`);
          code = 1;
        } else if (res.node.type === 'dir') {
          lines.push(`${f}: directory`);
        } else if (res.node.type === 'image') {
          lines.push(`${f}: Web/P image data (${res.node.mimeType}, sanitized portfolio asset)`);
        } else if (res.node.name.endsWith('.md')) {
          lines.push(`${f}: UTF-8 Unicode Markdown text`);
        } else {
          lines.push(`${f}: ASCII/UTF-8 text`);
        }
      }
      return { stdout: lines.join('\n'), stderr: '', exitCode: code };
    }
    case 'which':
    case 'type': {
      if (args.length === 0) return { stdout: '', stderr: '', exitCode: 1 };
      const lines: string[] = [];
      let code = 0;
      for (const target of args) {
        if (BASH_BUILTINS.has(target)) {
          lines.push(name === 'type' ? `${target} is a shell builtin` : `/usr/bin/${target}`);
        } else if (BASH_UTILITIES.has(target)) {
          lines.push(name === 'type' ? `${target} is /usr/bin/${target}` : `/usr/bin/${target}`);
        } else if (PORTFOLIO_ALIAS_COMMANDS.has(target)) {
          lines.push(
            name === 'type'
              ? `${target} is a portfolio utility (/usr/local/bin/portfolio)`
              : `/usr/local/bin/${target}`
          );
        } else {
          lines.push(name === 'type' ? `bash: type: ${target}: not found` : `${target} not found`);
          code = 1;
        }
      }
      return { stdout: lines.join('\n'), stderr: '', exitCode: code };
    }
    case 'help':
      return { stdout: getBashHelp(), stderr: '', exitCode: 0, view: { kind: 'help', shell: 'bash' } };
    case 'man': {
      if (!args[0]) return { stdout: '', stderr: 'What manual page do you want?', exitCode: 1 };
      const entry = MAN_PAGES[args[0]];
      if (!entry) return { stdout: '', stderr: `No manual entry for ${args[0]}`, exitCode: 16 };
      return { stdout: entry, stderr: '', exitCode: 0 };
    }
    case 'xdg-open': {
      if (!args[0]) return { stdout: '', stderr: 'xdg-open: missing file or URL', exitCode: 1 };
      return openPathOrImage(args[0], state.vfs, state.cwd, false);
    }
    case 'fastfetch':
    case 'neofetch':
      return {
        stdout: formatSystemInfo('bash'),
        stderr: '',
        exitCode: 0,
        view: { kind: 'fastfetch', shell: 'bash' },
      };
    case 'git':
      return runSimulatedGit(args);
    case 'nano': {
      if (!args[0]) return { stdout: '', stderr: 'nano: missing file path', exitCode: 1 };
      const resolved = state.vfs.resolvePath(args[0], state.cwd);
      if (resolved.node) {
        if (resolved.node.type !== 'file') {
          return { stdout: '', stderr: `nano: ${args[0]}: Not a text file`, exitCode: 1 };
        }
        if (resolved.node.readOnly) {
          return {
            stdout: '',
            stderr: `nano: ${args[0]}: Read-only portfolio file. Editable files live in ~/workspace or /tmp.`,
            exitCode: 1,
          };
        }
        return {
          stdout: `Opening ${resolved.path} in nano...`,
          stderr: '',
          exitCode: 0,
          actions: [{ type: 'open-editor', filePath: resolved.path, initialContent: resolved.node.content }],
        };
      }
      const touchRes = state.vfs.touch(args[0], state.cwd);
      if (!touchRes.ok) {
        return { stdout: '', stderr: `nano: ${args[0]}: ${touchRes.error}`, exitCode: 1 };
      }
      const created = state.vfs.resolvePath(args[0], state.cwd);
      return {
        stdout: `Creating ${created.path} in nano...`,
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'open-editor', filePath: created.path, initialContent: '' }],
      };
    }
    default: {
      const suggestion = suggestClosestCommand(name);
      const hint = suggestion
        ? `\n${ANSI.muted}Did you mean: ${ANSI.blue}${suggestion}${ANSI.muted} ? (Press Ctrl+K or type 'help' for commands)${ANSI.reset}`
        : `\n${ANSI.muted}Tip: type 'help' or press Ctrl+K to browse available commands.${ANSI.reset}`;
      return {
        stdout: '',
        stderr: `bash: ${name}: command not found${hint}`,
        exitCode: 127,
      };
    }
  }
}
