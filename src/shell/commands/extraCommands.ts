import { EDUCATION } from '../../portfolio/education';
import { EXPERIENCES } from '../../portfolio/experience';
import { OWNER_PROFILE } from '../../portfolio/profile';
import { PROJECTS } from '../../portfolio/projects';
import { SKILL_GROUPS } from '../../portfolio/skills';
import type { VfsNode } from '../../filesystem/Permissions';
import { ANSI } from '../ansi';
import type { CommandResult, SearchHit, ShellState } from '../types';

export function searchPortfolio(query: string, state: ShellState): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];

  for (const exp of EXPERIENCES) {
    const corpus = [
      exp.company,
      exp.position,
      exp.location,
      ...exp.responsibilities,
      ...(exp.exposure ?? []),
      ...(exp.teachingTechnologies ?? []),
      exp.contextNote ?? '',
    ];
    const matchLine = corpus.find((line) => line.toLowerCase().includes(q));
    if (matchLine) {
      hits.push({
        source: `${exp.company} — ${exp.position}`,
        category: 'experience',
        snippet: matchLine,
        runCommand: `cat /home/zain/experience/${exp.slug}`,
      });
    }
  }

  for (const proj of PROJECTS) {
    const corpus = [
      proj.id,
      proj.name,
      proj.category,
      proj.organization ?? '',
      proj.shortOverview,
      proj.businessContext,
      ...proj.features,
      proj.ownerContribution ?? '',
    ];
    const matchLine = corpus.find((line) => line.toLowerCase().includes(q));
    if (matchLine) {
      hits.push({
        source: `Project: ${proj.name}`,
        category: 'project',
        snippet: matchLine,
        runCommand: `projects show ${proj.id}`,
      });
    }
    for (const mod of proj.modules ?? []) {
      const mCorpus = [mod.id, mod.name, mod.category, mod.description, ...mod.features];
      const mHit = mCorpus.find((line) => line.toLowerCase().includes(q));
      if (mHit) {
        hits.push({
          source: `${proj.name} / ${mod.name}`,
          category: 'project',
          snippet: mHit,
          runCommand: `cat /home/zain/projects/${proj.id}/${mod.id}/README.md`,
        });
      }
    }
  }

  for (const group of SKILL_GROUPS) {
    for (const item of group.items) {
      if (item.name.toLowerCase().includes(q) || item.context.toLowerCase().includes(q)) {
        hits.push({
          source: `Skill (${group.title})`,
          category: 'skill',
          snippet: `${item.name} — ${item.context}`,
          runCommand: 'skills',
        });
      }
    }
  }

  for (const ed of EDUCATION) {
    const edCorpus = [ed.institution, ed.degree, ...ed.academicFocus];
    const edHit = edCorpus.find((line) => line.toLowerCase().includes(q));
    if (edHit) {
      hits.push({
        source: `Education: ${ed.institution}`,
        category: 'education',
        snippet: edHit,
        runCommand: 'education',
      });
    }
  }

  // Also search writable workspace files if user created any
  const wsNode = state.vfs.getNode('/home/zain/workspace');
  const walkWs = (node: VfsNode, p: string) => {
    if (node.type === 'file') {
      const hitLine = node.content.split('\n').find((l) => l.toLowerCase().includes(q));
      if (hitLine) {
        hits.push({
          source: p,
          category: 'file',
          snippet: hitLine.trim(),
          runCommand: `cat ${p}`,
        });
      }
    } else if (node.type === 'dir') {
      for (const ch of Object.values(node.children)) {
        walkWs(ch, `${p}/${ch.name}`);
      }
    }
  };
  if (wsNode) walkWs(wsNode, '/home/zain/workspace');

  return hits.slice(0, 20);
}

export function runExtraCommand(
  cmdName: string,
  args: string[],
  state: ShellState
): CommandResult | null {
  const lower = cmdName.toLowerCase();

  if (lower === 'tour') {
    const stepNum = Math.min(5, Math.max(1, Number(args[0]) || 1));
    return {
      stdout: `Interactive Portfolio Tour (Step ${stepNum}/5). Use Next/Prev controls or type commands directly.`,
      stderr: '',
      exitCode: 0,
      view: { kind: 'tour', initialStep: stepNum - 1 },
    };
  }

  if (lower === 'architecture' || lower === 'arch') {
    const raw = (args[0] ?? 'showroom-os').toLowerCase();
    const target: 'showroom-os' | 'cloom' = raw.includes('cloom') ? 'cloom' : 'showroom-os';
    const textFallback =
      target === 'showroom-os'
        ? [
            'ShowroomOS System Architecture',
            '  [Showroom Hub (OIDC Catalog & Access Admin)]',
            '      ├── Kemudi ERP  (Plant Control Tower, VIN Pipeline SL01..SL06, Accounting)',
            '      ├── Showroom CRM (Leads, Follow-up, Test Drives, Quotations)',
            '      ├── Showroom HRIS (Shifts, Approvals, Payroll, Compliance, SoD)',
            '      └── Showroom WMS (Spare-part Racks/Bins, Theatre 3D — pending verification)',
          ].join('\n')
        : [
            'Cloom Manufacturing Information System (PT TRUST)',
            '  [Dashboard Kasie Cloom]',
            '      ├── Production & Machine Efficiency Monitoring',
            '      ├── Active Machine & Shift Tracking',
            '      ├── Quality Control Findings & Operator Recap',
            '      ├── Maintenance & Master Data',
            '      └── Workforce Incentives, Competency Matrix & HR Training',
          ].join('\n');
    return {
      stdout: textFallback,
      stderr: '',
      exitCode: 0,
      view: { kind: 'architecture', target },
    };
  }

  if (lower === 'pipeline' || lower === 'erp-sim') {
    return {
      stdout:
        'Kemudi ERP Vehicle Pipeline: SL01 In Transit (GR 101) -> SL02 Quarantine QC (QA32) -> SL03 Workshop Readiness -> SL04 Showroom Floor (ATP) -> SL05 Reserved SO (VA03) -> SL06 Handover (VL02N)',
      stderr: '',
      exitCode: 0,
      view: { kind: 'pipeline' },
    };
  }

  if (lower === 'search' || lower === 'rg') {
    const query = args.join(' ').trim();
    if (!query) {
      return {
        stdout: '',
        stderr: `${lower}: missing search query (e.g. ${lower} laravel, ${lower} erp, ${lower} manufacturing)`,
        exitCode: 1,
      };
    }
    const hits = searchPortfolio(query, state);
    const plain =
      hits.length > 0
        ? hits.map((h) => `[${h.category}] ${h.source}: ${h.snippet}`).join('\n')
        : `No matches found for '${query}'.`;
    return {
      stdout: plain,
      stderr: '',
      exitCode: hits.length > 0 ? 0 : 1,
      view: { kind: 'search-results', query, hits },
    };
  }

  if (lower === 'copy') {
    const target = (args[0] ?? 'email').toLowerCase();
    if (target === 'email') {
      return {
        stdout: `Copied email to clipboard: ${OWNER_PROFILE.email}`,
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'copy-text', label: 'email', text: OWNER_PROFILE.email }],
      };
    }
    if (target === 'github') {
      return {
        stdout: `Copied GitHub URL to clipboard: ${OWNER_PROFILE.githubUrl}`,
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'copy-text', label: 'GitHub URL', text: OWNER_PROFILE.githubUrl }],
      };
    }
    if (target === 'linkedin') {
      return {
        stdout: `Copied LinkedIn URL to clipboard: ${OWNER_PROFILE.linkedinUrl}`,
        stderr: '',
        exitCode: 0,
        actions: [{ type: 'copy-text', label: 'LinkedIn URL', text: OWNER_PROFILE.linkedinUrl }],
      };
    }
    return {
      stdout: '',
      stderr: `copy: unknown target '${target}'. Try: copy email | copy github | copy linkedin`,
      exitCode: 1,
    };
  }

  if (lower === 'cv') {
    return {
      stdout: 'Opening print-ready ATS CV view...',
      stderr: '',
      exitCode: 0,
      actions: [{ type: 'print-cv' }],
    };
  }

  if (lower === 'mail') {
    return {
      stdout: `Opening email composer for ${OWNER_PROFILE.email}...`,
      stderr: '',
      exitCode: 0,
      view: { kind: 'mail', initialSubject: args.join(' ') || undefined },
    };
  }

  // Tasteful developer easter eggs (honest, no fake system/hacking claims)
  if (lower === 'sudo') {
    return {
      stdout: '',
      stderr: `${ANSI.red}zain is not in the sudoers file.${ANSI.reset} This incident will be reported to /dev/null.`,
      exitCode: 1,
    };
  }

  if (lower === 'vim' || lower === 'vi' || lower === 'nvim') {
    return {
      stdout: `vim: opening... just kidding, you might never find :q!. Use 'nano workspace/notes.txt' to edit files in the sandbox.`,
      stderr: '',
      exitCode: 0,
    };
  }

  if (lower === 'emacs') {
    return {
      stdout: `emacs: this browser tab doesn't have enough RAM for an operating system inside an editor. Try 'nano workspace/notes.txt'.`,
      stderr: '',
      exitCode: 0,
    };
  }

  if (lower === 'ping') {
    const host = args[0] || 'portfolio.local';
    return {
      stdout: [
        `PING ${host} (simulated local browser terminal — no external network packets sent)`,
        `64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.1 ms`,
        `64 bytes from 127.0.0.1: icmp_seq=2 ttl=64 time=0.1 ms`,
        `--- ${host} ping statistics: 2 packets transmitted, 2 received, 0% packet loss ---`,
      ].join('\n'),
      stderr: '',
      exitCode: 0,
    };
  }

  return null;
}
