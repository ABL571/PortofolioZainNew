import { normalizePosixPath, normalizeWindowsPath, parentAndBase } from '../filesystem/PathResolver';
import type { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import type { ShellType } from '../shell/types';

const BASH_COMMANDS = [
  'about', 'architecture', 'cat', 'cd', 'clear', 'contact', 'copy', 'cp', 'cv', 'date', 'echo', 'education',
  'env', 'experience', 'export', 'fastfetch', 'file', 'find', 'gallery', 'git',
  'github', 'grep', 'head', 'help', 'history', 'hostname', 'less', 'linkedin',
  'ls', 'mail', 'man', 'mkdir', 'more', 'mv', 'nano', 'neofetch', 'open', 'ping', 'pipeline', 'portfolio',
  'printf', 'projects', 'pwd', 'pwsh', 'resume', 'rg', 'rm', 'rmdir', 'scanlines', 'search', 'skills', 'sort',
  'sound', 'sudo', 'tail', 'theme', 'touch', 'tour', 'tree', 'type', 'uname', 'uniq', 'wc', 'which', 'whoami', 'xdg-open',
];

const POWERSHELL_COMMANDS = [
  'about', 'architecture', 'bash', 'cat', 'cd', 'Clear-Host', 'cls', 'contact', 'copy', 'Copy-Item', 'cp', 'cv',
  'dir', 'echo', 'education', 'experience', 'fastfetch', 'gallery', 'Get-ChildItem',
  'Get-Content', 'Get-Date', 'Get-Help', 'Get-History', 'Get-Location', 'git',
  'github', 'help', 'hostname', 'Invoke-Item', 'linkedin', 'ls', 'mail', 'md', 'Measure-Object', 'mkdir', 'Move-Item',
  'mv', 'nano', 'neofetch', 'New-Item', 'open', 'ping', 'pipeline', 'portfolio', 'projects', 'pwd', 'Remove-Item',
  'resume', 'rg', 'rm', 'scanlines', 'search', 'Select-String', 'Set-Location', 'skills', 'Sort-Object', 'sound',
  'Test-Path', 'theme', 'tour', 'Where-Object', 'whoami', 'Write-Output',
];

const PORTFOLIO_SUBCOMMANDS = [
  'about', 'experience', 'projects', 'skills', 'education', 'contact', 'resume', 'help',
];

const PROJECT_IDS = ['showroom-os', 'hunirasa-erp', 'cloom', 'citizen-reporting-ai'];

export interface CompletionResult {
  completedLine: string;
  newCursor: number;
  candidates: string[];
}

function longestCommonPrefix(items: string[]): string {
  if (items.length === 0) return '';
  let prefix = items[0];
  for (let i = 1; i < items.length; i++) {
    while (!items[i].startsWith(prefix) && prefix.length > 0) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

export function completeInput(
  line: string,
  cursor: number,
  shell: ShellType,
  vfs: VirtualFileSystem,
  cwd: string
): CompletionResult {
  const before = line.slice(0, cursor);
  const after = line.slice(cursor);

  const tokenMatch = before.match(/(?:^|\s)([^\s]*)$/);
  const partial = tokenMatch ? tokenMatch[1] : '';
  const tokenStart = before.length - partial.length;
  const tokensBefore = before.slice(0, tokenStart).trim().split(/\s+/).filter(Boolean);

  // Command name completion (first token of statement or after | / && / || / ;)
  const prevToken = tokensBefore[tokensBefore.length - 1];
  const isCommandPos =
    tokensBefore.length === 0 ||
    prevToken === '|' ||
    prevToken === '&&' ||
    prevToken === '||' ||
    prevToken === ';';

  if (isCommandPos && !partial.includes('/') && !partial.includes('\\')) {
    const list = shell === 'powershell' ? POWERSHELL_COMMANDS : BASH_COMMANDS;
    const matches = list.filter((c) =>
      shell === 'powershell'
        ? c.toLowerCase().startsWith(partial.toLowerCase())
        : c.startsWith(partial)
    );
    if (matches.length === 1) {
      const replacement = matches[0] + (after.startsWith(' ') ? '' : ' ');
      return {
        completedLine: before.slice(0, tokenStart) + replacement + after,
        newCursor: tokenStart + replacement.length,
        candidates: matches,
      };
    }
    if (matches.length > 1) {
      const lcp = longestCommonPrefix(matches);
      if (lcp.length > partial.length) {
        return {
          completedLine: before.slice(0, tokenStart) + lcp + after,
          newCursor: tokenStart + lcp.length,
          candidates: matches,
        };
      }
      return { completedLine: line, newCursor: cursor, candidates: matches };
    }
  }

  // Portfolio / projects / gallery argument completion
  if (tokensBefore.length === 1 && tokensBefore[0].toLowerCase() === 'portfolio') {
    const matches = PORTFOLIO_SUBCOMMANDS.filter((s) => s.startsWith(partial.toLowerCase()));
    if (matches.length === 1) {
      const rep = matches[0] + ' ';
      return {
        completedLine: before.slice(0, tokenStart) + rep + after,
        newCursor: tokenStart + rep.length,
        candidates: matches,
      };
    }
    return { completedLine: line, newCursor: cursor, candidates: matches };
  }

  if (
    (tokensBefore.length === 2 &&
      tokensBefore[0].toLowerCase() === 'projects' &&
      tokensBefore[1].toLowerCase() === 'show') ||
    (tokensBefore.length === 1 && tokensBefore[0].toLowerCase() === 'gallery')
  ) {
    const matches = PROJECT_IDS.filter((p) => p.startsWith(partial.toLowerCase()));
    if (matches.length === 1) {
      const rep = matches[0];
      return {
        completedLine: before.slice(0, tokenStart) + rep + after,
        newCursor: tokenStart + rep.length,
        candidates: matches,
      };
    }
    return { completedLine: line, newCursor: cursor, candidates: matches };
  }

  // Path completion
  const sep = shell === 'powershell' && partial.includes('\\') ? '\\' : '/';
  const lastSepIdx = Math.max(partial.lastIndexOf('/'), partial.lastIndexOf('\\'));
  const dirPart = lastSepIdx >= 0 ? partial.slice(0, lastSepIdx + 1) : '';
  const namePrefix = lastSepIdx >= 0 ? partial.slice(lastSepIdx + 1) : partial;

  let searchDirPosix = cwd;
  if (dirPart) {
    const normTarget =
      shell === 'powershell'
        ? normalizeWindowsPath(dirPart, cwd)
        : normalizePosixPath(dirPart, cwd);
    searchDirPosix = normTarget;
  } else if (partial === '~') {
    searchDirPosix = parentAndBase('/home/zain').parent;
  }

  const listRes = vfs.listDir(searchDirPosix, shell === 'powershell');
  if (!listRes.ok || !listRes.value) {
    return { completedLine: line, newCursor: cursor, candidates: [] };
  }

  const showHidden = namePrefix.startsWith('.');
  const matches = listRes.value
    .filter((n) => (showHidden || !n.name.startsWith('.')))
    .filter((n) =>
      shell === 'powershell'
        ? n.name.toLowerCase().startsWith(namePrefix.toLowerCase())
        : n.name.startsWith(namePrefix)
    )
    .map((n) => (n.type === 'dir' ? `${n.name}${sep}` : n.name));

  if (matches.length === 1) {
    const rep = dirPart + matches[0];
    return {
      completedLine: before.slice(0, tokenStart) + rep + after,
      newCursor: tokenStart + rep.length,
      candidates: matches,
    };
  }

  if (matches.length > 1) {
    const lcp = longestCommonPrefix(matches);
    if (lcp.length > namePrefix.length) {
      const rep = dirPart + lcp;
      return {
        completedLine: before.slice(0, tokenStart) + rep + after,
        newCursor: tokenStart + rep.length,
        candidates: matches,
      };
    }
  }

  return { completedLine: line, newCursor: cursor, candidates: matches };
}
