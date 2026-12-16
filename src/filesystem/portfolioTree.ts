import { EDUCATION } from '../portfolio/education';
import { EXPERIENCES } from '../portfolio/experience';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { SKILL_GROUPS } from '../portfolio/skills';
import type { VfsDirNode, VfsFileNode, VfsImageNode, VfsNode } from './Permissions';

const STAMP = '2026-12-16 09:00';

function dir(
  name: string,
  children: Record<string, VfsNode>,
  readOnly = true
): VfsDirNode {
  return {
    name,
    type: 'dir',
    readOnly,
    mode: readOnly ? 'r-xr-xr-x' : 'rwxr-xr-x',
    owner: 'zain',
    group: 'zain',
    modifiedAt: STAMP,
    size: 4096,
    children,
  };
}

function file(
  name: string,
  content: string,
  mimeType = 'text/plain',
  readOnly = true
): VfsFileNode {
  return {
    name,
    type: 'file',
    readOnly,
    mode: readOnly ? 'r--r--r--' : 'rw-r--r--',
    owner: 'zain',
    group: 'zain',
    modifiedAt: STAMP,
    size: new TextEncoder().encode(content).length,
    content,
    mimeType,
  };
}

function image(
  name: string,
  assetUrl: string,
  screenshotId: string,
  caption: string,
  altText: string
): VfsImageNode {
  return {
    name,
    type: 'image',
    readOnly: true,
    mode: 'r--r--r--',
    owner: 'zain',
    group: 'zain',
    modifiedAt: STAMP,
    size: 48000,
    assetUrl,
    screenshotId,
    caption,
    altText,
    mimeType: 'image/webp',
  };
}

function renderExperienceMarkdown(exp: (typeof EXPERIENCES)[number]): string {
  const lines = [
    `# ${exp.company}`,
    '',
    `Position: ${exp.position}`,
    `Period:   ${exp.period}`,
    `Location: ${exp.location}`,
    '',
    '## Responsibilities & Work',
    ...exp.responsibilities.map((r) => `- ${r}`),
  ];
  if (exp.exposure && exp.exposure.length > 0) {
    lines.push('', '## Technology Exposure', exp.exposure.map((t) => `- ${t}`).join('\n'));
  }
  if (exp.teachingTechnologies && exp.teachingTechnologies.length > 0) {
    lines.push(
      '',
      '## Teaching Technologies',
      exp.teachingTechnologies.map((t) => `- ${t}`).join('\n')
    );
  }
  if (exp.relatedProjectIds && exp.relatedProjectIds.length > 0) {
    lines.push('', `Related Project: ${exp.relatedProjectIds.join(', ')}`);
  }
  if (exp.contextNote) {
    lines.push('', '## Domain Context', exp.contextNote);
  }
  return lines.join('\n') + '\n';
}

function buildPortfolioFiles(): VfsDirNode {
  const homeReadme = [
    `${OWNER_PROFILE.fullName} (${OWNER_PROFILE.preferredName})`,
    OWNER_PROFILE.positioning,
    '',
    OWNER_PROFILE.summary,
    '',
    'Quick Navigation:',
    '  about                Show full introduction',
    '  experience           List employment history',
    '  projects             List featured projects',
    '  skills               View technical skills by context',
    '  education            View academic background',
    '  contact              View GitHub, LinkedIn, and email',
    '  open <image>         Open a sanitized project screenshot',
    '',
    'Directories:',
    '  ~/experience/        Employment records',
    '  ~/education/         University background',
    '  ~/projects/          Case studies and sanitized screenshots',
    '  ~/skills/            Programming, frameworks, and enterprise systems',
    '  ~/contact/           Contact links',
    '  ~/workspace/         Writable sandbox directory for your own commands',
  ].join('\n') + '\n';

  const aboutTxt = [
    `Name:                ${OWNER_PROFILE.fullName} (${OWNER_PROFILE.preferredName})`,
    `Role:                ${OWNER_PROFILE.positioning}`,
    `Location:            ${OWNER_PROFILE.location}`,
    `Nationality:         ${OWNER_PROFILE.nationality}`,
    `Education:           ${OWNER_PROFILE.education}, ${OWNER_PROFILE.university}`,
    `Preferred Ecosystem: ${OWNER_PROFILE.preferredEcosystem}`,
    '',
    'Summary:',
    OWNER_PROFILE.summary,
  ].join('\n') + '\n';

  const resumeSummary = [
    `CURRICULUM VITAE SUMMARY — ${OWNER_PROFILE.fullName.toUpperCase()}`,
    `${OWNER_PROFILE.positioning}`,
    `Location: ${OWNER_PROFILE.location} | Email: ${OWNER_PROFILE.email}`,
    `GitHub: ${OWNER_PROFILE.githubUrl}`,
    `LinkedIn: ${OWNER_PROFILE.linkedinUrl}`,
    '',
    'SUMMARY',
    OWNER_PROFILE.summary,
    '',
    'EXPERIENCE',
    ...EXPERIENCES.flatMap((e) => [
      `* ${e.position} — ${e.company} (${e.period}, ${e.location})`,
      ...e.responsibilities.map((r) => `  - ${r}`),
      '',
    ]),
    'EDUCATION',
    ...EDUCATION.map(
      (ed) =>
        `* ${ed.degree}, ${ed.institution} (Enrolled ${ed.enrollmentYear})\n  Focus: ${ed.academicFocus.join(', ')}`
    ),
    '',
    'PROJECTS',
    ...PROJECTS.map((p) => `* ${p.name} (${p.category}): ${p.shortOverview}`),
  ].join('\n') + '\n';

  const experienceChildren: Record<string, VfsNode> = {};
  for (const exp of EXPERIENCES) {
    experienceChildren[exp.slug] = file(exp.slug, renderExperienceMarkdown(exp), 'text/markdown');
  }

  const educationChildren: Record<string, VfsNode> = {};
  for (const ed of EDUCATION) {
    const content = [
      `# ${ed.institution}`,
      '',
      `Degree:     ${ed.degree}`,
      `Enrollment: ${ed.enrollmentYear}`,
      '',
      '## Academic Focus',
      ...ed.academicFocus.map((f) => `- ${f}`),
    ].join('\n') + '\n';
    educationChildren[ed.slug] = file(ed.slug, content, 'text/markdown');
  }

  const skillsChildren: Record<string, VfsNode> = {};
  for (const group of SKILL_GROUPS) {
    const content = [
      `# ${group.title}`,
      '',
      ...group.items.map((item) => `- ${item.name} — ${item.context}`),
    ].join('\n') + '\n';
    skillsChildren[group.filename] = file(group.filename, content, 'text/plain');
  }

  const showroom = PROJECTS.find((p) => p.id === 'showroom-os')!;
  const showroomChildren: Record<string, VfsNode> = {
    'README.md': file(
      'README.md',
      [
        'ShowroomOS',
        showroom.shortOverview,
        '',
        'Modules:',
        '  hub   Central application access and SSO OIDC portal',
        '  erp   Automotive business operations (Kemudi ERP)',
        '  crm   Customer and sales workflows',
        '  hris  Workforce management',
        '  wms   Warehouse operations (interface pending verification)',
      ].join('\n') + '\n',
      'text/markdown'
    ),
  };

  for (const mod of showroom.modules ?? []) {
    const shotChildren: Record<string, VfsNode> = {};
    for (const s of mod.screenshots) {
      shotChildren[s.filename] = image(s.filename, s.path, s.id, s.caption, s.altText);
    }
    const modDoc = [
      `# ${mod.name}`,
      `Category: ${mod.category}`,
      `Status:   ${mod.status}`,
      '',
      mod.description,
      ...(mod.workflowPipeline
        ? ['', '## Vehicle Pipeline', mod.workflowPipeline.join(' -> ')]
        : []),
      '',
      '## Capabilities',
      ...mod.features.map((f) => `- ${f}`),
      ...(mod.notes ? ['', '## Notes', ...mod.notes.map((n) => `- ${n}`)] : []),
      '',
      mod.screenshots.length > 0
        ? `Screenshots: ${mod.screenshots.map((s) => `screenshots/${s.filename}`).join(', ')}`
        : 'Screenshots: None published',
    ].join('\n') + '\n';

    showroomChildren[mod.id] = dir(mod.id, {
      'README.md': file('README.md', modDoc, 'text/markdown'),
      screenshots: dir('screenshots', shotChildren),
    });
  }

  const hunirasa = PROJECTS.find((p) => p.id === 'hunirasa-erp')!;
  const cloom = PROJECTS.find((p) => p.id === 'cloom')!;
  const citizen = PROJECTS.find((p) => p.id === 'citizen-reporting-ai')!;

  const cloomShots: Record<string, VfsNode> = {};
  for (const s of cloom.screenshots) {
    cloomShots[s.filename] = image(s.filename, s.path, s.id, s.caption, s.altText);
  }

  const citizenDocs: Record<string, VfsNode> = {};
  for (const d of citizen.documentation ?? []) {
    citizenDocs[d.filename] = file(d.filename, d.content + '\n', 'text/markdown');
  }

  const projectsDir = dir('projects', {
    'showroom-os': dir('showroom-os', showroomChildren),
    'hunirasa-erp': dir('hunirasa-erp', {
      'README.md': file(
        'README.md',
        [
          `# ${hunirasa.name}`,
          `Category: ${hunirasa.category}`,
          `Status:   ${hunirasa.status}`,
          '',
          hunirasa.shortOverview,
        ].join('\n') + '\n',
        'text/markdown'
      ),
      screenshots: dir('screenshots', {}),
    }),
    cloom: dir('cloom', {
      'README.md': file(
        'README.md',
        [
          `# ${cloom.name}`,
          `Organization: ${cloom.organization}`,
          `Category:     ${cloom.category}`,
          `Status:       ${cloom.status}`,
          '',
          cloom.shortOverview,
          '',
          '## Business Context',
          cloom.businessContext,
          '',
          '## Observed Features',
          ...cloom.features.map((f) => `- ${f}`),
          '',
          '## Owner Contribution',
          cloom.ownerContribution ?? '',
        ].join('\n') + '\n',
        'text/markdown'
      ),
      screenshots: dir('screenshots', cloomShots),
    }),
    'citizen-reporting-ai': dir('citizen-reporting-ai', {
      'README.md': file(
        'README.md',
        [
          `# ${citizen.name}`,
          `Category: ${citizen.category}`,
          `Status:   ${citizen.status}`,
          '',
          citizen.shortOverview,
          '',
          '## Core Concepts',
          ...citizen.features.map((f) => `- ${f}`),
        ].join('\n') + '\n',
        'text/markdown'
      ),
      documentation: dir('documentation', citizenDocs),
    }),
  });

  const contactDir = dir('contact', {
    'github.url': file('github.url', `[InternetShortcut]\nURL=${OWNER_PROFILE.githubUrl}\n`, 'text/plain'),
    'linkedin.url': file(
      'linkedin.url',
      `[InternetShortcut]\nURL=${OWNER_PROFILE.linkedinUrl}\n`,
      'text/plain'
    ),
    'email.txt': file('email.txt', `${OWNER_PROFILE.email}\n`, 'text/plain'),
  });

  const bashrc = [
    '# ~/.bashrc: executed by bash for interactive sessions.',
    'export USER=zain',
    'export HOSTNAME=portfolio',
    'export HOME=/home/zain',
    'export SHELL=/bin/bash',
    'export PATH=/usr/local/bin:/usr/bin:/bin',
  ].join('\n') + '\n';

  const profile = [
    '# ~/.profile: login shell environment configuration.',
    'if [ -f "$HOME/.bashrc" ]; then',
    '  . "$HOME/.bashrc"',
    'fi',
  ].join('\n') + '\n';

  const osRelease = [
    'NAME="Portfolio Linux"',
    'VERSION="1.0 (Virtual Terminal)"',
    'ID=portfoliolinux',
    'PRETTY_NAME="Ahmad Zaini Portfolio Environment"',
    'HOME_URL="https://github.com/ABL571"',
  ].join('\n') + '\n';

  const zainHome = dir('zain', {
    'README.md': file('README.md', homeReadme, 'text/markdown'),
    'about.txt': file('about.txt', aboutTxt, 'text/plain'),
    resume: dir('resume', {
      'summary.txt': file('summary.txt', resumeSummary, 'text/plain'),
    }),
    experience: dir('experience', experienceChildren),
    education: dir('education', educationChildren),
    projects: projectsDir,
    skills: dir('skills', skillsChildren),
    contact: contactDir,
    workspace: dir(
      'workspace',
      {
        'notes.txt': file(
          'notes.txt',
          'Writable sandbox directory. Try mkdir, touch, echo > file.txt, cp, mv, rm.\n',
          'text/plain',
          false
        ),
      },
      false
    ),
    '.bashrc': file('.bashrc', bashrc, 'text/plain'),
    '.profile': file('.profile', profile, 'text/plain'),
  });

  return dir('/', {
    home: dir('home', { zain: zainHome }),
    tmp: dir('tmp', {}, false),
    etc: dir('etc', {
      'os-release': file('os-release', osRelease, 'text/plain'),
    }),
  });
}

export function createInitialVfsRoot(): VfsDirNode {
  return buildPortfolioFiles();
}
