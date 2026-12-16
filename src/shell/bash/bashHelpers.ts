import type { VfsDirNode, VfsNode } from '../../filesystem/Permissions';
import { normalizePosixPath } from '../../filesystem/PathResolver';
import type { VirtualFileSystem } from '../../filesystem/VirtualFileSystem';
import { ANSI } from '../ansi';

export function formatHumanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  const units = ['K', 'M', 'G'];
  let val = bytes / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 10 ? Math.round(val) : val.toFixed(1)}${units[idx]}`;
}

export function formatNodeName(node: VfsNode, colored: boolean): string {
  if (!colored) {
    return node.type === 'dir' ? `${node.name}/` : node.name;
  }
  if (node.type === 'dir') {
    return `${ANSI.blue}${node.name}/${ANSI.reset}`;
  }
  if (node.type === 'image') {
    return `${ANSI.purple}${node.name}${ANSI.reset}`;
  }
  if (node.name.endsWith('.url')) {
    return `${ANSI.green}${node.name}${ANSI.reset}`;
  }
  return node.name;
}

export function formatLongLine(node: VfsNode, human: boolean, colored: boolean): string {
  const typeChar = node.type === 'dir' ? 'd' : '-';
  const sizeStr = human ? formatHumanSize(node.size) : String(node.size);
  return `${typeChar}${node.mode}  ${node.owner} ${node.group} ${sizeStr.padStart(6)}  ${node.modifiedAt}  ${formatNodeName(node, colored)}`;
}

export function renderTree(
  vfs: VirtualFileSystem,
  startPath: string,
  options: { showAll: boolean; maxDepth: number; colored: boolean }
): { output: string; error?: string } {
  const resolved = vfs.resolvePath(startPath, '/');
  if (!resolved.node) {
    return { output: '', error: `tree: '${startPath}': No such file or directory` };
  }
  if (resolved.node.type !== 'dir') {
    return { output: formatNodeName(resolved.node, options.colored) };
  }

  const lines: string[] = [
    options.colored ? `${ANSI.blue}${startPath}${ANSI.reset}` : startPath,
  ];
  let dirCount = 0;
  let fileCount = 0;

  const walk = (dirNode: VfsDirNode, prefix: string, depth: number) => {
    if (depth >= options.maxDepth) return;
    const entries = Object.values(dirNode.children)
      .filter((n) => options.showAll || !n.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name));

    entries.forEach((entry, idx) => {
      const isLast = idx === entries.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      lines.push(`${prefix}${connector}${formatNodeName(entry, options.colored)}`);
      if (entry.type === 'dir') {
        dirCount++;
        walk(entry, prefix + (isLast ? '    ' : '│   '), depth + 1);
      } else {
        fileCount++;
      }
    });
  };

  walk(resolved.node, '', 0);
  lines.push('', `${dirCount} directories, ${fileCount} files`);
  return { output: lines.join('\n') };
}

export function runFind(
  vfs: VirtualFileSystem,
  basePath: string,
  cwd: string,
  options: { namePattern?: string; typeFilter?: 'f' | 'd' }
): { output: string; error?: string } {
  const norm = normalizePosixPath(basePath, cwd);
  const resolved = vfs.resolvePath(norm, '/');
  if (!resolved.node) {
    return { output: '', error: `find: '${basePath}': No such file or directory` };
  }

  let nameRegex: RegExp | null = null;
  if (options.namePattern) {
    const escaped = options.namePattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    nameRegex = new RegExp(`^${escaped}$`);
  }

  const results: string[] = [];
  const visit = (node: VfsNode, displayPath: string) => {
    const typeMatches =
      !options.typeFilter ||
      (options.typeFilter === 'd' && node.type === 'dir') ||
      (options.typeFilter === 'f' && node.type !== 'dir');
    const nameMatches = !nameRegex || nameRegex.test(node.name);
    if (typeMatches && nameMatches) {
      results.push(displayPath);
    }
    if (node.type === 'dir') {
      const children = Object.values(node.children).sort((a, b) => a.name.localeCompare(b.name));
      for (const ch of children) {
        const nextDisplay = displayPath === '/' ? `/${ch.name}` : `${displayPath.replace(/\/+$/, '')}/${ch.name}`;
        visit(ch, nextDisplay);
      }
    }
  };

  visit(resolved.node, basePath === '/' ? '/' : basePath.replace(/\/+$/, ''));
  return { output: results.join('\n') };
}

export function parseShortFlags(
  args: string[],
  validFlags: Set<string>,
  cmdName: string
): { flags: Set<string>; positionals: string[]; error?: string } {
  const flags = new Set<string>();
  const positionals: string[] = [];

  for (const arg of args) {
    if (arg.startsWith('-') && arg.length > 1 && arg !== '--') {
      if (arg.startsWith('--')) {
        return { flags, positionals, error: `${cmdName}: unrecognized option '${arg}'` };
      }
      for (const ch of arg.slice(1)) {
        if (!validFlags.has(ch)) {
          return { flags, positionals, error: `${cmdName}: invalid option -- '${ch}'` };
        }
        flags.add(ch);
      }
    } else {
      positionals.push(arg);
    }
  }
  return { flags, positionals };
}

export function runGrepOnText(
  text: string,
  pattern: string,
  options: { ignoreCase: boolean; lineNumbers: boolean; invert: boolean; countOnly: boolean; prefix?: string }
): string[] {
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), options.ignoreCase ? 'i' : '');
  const matched: string[] = [];
  let count = 0;

  lines.forEach((line, idx) => {
    const isMatch = re.test(line);
    if ((isMatch && !options.invert) || (!isMatch && options.invert)) {
      count++;
      if (!options.countOnly) {
        const prefixParts: string[] = [];
        if (options.prefix) prefixParts.push(options.prefix);
        if (options.lineNumbers) prefixParts.push(String(idx + 1));
        matched.push(prefixParts.length > 0 ? `${prefixParts.join(':')}:${line}` : line);
      }
    }
  });

  if (options.countOnly) {
    return [options.prefix ? `${options.prefix}:${count}` : String(count)];
  }
  return matched;
}
