import { describe, expect, it } from 'vitest';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { stripAnsi } from '../shell/ansi';
import { executeLine } from '../shell/ShellEngine';
import type { ShellState } from '../shell/types';
import { completeInput } from '../terminal/Autocomplete';
import { HistoryManager } from '../terminal/HistoryManager';
import { InputHandler } from '../terminal/InputHandler';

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

describe('Portfolio commands, Autocomplete & InputHandler', () => {
  it('lists projects and opens verified screenshots via open/xdg-open/gallery', () => {
    const st = makeState('bash');
    const projOut = stripAnsi(executeLine('projects', st).stdout);
    expect(projOut).toContain('showroom-os');
    expect(projOut).toContain('hunirasa-erp');
    expect(projOut).toContain('cloom');
    expect(projOut).toContain('citizen-reporting-ai');

    const openRes = executeLine('open projects/showroom-os/erp/screenshots/erp.webp', st);
    expect(openRes.exitCode).toBe(0);
    expect(openRes.actions?.[0]).toMatchObject({ type: 'open-viewer' });

    const xdgRes = executeLine('xdg-open projects/cloom/screenshots/dashboard.webp', st);
    expect(xdgRes.actions?.[0]).toMatchObject({ type: 'open-viewer' });

    const wmsEmpty = executeLine('projects show showroom-os', st);
    expect(stripAnsi(wmsEmpty.stdout)).toContain('Kemudi ERP');
    expect(stripAnsi(wmsEmpty.stdout)).toContain('pending verification');
  });

  it('supports Tab completion for commands and VFS paths', () => {
    const vfs = new VirtualFileSystem();
    const cmdComp = completeInput('proj', 4, 'bash', vfs, '/home/zain');
    expect(cmdComp.completedLine).toBe('projects ');

    const pathComp = completeInput('cd projects/show', 16, 'bash', vfs, '/home/zain');
    expect(pathComp.completedLine).toBe('cd projects/showroom-os/');
  });

  it('supports history navigation, reverse search, and readline shortcuts', () => {
    const hm = new HistoryManager(['about', 'projects show cloom', 'skills']);
    const ih = new InputHandler(hm);
    const ctx = { shell: 'bash' as const, vfs: new VirtualFileSystem(), cwd: '/home/zain' };

    expect(ih.handleSequence('\x1b[A', ctx).line).toBe('skills');
    expect(ih.handleSequence('\x1b[A', ctx).line).toBe('projects show cloom');
    expect(ih.handleSequence('\x1b[B', ctx).line).toBe('skills');

    // Ctrl+A, Ctrl+K, Ctrl+U, Ctrl+W
    ih.handleSequence('\x01', ctx);
    expect(ih.getCursor()).toBe(0);
    ih.handleSequence('\x05', ctx);
    expect(ih.getCursor()).toBe(6);
    ih.handleSequence('\x17', ctx);
    expect(ih.getLine()).toBe('');

    // Ctrl+R reverse search
    ih.handleSequence('\x12', ctx);
    const search = ih.handleSequence('cloom', ctx);
    expect(search.line).toBe('projects show cloom');
    expect(search.searchPrompt).toContain('projects show cloom');
  });

  it('provides inline ghost autosuggestion and accepts it on Right Arrow at EOL', () => {
    const hm = new HistoryManager([]);
    const ih = new InputHandler(hm);
    const ctx = { shell: 'bash' as const, vfs: new VirtualFileSystem(), cwd: '/home/zain' };

    ih.handleSequence('ab', ctx);
    expect(ih.getGhost('bash')).toBe('out');
    const accepted = ih.handleSequence('\x1b[C', ctx);
    expect(accepted.line).toBe('about');
  });
});
