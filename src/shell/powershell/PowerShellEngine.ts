import type { VfsNode } from '../../filesystem/Permissions';
import { normalizeWindowsPath, posixToWindowsPath } from '../../filesystem/PathResolver';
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
import type { CommandResult, PsObject, ShellState } from '../types';

const PS_ALIASES: Record<string, string> = {
  ls: 'get-childitem',
  dir: 'get-childitem',
  gci: 'get-childitem',
  cd: 'set-location',
  sl: 'set-location',
  chdir: 'set-location',
  pwd: 'get-location',
  gl: 'get-location',
  cat: 'get-content',
  gc: 'get-content',
  type: 'get-content',
  cls: 'clear-host',
  clear: 'clear-host',
  echo: 'write-output',
  write: 'write-output',
  ni: 'new-item',
  cp: 'copy-item',
  cpi: 'copy-item',
  copy: 'copy-item',
  mv: 'move-item',
  mi: 'move-item',
  move: 'move-item',
  rm: 'remove-item',
  ri: 'remove-item',
  del: 'remove-item',
  erase: 'remove-item',
  sls: 'select-string',
  where: 'where-object',
  '?': 'where-object',
  sort: 'sort-object',
  measure: 'measure-object',
  ii: 'invoke-item',
  h: 'get-history',
  history: 'get-history',
  help: 'get-help',
  md: 'mkdir',
};

interface PsParsedArgs {
  params: Record<string, string | boolean>;
  positionals: string[];
}

function parsePsArgs(
  rawArgs: string[],
  switchParams: Set<string>,
  valueParams: Set<string>,
  cmdletName: string
): { parsed?: PsParsedArgs; error?: string } {
  const params: Record<string, string | boolean> = {};
  const positionals: string[] = [];

  for (let i = 0; i < rawArgs.length; i++) {
    const a = rawArgs[i];
    if (a.startsWith('-') && a.length > 1) {
      const pname = a.slice(1).toLowerCase();
      if (switchParams.has(pname)) {
        params[pname] = true;
      } else if (valueParams.has(pname)) {
        if (i + 1 >= rawArgs.length) {
          return {
            error: `${cmdletName} : Missing an argument for parameter '${a.slice(1)}'.`,
          };
        }
        params[pname] = rawArgs[++i];
      } else {
        return {
          error: `${cmdletName} : A parameter cannot be found that matches parameter name '${a.slice(1)}'.`,
        };
      }
    } else {
      positionals.push(a);
    }
  }
  return { parsed: { params, positionals } };
}

function resolveArgs(cmd: ParsedCommand, state: ShellState): string[] {
  const out: string[] = [];
  for (let i = 1; i < cmd.rawTokens.length; i++) {
    const expanded = expandToken(
      cmd.rawTokens[i],
      state.env,
      state.lastExitCode,
      'powershell',
      state.vfs,
      state.cwd,
      true
    );
    out.push(...expanded);
  }
  return out;
}

function nodeToPsObject(node: VfsNode, parentPosix: string): PsObject {
  const mode = node.type === 'dir' ? 'd-----' : node.readOnly ? '-ar---' : '-a----';
  const fullPosix = parentPosix === '/' ? `/${node.name}` : `${parentPosix}/${node.name}`;
  return {
    Mode: mode,
    LastWriteTime: node.modifiedAt,
    Length: node.type === 'dir' ? '' : node.size,
    Name: node.name,
    Type: node.type === 'dir' ? 'Directory' : 'File',
    FullName: posixToWindowsPath(fullPosix),
  };
}

function formatPsTable(objects: PsObject[], columns?: string[]): string {
  if (objects.length === 0) return '';
  const keys = columns ?? Object.keys(objects[0]).filter((k) => k !== 'FullName' && k !== 'Type');
  const widths = keys.map((k) =>
    Math.max(k.length, ...objects.map((o) => String(o[k] ?? '').length))
  );
  const header = keys.map((k, idx) => k.padEnd(widths[idx])).join('  ');
  const sep = keys.map((_, idx) => '-'.repeat(widths[idx])).join('  ');
  const rows = objects.map((o) =>
    keys
      .map((k, idx) => {
        const val = String(o[k] ?? '');
        return k === 'Length' ? val.padStart(widths[idx]) : val.padEnd(widths[idx]);
      })
      .join('  ')
  );
  return `\n${header}\n${sep}\n${rows.join('\n')}\n`;
}

function psWildcardToRegex(pattern: string): RegExp {
  const esc = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${esc}$`, 'i');
}

function getPsHelp(): string {
  return [
    `${ANSI.bold}${ANSI.blue}PowerShell (Virtual Portfolio Environment)${ANSI.reset}`,
    '',
    'Supported Cmdlets & Aliases:',
    '  Get-ChildItem (ls, dir)      Set-Location (cd)          Get-Location (pwd)',
    '  Get-Content (cat, gc)        Clear-Host (cls)           Write-Output (echo)',
    '  New-Item (ni)                Copy-Item (cp)             Move-Item (mv)',
    '  Remove-Item (rm)             Test-Path                  Invoke-Item (ii, open)',
    '  Select-String (sls)          Where-Object (where)       Sort-Object (sort)',
    '  Measure-Object (measure)     Get-History (h)            Get-Date',
    '  Get-Help (help)              fastfetch / neofetch       bash (switch to Bash)',
    '',
    'Object Pipeline Examples:',
    '  Get-ChildItem | Where-Object Name -like "*.md" | Sort-Object Name -Descending',
    '  Get-Content .\\about.txt | Select-String "Enterprise"',
    '  Get-ChildItem | Measure-Object',
    '',
    formatPortfolioHelp(),
  ].join('\n');
}

export function executePowerShellCommand(
  cmd: ParsedCommand,
  state: ShellState,
  stdin: string | undefined,
  stdinObjects: PsObject[] | undefined
): CommandResult {
  const rawName = cmd.name.toLowerCase();
  const canonical = PS_ALIASES[rawName] ?? rawName;
  const args = resolveArgs(cmd, state);

  if (PORTFOLIO_ALIAS_COMMANDS.has(canonical)) {
    return runPortfolioCommand(canonical, args, state);
  }

  const uiRes = runUiUtilityCommand(canonical, args);
  if (uiRes) return uiRes;

  const extraRes = runExtraCommand(canonical, args, state);
  if (extraRes) return extraRes;

  switch (canonical) {
    case 'bash':
      return {
        stdout: 'Switching tab to Bash...',
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'switch-shell', shell: 'bash' }],
      };
    case 'whoami':
      return { stdout: 'portfolio\\zain', stderr: '', exitCode: 0 };
    case 'hostname':
      return { stdout: 'portfolio', stderr: '', exitCode: 0 };
    case 'mkdir': {
      const parsed = parsePsArgs(args, new Set(['force']), new Set(['path', 'name']), 'mkdir');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target =
        (parsed.parsed!.params.path as string) ??
        (parsed.parsed!.params.name as string) ??
        parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'mkdir : Missing directory name (e.g. mkdir .\\workspace\\demo).', exitCode: 1 };
      }
      const res = state.vfs.mkdir(target, state.cwd, { recursive: true, caseInsensitive: true });
      if (!res.ok) return { stdout: '', stderr: `mkdir : ${res.error}`, exitCode: 1 };
      const created = state.vfs.resolvePath(target, state.cwd, true);
      const obj = created.node
        ? [
            nodeToPsObject(
              created.node,
              normalizeWindowsPath(target, state.cwd).split('/').slice(0, -1).join('/') || '/'
            ),
          ]
        : [];
      return { stdout: formatPsTable(obj), stderr: '', exitCode: 0, objects: obj };
    }
    case 'nano': {
      const target = args[0];
      if (!target) return { stdout: '', stderr: 'nano : Missing file path (e.g. nano .\\workspace\\notes.txt).', exitCode: 1 };
      const resolved = state.vfs.resolvePath(target, state.cwd, true);
      if (resolved.node) {
        if (resolved.node.type !== 'file') {
          return { stdout: '', stderr: `nano : '${target}' is not a text file.`, exitCode: 1 };
        }
        if (resolved.node.readOnly) {
          return {
            stdout: '',
            stderr: `nano : '${target}' is read-only. Editable files live in .\\workspace or C:\\tmp.`,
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
      const touchRes = state.vfs.touch(target, state.cwd, true);
      if (!touchRes.ok) return { stdout: '', stderr: `nano : ${touchRes.error}`, exitCode: 1 };
      const created = state.vfs.resolvePath(target, state.cwd, true);
      return {
        stdout: `Creating ${created.path} in nano...`,
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'open-editor', filePath: created.path, initialContent: '' }],
      };
    }
    case 'clear-host':
      return { stdout: '', stderr: '', exitCode: 0, actions: [{ type: 'clear' }] };
    case 'fastfetch':
    case 'neofetch':
      return {
        stdout: formatSystemInfo('powershell'),
        stderr: '',
        exitCode: 0,
        view: { kind: 'fastfetch', shell: 'powershell' },
      };
    case 'git':
      return runSimulatedGit(args);
    case 'get-location':
      return {
        stdout: `\nPath\n----\n${posixToWindowsPath(state.cwd)}\n`,
        stderr: '',
        exitCode: 0,
      };
    case 'get-date': {
      const parsed = parsePsArgs(args, new Set(), new Set(['format']), 'Get-Date');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const now = new Date();
      if (parsed.parsed?.params.format === 'yyyy-MM-dd') {
        return { stdout: now.toISOString().slice(0, 10), stderr: '', exitCode: 0 };
      }
      return { stdout: now.toString(), stderr: '', exitCode: 0 };
    }
    case 'get-history':
      return {
        stdout: state.history
          .map((h, i) => `${String(i + 1).padStart(4)} ${h}`)
          .join('\n'),
        stderr: '',
        exitCode: 0,
      };
    case 'get-help':
      return {
        stdout: getPsHelp(),
        stderr: '',
        exitCode: 0,
        view: { kind: 'help', shell: 'powershell' },
      };
    case 'write-output':
      return { stdout: args.join(' '), stderr: '', exitCode: 0 };
    case 'set-location': {
      const parsed = parsePsArgs(args, new Set(), new Set(['path']), 'Set-Location');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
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
        return { stdout: '', stderr: '', exitCode: 0 };
      }
      const resolved = state.vfs.resolvePath(target, state.cwd, true);
      if (!resolved.node) {
        return {
          stdout: '',
          stderr: `Set-Location : Cannot find path '${target}' because it does not exist.`,
          exitCode: 1,
        };
      }
      if (resolved.node.type !== 'dir') {
        return {
          stdout: '',
          stderr: `Set-Location : Cannot find path '${target}' because it is not a directory.`,
          exitCode: 1,
        };
      }
      state.prevCwd = state.cwd;
      state.cwd = resolved.path;
      state.env.PWD = state.cwd;
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'get-childitem': {
      const parsed = parsePsArgs(
        args,
        new Set(['force', 'recurse', 'name']),
        new Set(['path', 'filter']),
        'Get-ChildItem'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0] ?? '.';
      const showHidden = Boolean(parsed.parsed!.params.force);
      const filterPat = parsed.parsed!.params.filter as string | undefined;
      const filterRe = filterPat ? psWildcardToRegex(filterPat) : null;

      const resolved = state.vfs.resolvePath(target, state.cwd, true);
      if (!resolved.node) {
        return {
          stdout: '',
          stderr: `Get-ChildItem : Cannot find path '${target}' because it does not exist.`,
          exitCode: 1,
        };
      }

      let objects: PsObject[] = [];
      if (resolved.node.type !== 'dir') {
        objects = [nodeToPsObject(resolved.node, resolved.path.split('/').slice(0, -1).join('/') || '/')];
      } else {
        const entries = Object.values(resolved.node.children)
          .filter((n) => showHidden || !n.name.startsWith('.'))
          .filter((n) => !filterRe || filterRe.test(n.name))
          .sort((a, b) => a.name.localeCompare(b.name));
        objects = entries.map((n) => nodeToPsObject(n, resolved.path));
      }

      if (parsed.parsed!.params.name) {
        return {
          stdout: objects.map((o) => String(o.Name)).join('\n'),
          stderr: '',
          exitCode: 0,
          objects,
        };
      }

      const dirHeader = `\n    Directory: ${posixToWindowsPath(resolved.path)}\n`;
      const dirView: CommandResult['view'] | undefined =
        resolved.node.type === 'dir'
          ? {
              kind: 'dir-list',
              cwd: state.cwd,
              targetPath: resolved.path,
              shell: 'powershell',
              items: Object.values(resolved.node.children)
                .filter((n) => showHidden || !n.name.startsWith('.'))
                .filter((n) => !filterRe || filterRe.test(n.name))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((e) => ({
                  name: e.name,
                  type: e.type,
                  size: e.size,
                  mode: e.mode,
                  modifiedAt: e.modifiedAt,
                  fullPath: resolved.path === '/' ? `/${e.name}` : `${resolved.path}/${e.name}`,
                })),
            }
          : undefined;
      return {
        stdout: objects.length > 0 ? dirHeader + formatPsTable(objects) : '',
        stderr: '',
        exitCode: 0,
        objects,
        view: dirView,
      };
    }
    case 'get-content': {
      const parsed = parsePsArgs(
        args,
        new Set(),
        new Set(['path', 'totalcount', 'tail']),
        'Get-Content'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'Get-Content : Missing -Path argument.', exitCode: 1 };
      }
      const resolved = state.vfs.resolvePath(target, state.cwd, true);
      if (!resolved.node) {
        return {
          stdout: '',
          stderr: `Get-Content : Cannot find path '${target}' because it does not exist.`,
          exitCode: 1,
        };
      }
      if (resolved.node.type === 'dir') {
        return {
          stdout: '',
          stderr: `Get-Content : Access to the path '${target}' is denied (directory).`,
          exitCode: 1,
        };
      }
      if (resolved.node.type === 'image') {
        return {
          stdout: '',
          stderr: `Get-Content : '${target}' is a binary image. Use 'Invoke-Item ${target}' to view.`,
          exitCode: 1,
        };
      }
      let lines = resolved.node.content.replace(/\n$/, '').split('\n');
      if (parsed.parsed!.params.totalcount !== undefined) {
        const n = Number(parsed.parsed!.params.totalcount);
        lines = lines.slice(0, Number.isNaN(n) ? 10 : n);
      } else if (parsed.parsed!.params.tail !== undefined) {
        const n = Number(parsed.parsed!.params.tail);
        lines = lines.slice(-(Number.isNaN(n) ? 10 : n));
      }
      return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
    }
    case 'test-path': {
      const parsed = parsePsArgs(args, new Set(), new Set(['path', 'pathtype']), 'Test-Path');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'Test-Path : Missing -Path argument.', exitCode: 1 };
      }
      const resolved = state.vfs.resolvePath(target, state.cwd, true);
      const pathType = (parsed.parsed!.params.pathtype as string | undefined)?.toLowerCase();
      let exists = Boolean(resolved.node);
      if (exists && pathType === 'container') exists = resolved.node!.type === 'dir';
      if (exists && pathType === 'leaf') exists = resolved.node!.type !== 'dir';
      return { stdout: exists ? 'True' : 'False', stderr: '', exitCode: 0 };
    }
    case 'new-item': {
      const parsed = parsePsArgs(
        args,
        new Set(['force']),
        new Set(['path', 'itemtype', 'value']),
        'New-Item'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'New-Item : Missing -Path argument.', exitCode: 1 };
      }
      const itemType = ((parsed.parsed!.params.itemtype as string) ?? 'file').toLowerCase();
      const val = (parsed.parsed!.params.value as string) ?? '';

      if (itemType === 'directory' || itemType === 'dir') {
        const res = state.vfs.mkdir(target, state.cwd, {
          recursive: Boolean(parsed.parsed!.params.force),
          caseInsensitive: true,
        });
        if (!res.ok) {
          return { stdout: '', stderr: `New-Item : ${res.error}`, exitCode: 1 };
        }
      } else {
        const res = state.vfs.writeFile(target, state.cwd, val, { caseInsensitive: true });
        if (!res.ok) {
          return { stdout: '', stderr: `New-Item : ${res.error}`, exitCode: 1 };
        }
      }
      const created = state.vfs.resolvePath(target, state.cwd, true);
      const obj = created.node
        ? [nodeToPsObject(created.node, normalizeWindowsPath(target, state.cwd).split('/').slice(0, -1).join('/') || '/')]
        : [];
      return { stdout: formatPsTable(obj), stderr: '', exitCode: 0, objects: obj };
    }
    case 'copy-item': {
      const parsed = parsePsArgs(
        args,
        new Set(['recurse', 'force']),
        new Set(['path', 'destination']),
        'Copy-Item'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const src = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      const dest =
        (parsed.parsed!.params.destination as string) ?? parsed.parsed!.positionals[1];
      if (!src || !dest) {
        return { stdout: '', stderr: 'Copy-Item : Missing -Path or -Destination.', exitCode: 1 };
      }
      const res = state.vfs.copy(src, dest, state.cwd, {
        recursive: Boolean(parsed.parsed!.params.recurse),
        caseInsensitive: true,
      });
      if (!res.ok) return { stdout: '', stderr: `Copy-Item : ${res.error}`, exitCode: 1 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'move-item': {
      const parsed = parsePsArgs(args, new Set(['force']), new Set(['path', 'destination']), 'Move-Item');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const src = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      const dest =
        (parsed.parsed!.params.destination as string) ?? parsed.parsed!.positionals[1];
      if (!src || !dest) {
        return { stdout: '', stderr: 'Move-Item : Missing -Path or -Destination.', exitCode: 1 };
      }
      const res = state.vfs.move(src, dest, state.cwd, true);
      if (!res.ok) return { stdout: '', stderr: `Move-Item : ${res.error}`, exitCode: 1 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'remove-item': {
      const parsed = parsePsArgs(args, new Set(['recurse', 'force']), new Set(['path']), 'Remove-Item');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'Remove-Item : Missing -Path argument.', exitCode: 1 };
      }
      const res = state.vfs.remove(target, state.cwd, {
        recursive: Boolean(parsed.parsed!.params.recurse),
        force: Boolean(parsed.parsed!.params.force),
        caseInsensitive: true,
      });
      if (!res.ok) return { stdout: '', stderr: `Remove-Item : ${res.error}`, exitCode: 1 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }
    case 'select-string': {
      const parsed = parsePsArgs(
        args,
        new Set(['casesensitive', 'notmatch']),
        new Set(['pattern', 'path']),
        'Select-String'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const pattern = (parsed.parsed!.params.pattern as string) ?? parsed.parsed!.positionals[0];
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[1];
      if (!pattern) {
        return { stdout: '', stderr: 'Select-String : Missing -Pattern argument.', exitCode: 1 };
      }
      const caseSens = Boolean(parsed.parsed!.params.casesensitive);
      const invert = Boolean(parsed.parsed!.params.notmatch);
      const re = new RegExp(
        pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        caseSens ? '' : 'i'
      );

      let text = stripAnsi(stdin ?? '');
      let label = '';
      if (target) {
        const res = state.vfs.resolvePath(target, state.cwd, true);
        if (!res.node || res.node.type !== 'file') {
          return { stdout: '', stderr: `Select-String : Cannot find file '${target}'.`, exitCode: 1 };
        }
        text = res.node.content;
        label = `${res.node.name}:`;
      }

      const lines = text.replace(/\n$/, '').split('\n');
      const hits: string[] = [];
      lines.forEach((line, idx) => {
        const matched = re.test(line);
        if ((matched && !invert) || (!matched && invert)) {
          hits.push(`${label}${idx + 1}:${line}`);
        }
      });
      return { stdout: hits.join('\n'), stderr: '', exitCode: 0 };
    }
    case 'where-object': {
      if (!stdinObjects) {
        const lines = stripAnsi(stdin ?? '').split('\n').filter(Boolean);
        const pat = args[0] ?? '';
        const filtered = pat ? lines.filter((l) => l.toLowerCase().includes(pat.toLowerCase())) : lines;
        return { stdout: filtered.join('\n'), stderr: '', exitCode: 0 };
      }
      // Supports: Where-Object Property -like|-eq|-ne|-match Value
      const prop = args[0];
      const op = (args[1] ?? '').toLowerCase();
      const val = args[2] ?? '';
      if (!prop || !op) {
        return {
          stdout: '',
          stderr: 'Where-Object : Specify property and comparison operator (e.g. Where-Object Name -like "*.md").',
          exitCode: 1,
        };
      }
      const filtered = stdinObjects.filter((obj) => {
        const key = Object.keys(obj).find((k) => k.toLowerCase() === prop.toLowerCase());
        const field = key ? String(obj[key]) : '';
        switch (op) {
          case '-like':
            return psWildcardToRegex(val).test(field);
          case '-eq':
            return field.toLowerCase() === val.toLowerCase();
          case '-ne':
            return field.toLowerCase() !== val.toLowerCase();
          case '-match':
            return new RegExp(val, 'i').test(field);
          case '-gt':
            return Number(field) > Number(val);
          case '-lt':
            return Number(field) < Number(val);
          default:
            return false;
        }
      });
      return {
        stdout: filtered.length > 0 ? formatPsTable(filtered) : '',
        stderr: '',
        exitCode: 0,
        objects: filtered,
      };
    }
    case 'sort-object': {
      const parsed = parsePsArgs(
        args,
        new Set(['descending', 'unique']),
        new Set(['property']),
        'Sort-Object'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const desc = Boolean(parsed.parsed!.params.descending);
      const prop = (parsed.parsed!.params.property as string) ?? parsed.parsed!.positionals[0];

      if (stdinObjects) {
        const sorted = [...stdinObjects].sort((a, b) => {
          const key = prop
            ? Object.keys(a).find((k) => k.toLowerCase() === prop.toLowerCase()) ?? 'Name'
            : 'Name';
          const cmp = String(a[key] ?? '').localeCompare(String(b[key] ?? ''));
          return desc ? -cmp : cmp;
        });
        return {
          stdout: sorted.length > 0 ? formatPsTable(sorted) : '',
          stderr: '',
          exitCode: 0,
          objects: sorted,
        };
      }

      let lines = stripAnsi(stdin ?? '').replace(/\n$/, '').split('\n');
      if (parsed.parsed!.params.unique) lines = Array.from(new Set(lines));
      lines.sort((a, b) => (desc ? b.localeCompare(a) : a.localeCompare(b)));
      return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
    }
    case 'measure-object': {
      const parsed = parsePsArgs(
        args,
        new Set(['line', 'word', 'character']),
        new Set(['property']),
        'Measure-Object'
      );
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      if (stdinObjects && !parsed.parsed!.params.line && !parsed.parsed!.params.word && !parsed.parsed!.params.character) {
        const count = stdinObjects.length;
        return {
          stdout: `\nCount    : ${count}\nProperty : ${(parsed.parsed!.params.property as string) ?? ''}\n`,
          stderr: '',
          exitCode: 0,
        };
      }
      const clean = stripAnsi(stdin ?? '');
      const lineCount = clean === '' ? 0 : clean.replace(/\n$/, '').split('\n').length;
      const wordCount = clean.trim() ? clean.trim().split(/\s+/).length : 0;
      const charCount = clean.length;
      const out = [
        `Lines      : ${lineCount}`,
        `Words      : ${wordCount}`,
        `Characters : ${charCount}`,
      ];
      return { stdout: `\n${out.join('\n')}\n`, stderr: '', exitCode: 0 };
    }
    case 'invoke-item': {
      const parsed = parsePsArgs(args, new Set(), new Set(['path']), 'Invoke-Item');
      if (parsed.error) return { stdout: '', stderr: parsed.error, exitCode: 1 };
      const target = (parsed.parsed!.params.path as string) ?? parsed.parsed!.positionals[0];
      if (!target) {
        return { stdout: '', stderr: 'Invoke-Item : Missing -Path argument.', exitCode: 1 };
      }
      return openPathOrImage(target, state.vfs, state.cwd, true);
    }
    default: {
      const suggestion = suggestClosestCommand(cmd.name);
      const hint = suggestion
        ? `\n${ANSI.muted}Did you mean: ${ANSI.blue}${suggestion}${ANSI.muted} ? (Press Ctrl+K or type 'Get-Help' for commands)${ANSI.reset}`
        : `\n${ANSI.muted}Tip: type 'Get-Help' or press Ctrl+K to browse available commands.${ANSI.reset}`;
      return {
        stdout: '',
        stderr: `${cmd.name} : The term '${cmd.name}' is not recognized as the name of a cmdlet, function, script file, or operable program.${hint}`,
        exitCode: 1,
      };
    }
  }
}
