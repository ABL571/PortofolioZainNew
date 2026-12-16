import type { ShellType } from '../types';

export interface CommandHint {
  command: string;
  description: string;
  category: 'portfolio' | 'navigation' | 'files' | 'shell';
  shells: ShellType[];
}

export const COMMAND_CATALOG: CommandHint[] = [
  {
    command: 'tour',
    description: 'Guided 5-step interactive walkthrough for recruiters',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'about',
    description: 'Profile summary, role, location & .NET focus',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'experience',
    description: 'Employment history (PT Mustika Jaya Lestari, PT TRUST, etc.)',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'projects',
    description: 'List featured projects (ShowroomOS, HuniRasa, Cloom, AI)',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'projects show showroom-os',
    description: 'Case study: 5-module automotive enterprise ecosystem',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'projects show cloom',
    description: 'Case study: Weaving manufacturing system at PT TRUST',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'projects show hunirasa-erp',
    description: 'Case study: HuniRasa ERP entry',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'projects show citizen-reporting-ai',
    description: 'Case study: AI Citizen Reporting System (UAT & UEQ)',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'gallery showroom-os',
    description: 'Open sanitized ShowroomOS screenshots in image viewer',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'gallery cloom',
    description: 'Open sanitized Cloom dashboard screenshot',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'skills',
    description: 'Technical stack grouped by professional context',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'education',
    description: 'BINUS University — Bachelor of Computer Science',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'contact',
    description: 'Email, GitHub, and LinkedIn links',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'resume',
    description: 'Full plain-text CV summary',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'architecture showroom-os',
    description: 'Interactive system architecture map for ShowroomOS',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'architecture cloom',
    description: 'Interactive architecture map for Cloom (PT TRUST)',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'pipeline',
    description: 'Interactive 6-stage Kemudi ERP vehicle pipeline simulator',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'search erp',
    description: 'Full-text search across experience, projects & skills',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'resume --print',
    description: 'Open ATS-clean printable CV (Save as PDF)',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'mail',
    description: 'Compose a message in terminal and open email client',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'copy email',
    description: 'Copy mynamezain33@gmail.com to clipboard',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'fastfetch',
    description: 'System and portfolio environment overview',
    category: 'shell',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'help',
    description: 'Show available shell & portfolio commands',
    category: 'shell',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'ls -la',
    description: 'List directory contents including hidden dotfiles',
    category: 'navigation',
    shells: ['bash'],
  },
  {
    command: 'cd projects/showroom-os',
    description: 'Navigate into ShowroomOS directory',
    category: 'navigation',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'tree projects/showroom-os',
    description: 'Inspect ShowroomOS directory tree',
    category: 'navigation',
    shells: ['bash'],
  },
  {
    command: 'cat about.txt',
    description: 'Read about.txt file',
    category: 'files',
    shells: ['bash'],
  },
  {
    command: 'Get-ChildItem',
    description: 'List items in current directory (PowerShell)',
    category: 'navigation',
    shells: ['powershell'],
  },
  {
    command: 'Get-Content .\\about.txt',
    description: 'Read file content (PowerShell)',
    category: 'files',
    shells: ['powershell'],
  },
  {
    command: 'open projects/showroom-os/erp/screenshots/erp.webp',
    description: 'Open Kemudi ERP sanitized screenshot',
    category: 'portfolio',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'cd workspace',
    description: 'Enter writable sandbox directory (mkdir, touch, nano, rm)',
    category: 'navigation',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'mkdir workspace/demo',
    description: 'Create a directory inside the writable workspace sandbox',
    category: 'files',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'nano workspace/notes.txt',
    description: 'Edit a file in the virtual workspace sandbox',
    category: 'files',
    shells: ['bash', 'powershell'],
  },
  {
    command: 'clear',
    description: 'Clear terminal output',
    category: 'shell',
    shells: ['bash', 'powershell'],
  },
];

const TYPO_BASE_COMMANDS = [
  'about',
  'experience',
  'projects',
  'portfolio',
  'skills',
  'education',
  'contact',
  'resume',
  'gallery',
  'open',
  'github',
  'linkedin',
  'help',
  'clear',
  'fastfetch',
  'ls',
  'cd',
  'pwd',
  'cat',
  'tree',
  'find',
  'grep',
  'whoami',
  'hostname',
  'history',
  'Get-ChildItem',
  'Set-Location',
  'Get-Location',
  'Get-Content',
  'Get-Help',
  'Select-String',
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function suggestClosestCommand(input: string): string | null {
  const lower = input.toLowerCase().trim();
  if (!lower) return null;

  // Handle concatenated typos like "portofolioabout" or "projectsabout"
  if (lower.startsWith('portofolio') || lower.startsWith('porofolio')) {
    const rest = lower.replace(/^po?rto?folio/, '').trim();
    return rest ? `portfolio ${rest}` : 'portfolio';
  }

  let best: string | null = null;
  let bestDist = Infinity;

  for (const candidate of TYPO_BASE_COMMANDS) {
    const d = levenshtein(lower, candidate.toLowerCase());
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }

  const maxAllowed = lower.length <= 4 ? 1 : Math.min(3, Math.ceil(lower.length * 0.4));
  return best && bestDist <= maxAllowed ? best : null;
}

export function getInlineGhostSuggestion(
  line: string,
  history: string[],
  shell: ShellType
): string {
  if (!line || line.includes('\n')) return '';
  const lower = line.toLowerCase();

  // 1. Prefer most recent matching command from history
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i];
    if (h.length > line.length && h.toLowerCase().startsWith(lower)) {
      return h.slice(line.length);
    }
  }

  // 2. Fallback to curated command catalog for the active shell
  for (const item of COMMAND_CATALOG) {
    if (!item.shells.includes(shell)) continue;
    if (item.command.length > line.length && item.command.toLowerCase().startsWith(lower)) {
      return item.command.slice(line.length);
    }
  }

  return '';
}

export function filterCommandHints(query: string, shell: ShellType, limit = 6): CommandHint[] {
  const trimmed = query.trim().toLowerCase();
  const forShell = COMMAND_CATALOG.filter((c) => c.shells.includes(shell));
  if (!trimmed) {
    const defaults = ['tour', 'about', 'experience', 'projects', 'pipeline', 'architecture showroom-os', 'gallery showroom-os'];
    return defaults
      .map((cmd) => forShell.find((c) => c.command === cmd))
      .filter((c): c is CommandHint => Boolean(c))
      .slice(0, limit);
  }
  const prefixMatches = forShell.filter((c) => c.command.toLowerCase().startsWith(trimmed));
  const substringMatches = forShell.filter(
    (c) =>
      !c.command.toLowerCase().startsWith(trimmed) &&
      (c.command.toLowerCase().includes(trimmed) || c.description.toLowerCase().includes(trimmed))
  );
  return [...prefixMatches, ...substringMatches].slice(0, limit);
}
