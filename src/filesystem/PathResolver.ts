export const HOME_POSIX = '/home/zain';
export const HOME_WINDOWS = 'C:\\Users\\Zain';

export function normalizePosixPath(inputPath: string, cwd: string = HOME_POSIX): string {
  let raw = inputPath.trim();
  if (!raw || raw === '~') {
    return HOME_POSIX;
  }
  if (raw.startsWith('~/')) {
    raw = HOME_POSIX + raw.slice(1);
  }
  const combined = raw.startsWith('/') ? raw : `${cwd.replace(/\/+$/, '')}/${raw}`;
  const parts = combined.split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

/**
 * Converts a Windows/PowerShell path (e.g. C:\Users\Zain\projects, ~\experience, .\about.txt)
 * into a normalized POSIX-equivalent path under `/`.
 */
export function normalizeWindowsPath(inputPath: string, cwdPosix: string = HOME_POSIX): string {
  let raw = inputPath.trim();
  if (!raw || raw === '~') {
    return HOME_POSIX;
  }
  if (raw.startsWith('~\\') || raw.startsWith('~/')) {
    raw = HOME_POSIX + '/' + raw.slice(2).replace(/\\/g, '/');
    return normalizePosixPath(raw, HOME_POSIX);
  }

  // Handle C:\Users\Zain... or C:/Users/Zain... or C:\...
  const driveMatch = raw.match(/^[A-Za-z]:(.*)$/);
  if (driveMatch) {
    let rest = driveMatch[1].replace(/\\/g, '/');
    if (!rest || rest === '/') return '/';
    const lower = rest.toLowerCase();
    if (lower === '/users/zain' || lower.startsWith('/users/zain/')) {
      rest = HOME_POSIX + rest.slice('/users/zain'.length);
    }
    return normalizePosixPath(rest, '/');
  }

  const slashConverted = raw.replace(/\\/g, '/');
  return normalizePosixPath(slashConverted, cwdPosix);
}

export function posixToWindowsPath(posixPath: string): string {
  const norm = normalizePosixPath(posixPath, '/');
  if (norm === '/') return 'C:\\';
  if (norm === HOME_POSIX) return HOME_WINDOWS;
  if (norm.startsWith(HOME_POSIX + '/')) {
    const sub = norm.slice(HOME_POSIX.length + 1).replace(/\//g, '\\');
    return `${HOME_WINDOWS}\\${sub}`;
  }
  return `C:${norm.replace(/\//g, '\\')}`;
}

export function formatBashPromptPath(posixPath: string): string {
  const norm = normalizePosixPath(posixPath, '/');
  if (norm === HOME_POSIX) return '~';
  if (norm.startsWith(HOME_POSIX + '/')) {
    return '~' + norm.slice(HOME_POSIX.length);
  }
  return norm;
}

export function parentAndBase(posixPath: string): { parent: string; base: string } {
  const norm = normalizePosixPath(posixPath, '/');
  if (norm === '/') return { parent: '/', base: '' };
  const idx = norm.lastIndexOf('/');
  const parent = idx === 0 ? '/' : norm.slice(0, idx);
  const base = norm.slice(idx + 1);
  return { parent, base };
}
