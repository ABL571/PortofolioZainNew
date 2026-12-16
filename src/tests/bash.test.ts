import { describe, expect, it } from 'vitest';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { stripAnsi } from '../shell/ansi';
import { executeLine } from '../shell/ShellEngine';
import type { ShellState } from '../shell/types';

function makeBashState(): ShellState {
  return {
    vfs: new VirtualFileSystem(),
    shell: 'bash',
    cwd: '/home/zain',
    prevCwd: '/home/zain',
    env: { USER: 'zain', HOME: '/home/zain', PWD: '/home/zain', HOSTNAME: 'portfolio' },
    history: [],
    lastExitCode: 0,
  };
}

describe('BashEngine', () => {
  it('supports realistic Linux navigation, hidden files, and case-sensitive paths', () => {
    const st = makeBashState();
    expect(executeLine('whoami', st).stdout).toBe('zain');
    expect(executeLine('hostname', st).stdout).toBe('portfolio');

    const lsHidden = stripAnsi(executeLine('ls -la', st).stdout);
    expect(lsHidden).toContain('.bashrc');
    expect(lsHidden).toContain('.profile');

    const badCase = executeLine('cd Projects', st);
    expect(badCase.exitCode).toBe(1);
    expect(badCase.stderr).toContain('No such file or directory');

    expect(executeLine('cd ~/projects/showroom-os', st).exitCode).toBe(0);
    expect(executeLine('pwd', st).stdout).toBe('/home/zain/projects/showroom-os');
    expect(executeLine('cd -', st).exitCode).toBe(0);
    expect(executeLine('pwd', st).stdout).toBe('/home/zain');
  });

  it('supports pipes, grep, wc, sort, uniq, find, tree, and redirection', () => {
    const st = makeBashState();
    const piped = executeLine('cat about.txt | grep -i enterprise | wc -l', st);
    expect(piped.exitCode).toBe(0);
    expect(Number(piped.stdout.trim())).toBeGreaterThanOrEqual(1);

    const redir = executeLine('echo "line b" > workspace/s.txt && echo "line a" >> workspace/s.txt && sort workspace/s.txt', st);
    expect(redir.exitCode).toBe(0);
    expect(redir.stdout).toBe('line a\nline b');

    const roFail = executeLine('echo "x" > about.txt', st);
    expect(roFail.exitCode).toBe(1);
    expect(roFail.stderr).toContain('Permission denied');

    const found = executeLine('find projects -name "*.webp"', st);
    expect(found.exitCode).toBe(0);
    expect(found.stdout).toContain('erp.webp');
    expect(found.stdout).toContain('dashboard.webp');

    const treeOut = stripAnsi(executeLine('tree -L 2 projects/showroom-os', st).stdout);
    expect(treeOut).toContain('erp/');
    expect(treeOut).toContain('README.md');
  });

  it('returns accurate errors and exit codes for invalid commands, flags, and missing files', () => {
    const st = makeBashState();
    const unknown = executeLine('nonexistent_cmd', st);
    expect(unknown.exitCode).toBe(127);
    expect(unknown.stderr).toContain('bash: nonexistent_cmd: command not found');

    const typo = executeLine('porofolio about', st);
    expect(typo.exitCode).toBe(127);
    expect(typo.stderr).toContain('Did you mean:');
    expect(typo.stderr).toContain('portfolio');

    const badFlag = executeLine('ls -z', st);
    expect(badFlag.exitCode).toBe(2);
    expect(badFlag.stderr).toContain("invalid option -- 'z'");

    const missingFile = executeLine('cat unknown.txt', st);
    expect(missingFile.exitCode).toBe(1);
    expect(missingFile.stderr).toBe('cat: unknown.txt: No such file or directory');

    const chained = executeLine('false && echo skipped || echo recovered', st);
    expect(chained.stdout).toBe('recovered');
  });
});
