import { describe, expect, it } from 'vitest';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { executeLine } from '../shell/ShellEngine';
import type { ShellState } from '../shell/types';

function makeState(shell: 'bash' | 'powershell' = 'bash'): ShellState {
  return {
    vfs: new VirtualFileSystem(),
    shell,
    cwd: '/home/zain',
    prevCwd: '/home/zain',
    env: { USER: 'zain', HOME: '/home/zain', PWD: '/home/zain' },
    history: [],
    lastExitCode: 0,
  };
}

describe('Interactive portfolio extensions & easter eggs', () => {
  it('runs tour, architecture, pipeline, mail, copy, and printable CV commands', () => {
    const st = makeState('bash');

    const tourRes = executeLine('tour 2', st);
    expect(tourRes.exitCode).toBe(0);
    expect(tourRes.view).toEqual({ kind: 'tour', initialStep: 1 });

    const archRes = executeLine('architecture cloom', st);
    expect(archRes.exitCode).toBe(0);
    expect(archRes.view).toEqual({ kind: 'architecture', target: 'cloom' });

    const pipeRes = executeLine('pipeline', st);
    expect(pipeRes.exitCode).toBe(0);
    expect(pipeRes.view).toEqual({ kind: 'pipeline' });

    const mailRes = executeLine('mail Hello Zain', st);
    expect(mailRes.exitCode).toBe(0);
    expect(mailRes.view).toEqual({ kind: 'mail', initialSubject: 'Hello Zain' });

    const copyRes = executeLine('copy email', st);
    expect(copyRes.exitCode).toBe(0);
    expect(copyRes.actions?.[0]).toMatchObject({ type: 'copy-text', label: 'email' });

    const cvRes = executeLine('resume --print', st);
    expect(cvRes.exitCode).toBe(0);
    expect(cvRes.actions?.[0]).toEqual({ type: 'print-cv' });
  });

  it('performs global search across experience, projects, and skills', () => {
    const st = makeState('powershell');
    const hit = executeLine('search laravel', st);
    expect(hit.exitCode).toBe(0);
    expect(hit.view?.kind).toBe('search-results');
    if (hit.view?.kind === 'search-results') {
      expect(hit.view.hits.length).toBeGreaterThan(0);
    }

    const miss = executeLine('rg nonexistent_xyz_token', st);
    expect(miss.exitCode).toBe(1);
  });

  it('returns clickable dir-list view for interactive ls / dir and handles easter eggs safely', () => {
    const st = makeState('bash');
    const lsRes = executeLine('ls', st);
    expect(lsRes.view?.kind).toBe('dir-list');

    // Piped ls must NOT attach interactive TUI view
    const lsPiped = executeLine('ls | grep projects', st);
    expect(lsPiped.view).toBeUndefined();

    const sudoRes = executeLine('sudo rm something', st);
    expect(sudoRes.exitCode).toBe(1);
    expect(sudoRes.stderr).toContain('sudoers');

    const rootRm = executeLine('rm -rf /', st);
    expect(rootRm.exitCode).toBe(1);
    expect(rootRm.actions?.[0]).toEqual({ type: 'shake' });
  });
});
