export type TokenKind = 'word' | 'pipe' | 'semi' | 'and' | 'or' | 'redir-out' | 'redir-append';

export interface WordSegment {
  value: string;
  quote: 'none' | 'single' | 'double';
}

export interface Token {
  kind: TokenKind;
  value: string;
  segments?: WordSegment[];
  hasQuotes?: boolean;
}

export interface TokenizeResult {
  ok: boolean;
  tokens: Token[];
  error?: string;
}

export function tokenizeCommandLine(input: string, shell: 'bash' | 'powershell' = 'bash'): TokenizeResult {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Comment outside quotes
    if (ch === '#') {
      break;
    }

    // Operators
    if (ch === '|') {
      if (input[i + 1] === '|') {
        tokens.push({ kind: 'or', value: '||' });
        i += 2;
      } else {
        tokens.push({ kind: 'pipe', value: '|' });
        i++;
      }
      continue;
    }

    if (ch === '&') {
      if (input[i + 1] === '&') {
        tokens.push({ kind: 'and', value: '&&' });
        i += 2;
        continue;
      }
      return { ok: false, tokens: [], error: 'syntax error near unexpected token `&`' };
    }

    if (ch === ';') {
      tokens.push({ kind: 'semi', value: ';' });
      i++;
      continue;
    }

    if (ch === '>') {
      if (input[i + 1] === '>') {
        tokens.push({ kind: 'redir-append', value: '>>' });
        i += 2;
      } else {
        tokens.push({ kind: 'redir-out', value: '>' });
        i++;
      }
      continue;
    }

    // Word token (supports mixed unquoted / 'single' / "double" segments)
    const segments: WordSegment[] = [];
    let hasQuotes = false;

    while (i < len) {
      const c = input[i];
      if (/\s/.test(c) || c === '|' || c === ';' || c === '>' || (c === '&' && input[i + 1] === '&')) {
        break;
      }

      if (c === "'") {
        hasQuotes = true;
        i++;
        let seg = '';
        while (i < len && input[i] !== "'") {
          seg += input[i];
          i++;
        }
        if (i >= len) {
          return { ok: false, tokens: [], error: 'unterminated single-quoted string' };
        }
        i++; // closing '
        segments.push({ value: seg, quote: 'single' });
      } else if (c === '"') {
        hasQuotes = true;
        i++;
        let seg = '';
        while (i < len && input[i] !== '"') {
          if (shell === 'bash' && input[i] === '\\' && i + 1 < len) {
            const next = input[i + 1];
            if (next === '"' || next === '\\' || next === '$') {
              seg += next;
              i += 2;
              continue;
            }
          }
          seg += input[i];
          i++;
        }
        if (i >= len) {
          return { ok: false, tokens: [], error: 'unterminated double-quoted string' };
        }
        i++; // closing "
        segments.push({ value: seg, quote: 'double' });
      } else {
        let seg = '';
        while (i < len) {
          const uc = input[i];
          if (
            /\s/.test(uc) ||
            uc === '|' ||
            uc === ';' ||
            uc === '>' ||
            uc === "'" ||
            uc === '"' ||
            (uc === '&' && input[i + 1] === '&')
          ) {
            break;
          }
          if (shell === 'bash' && uc === '\\' && i + 1 < len) {
            seg += input[i + 1];
            i += 2;
            continue;
          }
          seg += uc;
          i++;
        }
        if (seg.length > 0) {
          segments.push({ value: seg, quote: 'none' });
        }
      }
    }

    const combined = segments.map((s) => s.value).join('');
    tokens.push({ kind: 'word', value: combined, segments, hasQuotes });
  }

  return { ok: true, tokens };
}
