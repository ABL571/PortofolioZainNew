import { describe, expect, it } from 'vitest';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { buildPlainPrompt, executeLine } from '../shell/ShellEngine';
import type { ShellState } from '../shell/types';

function makePsState(): ShellState {
  return {
    vfs: new VirtualFileSystem(),
    shell: 'powershell',
    cwd: '/home/zain',
    prevCwd: '/home/zain',
    env: { USER: 'zain', USERPROFILE: 'C:\\Users\\Zain', PWD: '/home/zain' },
    history: [],
    lastExitCode: 0,
  };
}

describe('PowerShellEngine', () => {
  it('uses Windows prompt and case-insensitive commands and paths', () => {
    const st = makePsState();
    expect(buildPlainPrompt(st)).toBe('PS C:\\Users\\Zain> ');

    expect(executeLine('set-location C:\\Users\\Zain\\Projects\\SHOWROOM-OS', st).exitCode).toBe(0);
    expect(buildPlainPrompt(st)).toBe('PS C:\\Users\\Zain\\projects\\showroom-os> ');
    expect(executeLine('Test-Path .\\erp\\screenshots\\ERP.WEBP', st).stdout).toBe('True');
  });

  it('supports object-based pipeline (Get-ChildItem | Where-Object | Sort-Object | Measure-Object)', () => {
    const st = makePsState();
    const res = executeLine(
      'Get-ChildItem | Where-Object Name -like "*.md" | Sort-Object Name -Descending',
      st
    );
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('README.md');

    const count = executeLine('Get-ChildItem -Path .\\experience | Measure-Object', st);
    expect(count.exitCode).toBe(0);
    expect(count.stdout).toContain('Count    : 4');

    const sls = executeLine('Get-Content -Path .\\about.txt | Select-String -Pattern "ERP"', st);
    expect(sls.exitCode).toBe(0);
    expect(sls.stdout).toContain('ERP');
  });

  it('rejects Bash-only flags with PowerShell parameter errors and supports New-Item/Remove-Item', () => {
    const st = makePsState();
    const bashFlagErr = executeLine('ls -la', st);
    expect(bashFlagErr.exitCode).toBe(1);
    expect(bashFlagErr.stderr).toContain('parameter cannot be found');

    const createRes = executeLine('New-Item -Path .\\workspace\\ps.txt -ItemType File -Value "ps-ok"', st);
    expect(createRes.exitCode).toBe(0);
    expect(executeLine('Get-Content .\\workspace\\ps.txt', st).stdout).toBe('ps-ok');
    expect(executeLine('Remove-Item .\\workspace\\ps.txt', st).exitCode).toBe(0);

    const mkdirOk = executeLine('mkdir .\\workspace\\psdir', st);
    expect(mkdirOk.exitCode).toBe(0);
    expect(executeLine('Test-Path .\\workspace\\psdir', st).stdout).toBe('True');

    const mkdirRo = executeLine('mkdir blockeddir', st);
    expect(mkdirRo.exitCode).toBe(1);
    expect(mkdirRo.stderr).toContain('cd workspace');
  });
});
