import { describe, expect, it } from 'vitest';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { expandToken, parseCommandLine } from '../shell/parser/CommandParser';
import { tokenizeCommandLine } from '../shell/parser/Tokenizer';

describe('Tokenizer & CommandParser', () => {
  it('tokenizes single and double quoted strings with spaces', () => {
    const res = tokenizeCommandLine(`echo "hello world" 'single $USER' plain\\ arg`);
    expect(res.ok).toBe(true);
    expect(res.tokens.map((t) => t.value)).toEqual([
      'echo',
      'hello world',
      'single $USER',
      'plain arg',
    ]);
  });

  it('rejects unterminated quotes cleanly', () => {
    const res = tokenizeCommandLine('echo "unclosed');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('unterminated');
  });

  it('parses pipelines, redirections, and chained operators', () => {
    const parsed = parseCommandLine('cat about.txt | grep -i net > workspace/out.txt && wc -l workspace/out.txt; pwd || echo fail');
    expect(parsed.ok).toBe(true);
    expect(parsed.statements).toHaveLength(4);
    expect(parsed.statements[0].pipeline.commands).toHaveLength(2);
    expect(parsed.statements[0].pipeline.commands[1].redirection).toEqual({
      mode: 'overwrite',
      target: 'workspace/out.txt',
    });
    expect(parsed.statements[1].operator).toBe('and');
    expect(parsed.statements[2].operator).toBe('semi');
    expect(parsed.statements[3].operator).toBe('or');
  });

  it('expands env variables in double quotes and preserves single quotes in bash', () => {
    const vfs = new VirtualFileSystem();
    const env = { USER: 'zain', HOME: '/home/zain' };
    const tokRes = tokenizeCommandLine(`"$USER" '$USER' $?`);
    expect(tokRes.ok).toBe(true);
    const expanded = tokRes.tokens.flatMap((t) =>
      expandToken(t, env, 42, 'bash', vfs, '/home/zain', false)
    );
    expect(expanded).toEqual(['zain', '$USER', '42']);
  });
});
