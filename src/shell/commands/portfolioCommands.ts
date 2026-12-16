import { EDUCATION } from '../../portfolio/education';
import { EXPERIENCES } from '../../portfolio/experience';
import { OWNER_PROFILE } from '../../portfolio/profile';
import { findProjectById, PROJECTS } from '../../portfolio/projects';
import { SKILL_GROUPS } from '../../portfolio/skills';
import type { ProjectScreenshot } from '../../portfolio/types';
import type { VirtualFileSystem } from '../../filesystem/VirtualFileSystem';
import { ANSI } from '../ansi';
import type { CommandResult, ShellAction, ShellState } from '../types';

export const PORTFOLIO_ALIAS_COMMANDS = new Set([
  'portfolio',
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'contact',
  'resume',
  'github',
  'linkedin',
  'open',
  'gallery',
]);

export function formatPortfolioHelp(): string {
  return [
    `${ANSI.bold}${ANSI.blue}Portfolio Utilities${ANSI.reset} ${ANSI.muted}(custom commands separate from native shell built-ins)${ANSI.reset}`,
    '',
    '  portfolio about              Show owner profile and professional summary',
    '  portfolio experience         Show employment history',
    '  portfolio projects           List featured projects',
    '  portfolio skills             Show technical skills grouped by context',
    '  portfolio education          Show university education',
    '  portfolio contact            Show GitHub, LinkedIn, and email',
    '  portfolio resume             Show full plain-text resume summary',
    '  portfolio help               Show this help message',
    '',
    'Convenient Aliases:',
    '  about, experience, projects, skills, education, contact, resume, github, linkedin',
    '',
    'Project & Screenshot Commands:',
    '  projects list                List project IDs and categories',
    '  projects show <id>           Inspect a project case study',
    '  open <image-path>            Open a sanitized screenshot in the image viewer',
    '  gallery <project-id>         Open all verified screenshots for a project',
  ].join('\n');
}

function formatAbout(): string {
  return [
    `${ANSI.bold}${OWNER_PROFILE.fullName}${ANSI.reset} (${OWNER_PROFILE.preferredName})`,
    `${ANSI.blue}${OWNER_PROFILE.positioning}${ANSI.reset}`,
    '',
    `Location:            ${OWNER_PROFILE.location}`,
    `Nationality:         ${OWNER_PROFILE.nationality}`,
    `Education:           ${OWNER_PROFILE.education}, ${OWNER_PROFILE.university}`,
    `Preferred Ecosystem: ${OWNER_PROFILE.preferredEcosystem}`,
    '',
    OWNER_PROFILE.summary,
  ].join('\n');
}

function formatExperience(): string {
  const blocks = EXPERIENCES.map((exp) => {
    const lines = [
      `${ANSI.bold}${ANSI.green}${exp.company}${ANSI.reset} — ${exp.position}`,
      `${ANSI.muted}${exp.period} | ${exp.location}${ANSI.reset}`,
      ...exp.responsibilities.map((r) => `  - ${r}`),
    ];
    if (exp.exposure?.length) {
      lines.push(`  Exposure: ${exp.exposure.join(', ')}`);
    }
    if (exp.teachingTechnologies?.length) {
      lines.push(`  Teaching stack: ${exp.teachingTechnologies.join(', ')}`);
    }
    if (exp.relatedProjectIds?.length) {
      lines.push(`  Related project: ${exp.relatedProjectIds.join(', ')}`);
    }
    if (exp.contextNote) {
      lines.push(`  Context: ${exp.contextNote}`);
    }
    return lines.join('\n');
  });
  return `${ANSI.bold}Employment Experience${ANSI.reset}\n\n${blocks.join('\n\n')}`;
}

function formatEducation(): string {
  const lines = EDUCATION.map((ed) =>
    [
      `${ANSI.bold}${ANSI.blue}${ed.institution}${ANSI.reset}`,
      `Degree:     ${ed.degree}`,
      `Enrollment: ${ed.enrollmentYear}`,
      'Focus:',
      ...ed.academicFocus.map((f) => `  - ${f}`),
    ].join('\n')
  );
  return `${ANSI.bold}Education${ANSI.reset}\n\n${lines.join('\n\n')}`;
}

function formatSkills(): string {
  const blocks = SKILL_GROUPS.map((g) => {
    const rows = g.items.map((i) => `  ${ANSI.green}${i.name.padEnd(36)}${ANSI.reset} ${ANSI.muted}${i.context}${ANSI.reset}`);
    return `${ANSI.bold}${ANSI.blue}${g.title}${ANSI.reset}\n${rows.join('\n')}`;
  });
  return blocks.join('\n\n');
}

function formatContact(): string {
  return [
    `${ANSI.bold}Contact${ANSI.reset}`,
    `  Email:    ${OWNER_PROFILE.email}`,
    `  GitHub:   ${OWNER_PROFILE.githubUrl}`,
    `  LinkedIn: ${OWNER_PROFILE.linkedinUrl}`,
  ].join('\n');
}

function formatResume(): string {
  return [
    formatAbout(),
    '',
    '---',
    '',
    formatExperience(),
    '',
    '---',
    '',
    formatEducation(),
    '',
    '---',
    '',
    formatSkills(),
    '',
    '---',
    '',
    formatContact(),
  ].join('\n');
}

function formatProjectsTable(): string {
  const shortCat: Record<string, string> = {
    'showroom-os': 'Enterprise Automotive',
    'hunirasa-erp': 'Enterprise ERP',
    cloom: 'Manufacturing Systems',
    'citizen-reporting-ai': 'AI Application',
  };

  const lines = [
    `${ANSI.bold}${'NAME'.padEnd(24)} CATEGORY${ANSI.reset}`,
    ...PROJECTS.map((p) => `${ANSI.blue}${p.id.padEnd(24)}${ANSI.reset} ${shortCat[p.id] ?? p.category}`),
    '',
    `${ANSI.muted}Use 'projects show <name>' or 'cd ~/projects/<name>' for details.${ANSI.reset}`,
  ];
  return lines.join('\n');
}

function formatProjectShow(id: string): CommandResult {
  const project = findProjectById(id);
  if (!project) {
    return {
      stdout: '',
      stderr: `projects: unknown project '${id}'. Available: ${PROJECTS.map((p) => p.id).join(', ')}`,
      exitCode: 1,
    };
  }

  const lines: string[] = [
    `${ANSI.bold}${ANSI.blue}${project.name}${ANSI.reset} (${project.id})`,
    `Category: ${project.category}`,
    ...(project.organization ? [`Organization: ${project.organization}`] : []),
    `Status:   ${project.status}`,
    '',
    project.shortOverview,
    '',
    `${ANSI.bold}Business Context${ANSI.reset}`,
    project.businessContext,
    '',
    `${ANSI.bold}Features${ANSI.reset}`,
    ...project.features.map((f) => `  - ${f}`),
  ];

  if (project.technicalStack?.length) {
    lines.push('', `${ANSI.bold}Technical Stack${ANSI.reset}`, `  ${project.technicalStack.join(', ')}`);
  }
  if (project.ownerContribution) {
    lines.push('', `${ANSI.bold}Contribution${ANSI.reset}`, `  ${project.ownerContribution}`);
  }
  if (project.modules?.length) {
    lines.push('', `${ANSI.bold}Modules${ANSI.reset}`);
    for (const m of project.modules) {
      lines.push(`  ${ANSI.green}${m.id.padEnd(6)}${ANSI.reset} ${m.name} — ${m.category} (${m.status})`);
      if (m.workflowPipeline?.length) {
        lines.push(`         Pipeline: ${m.workflowPipeline.join(' -> ')}`);
      }
      if (m.screenshots.length > 0) {
        lines.push(`         Screenshot: ${m.screenshots[0].vfsPath}`);
      }
    }
  }
  if (project.screenshots.length > 0) {
    lines.push(
      '',
      `${ANSI.bold}Verified Screenshots${ANSI.reset}`,
      ...project.screenshots.map((s) => `  - ${s.vfsPath}  (${s.caption})`),
      `${ANSI.muted}Run 'gallery ${project.id}' or 'open <path>' to view.${ANSI.reset}`
    );
  }
  if (project.documentation?.length) {
    lines.push(
      '',
      `${ANSI.bold}Documentation${ANSI.reset}`,
      ...project.documentation.map((d) => `  - /home/zain/projects/${project.id}/documentation/${d.filename}`)
    );
  }

  return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
}

export function collectAllScreenshots(): ProjectScreenshot[] {
  const list: ProjectScreenshot[] = [];
  for (const p of PROJECTS) {
    for (const s of p.screenshots) {
      list.push(s);
    }
  }
  return list;
}

export function openPathOrImage(
  target: string,
  vfs: VirtualFileSystem,
  cwd: string,
  caseInsensitive: boolean
): CommandResult {
  if (/^https?:\/\//i.test(target)) {
    return {
      stdout: `Opening ${target}...`,
      stderr: '',
      exitCode: 0,
      actions: [{ type: 'open-url', url: target }],
    };
  }

  const resolved = vfs.resolvePath(target, cwd, caseInsensitive);
  if (!resolved.node) {
    return {
      stdout: '',
      stderr: `open: ${target}: No such file or directory`,
      exitCode: 1,
    };
  }
  if (resolved.node.type !== 'image') {
    return {
      stdout: '',
      stderr: `open: ${target}: Not a supported image file (use 'cat' for text or 'ls' for directories)`,
      exitCode: 1,
    };
  }

  const imageNode = resolved.node;
  const all = collectAllScreenshots();
  const matchingProject = PROJECTS.find((p) =>
    p.screenshots.some((s) => s.id === imageNode.screenshotId)
  );
  const gallerySet = matchingProject && matchingProject.screenshots.length > 0
    ? matchingProject.screenshots
    : all;
  const idx = Math.max(
    0,
    gallerySet.findIndex((s) => s.id === imageNode.screenshotId)
  );

  return {
    stdout: `Opening ${imageNode.name} in image viewer...`,
    stderr: '',
    exitCode: 0,
    actions: [{ type: 'open-viewer', screenshots: gallerySet, initialIndex: idx }],
  };
}

export function openProjectGallery(projectId: string): CommandResult {
  const project = findProjectById(projectId);
  if (!project) {
    return {
      stdout: '',
      stderr: `gallery: unknown project '${projectId}'. Available: ${PROJECTS.map((p) => p.id).join(', ')}`,
      exitCode: 1,
    };
  }
  if (project.screenshots.length === 0) {
    return {
      stdout: `${project.name}: No sanitized screenshots are published for this project.`,
      stderr: '',
      exitCode: 0,
    };
  }
  return {
    stdout: `Opening ${project.name} gallery (${project.screenshots.length} screenshot${project.screenshots.length > 1 ? 's' : ''})...`,
    stderr: '',
    exitCode: 0,
    actions: [{ type: 'open-viewer', screenshots: project.screenshots, initialIndex: 0 }],
  };
}

export function runPortfolioCommand(
  cmdName: string,
  args: string[],
  state: ShellState
): CommandResult {
  const lower = cmdName.toLowerCase();
  const caseInsensitive = state.shell === 'powershell';

  if (lower === 'portfolio') {
    const sub = (args[0] ?? 'help').toLowerCase();
    const rest = args.slice(1);
    if (sub === 'help' || sub === '--help' || sub === '-h') {
      return { stdout: formatPortfolioHelp(), stderr: '', exitCode: 0 };
    }
    return runPortfolioCommand(sub, rest, state);
  }

  switch (lower) {
    case 'about':
      return { stdout: formatAbout(), stderr: '', exitCode: 0 };
    case 'experience':
      return { stdout: formatExperience(), stderr: '', exitCode: 0 };
    case 'education':
      return { stdout: formatEducation(), stderr: '', exitCode: 0 };
    case 'skills':
      return { stdout: formatSkills(), stderr: '', exitCode: 0 };
    case 'contact':
      return { stdout: formatContact(), stderr: '', exitCode: 0 };
    case 'resume':
      return { stdout: formatResume(), stderr: '', exitCode: 0 };
    case 'github': {
      const actions: ShellAction[] = [{ type: 'open-url', url: OWNER_PROFILE.githubUrl }];
      return { stdout: `GitHub: ${OWNER_PROFILE.githubUrl}`, stderr: '', exitCode: 0, actions };
    }
    case 'linkedin': {
      const actions: ShellAction[] = [{ type: 'open-url', url: OWNER_PROFILE.linkedinUrl }];
      return { stdout: `LinkedIn: ${OWNER_PROFILE.linkedinUrl}`, stderr: '', exitCode: 0, actions };
    }
    case 'projects': {
      const sub = (args[0] ?? 'list').toLowerCase();
      if (sub === 'list') {
        return { stdout: formatProjectsTable(), stderr: '', exitCode: 0 };
      }
      if (sub === 'show') {
        if (!args[1]) {
          return { stdout: '', stderr: 'projects show: missing project id', exitCode: 1 };
        }
        return formatProjectShow(args[1]);
      }
      // Allow `projects <id>` as shorthand too
      if (findProjectById(sub)) {
        return formatProjectShow(sub);
      }
      return {
        stdout: '',
        stderr: `projects: unknown subcommand '${args[0]}'. Try 'projects list' or 'projects show <id>'.`,
        exitCode: 1,
      };
    }
    case 'open': {
      if (!args[0]) {
        return { stdout: '', stderr: 'open: missing file path (e.g. open screenshots/erp.webp)', exitCode: 1 };
      }
      return openPathOrImage(args[0], state.vfs, state.cwd, caseInsensitive);
    }
    case 'gallery': {
      if (!args[0]) {
        const all = collectAllScreenshots();
        return {
          stdout: `Opening portfolio screenshot gallery (${all.length} images)...`,
          stderr: '',
          exitCode: 0,
          actions: [{ type: 'open-viewer', screenshots: all, initialIndex: 0 }],
        };
      }
      return openProjectGallery(args[0]);
    }
    default:
      return {
        stdout: '',
        stderr: `portfolio: unknown subcommand '${cmdName}'. Run 'portfolio help' for usage.`,
        exitCode: 1,
      };
  }
}

export function formatSystemInfo(shell: 'bash' | 'powershell'): string {
  const shellLabel = shell === 'bash' ? 'Bash' : 'PowerShell';
  return [
    `${ANSI.bold}${ANSI.blue}zain@portfolio${ANSI.reset}`,
    '--------------',
    `${ANSI.green}Name:${ANSI.reset}        ${OWNER_PROFILE.fullName}`,
    `${ANSI.green}Education:${ANSI.reset}   ${OWNER_PROFILE.university} (${OWNER_PROFILE.education})`,
    `${ANSI.green}Focus:${ANSI.reset}       Enterprise Software Engineering`,
    `${ANSI.green}Ecosystem:${ANSI.reset}   ${OWNER_PROFILE.preferredEcosystem}`,
    `${ANSI.green}Shell:${ANSI.reset}       ${shellLabel}`,
    `${ANSI.green}Environment:${ANSI.reset} Browser Virtual Terminal`,
  ].join('\n');
}

export function runSimulatedGit(args: string[]): CommandResult {
  const sub = (args[0] ?? 'status').toLowerCase();
  if (sub === 'status') {
    return {
      stdout: [
        'On branch main (simulated local portfolio repository)',
        'nothing to commit, working tree clean',
      ].join('\n'),
      stderr: '',
      exitCode: 0,
    };
  }
  if (sub === 'log') {
    return {
      stdout: [
        `${ANSI.yellow}commit portfolio-HEAD${ANSI.reset} (simulated local portfolio repository)`,
        `Author: ${OWNER_PROFILE.fullName} <${OWNER_PROFILE.email}>`,
        '',
        '    Initialize terminal portfolio workspace with verified case studies',
      ].join('\n'),
      stderr: '',
      exitCode: 0,
    };
  }
  return {
    stdout: '',
    stderr: `git: '${sub}' is not enabled in this simulated portfolio repository (supported: status, log)`,
    exitCode: 1,
  };
}
