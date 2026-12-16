import type { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import { getInlineGhostSuggestion } from '../shell/commands/suggest';
import type { ShellType } from '../shell/types';
import { completeInput } from './Autocomplete';
import type { HistoryManager } from './HistoryManager';

export interface InputEffect {
  type:
    | 'render'
    | 'submit'
    | 'continue-multiline'
    | 'interrupt'
    | 'clear'
    | 'candidates'
    | 'noop';
  line?: string;
  cursor?: number;
  submittedText?: string;
  candidates?: string[];
  searchPrompt?: string;
}

function hasUnclosedQuotesOrTrailingSlash(text: string): boolean {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && !inSingle && i + 1 < text.length) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
  }
  if (inSingle || inDouble) return true;
  return /\\$/.test(text);
}

export class InputHandler {
  private buffer = '';
  private multilinePrefix = '';
  private cursor = 0;
  private reverseSearchMode = false;
  private searchQuery = '';
  private searchIndex: number | undefined;
  private history: HistoryManager;

  constructor(history: HistoryManager) {
    this.history = history;
  }

  getLine(): string {
    return this.buffer;
  }

  getCursor(): number {
    return this.cursor;
  }

  isMultiline(): boolean {
    return this.multilinePrefix.length > 0;
  }

  isReverseSearching(): boolean {
    return this.reverseSearchMode;
  }

  getGhost(shell: ShellType): string {
    if (this.reverseSearchMode || this.isMultiline()) return '';
    if (this.cursor !== this.buffer.length) return '';
    return getInlineGhostSuggestion(this.buffer, this.history.getEntries(), shell);
  }

  getReverseSearchPrompt(): string {
    const hit = this.history.reverseSearch(this.searchQuery, this.searchIndex);
    return `(reverse-i-search)\`${this.searchQuery}': ${hit ? hit.match : ''}`;
  }

  reset(): void {
    this.buffer = '';
    this.multilinePrefix = '';
    this.cursor = 0;
    this.reverseSearchMode = false;
    this.searchQuery = '';
    this.searchIndex = undefined;
    this.history.resetCursor();
  }

  handleSequence(
    data: string,
    context: { shell: ShellType; vfs: VirtualFileSystem; cwd: string }
  ): InputEffect {
    // Ctrl+C (0x03)
    if (data === '\x03') {
      if (this.reverseSearchMode) {
        this.reverseSearchMode = false;
        this.searchQuery = '';
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      const prev = this.buffer;
      this.reset();
      return { type: 'interrupt', line: prev };
    }

    // Ctrl+L (0x0c)
    if (data === '\x0c') {
      return { type: 'clear', line: this.buffer, cursor: this.cursor };
    }

    // Ctrl+R (0x12)
    if (data === '\x12') {
      if (!this.reverseSearchMode) {
        this.reverseSearchMode = true;
        this.searchQuery = '';
        this.searchIndex = undefined;
      } else {
        const hit = this.history.reverseSearch(
          this.searchQuery,
          this.searchIndex !== undefined ? this.searchIndex - 1 : undefined
        );
        if (hit) {
          this.searchIndex = hit.index;
          this.buffer = hit.match;
          this.cursor = hit.match.length;
        }
      }
      return {
        type: 'render',
        line: this.buffer,
        cursor: this.cursor,
        searchPrompt: this.getReverseSearchPrompt(),
      };
    }

    if (this.reverseSearchMode) {
      if (data === '\r' || data === '\n') {
        const hit = this.history.reverseSearch(this.searchQuery, this.searchIndex);
        if (hit) {
          this.buffer = hit.match;
          this.cursor = hit.match.length;
        }
        this.reverseSearchMode = false;
        this.searchQuery = '';
        this.searchIndex = undefined;
        return this.submitCurrentLine();
      }
      if (data === '\x1b') {
        this.reverseSearchMode = false;
        this.searchQuery = '';
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      if (data === '\x7f' || data === '\b') {
        this.searchQuery = this.searchQuery.slice(0, -1);
        this.searchIndex = undefined;
        const hit = this.history.reverseSearch(this.searchQuery);
        if (hit) {
          this.buffer = hit.match;
          this.cursor = hit.match.length;
          this.searchIndex = hit.index;
        }
        return {
          type: 'render',
          line: this.buffer,
          cursor: this.cursor,
          searchPrompt: this.getReverseSearchPrompt(),
        };
      }
      if (data.length >= 1 && data >= ' ') {
        this.searchQuery += data;
        const hit = this.history.reverseSearch(this.searchQuery);
        if (hit) {
          this.buffer = hit.match;
          this.cursor = hit.match.length;
          this.searchIndex = hit.index;
        }
        return {
          type: 'render',
          line: this.buffer,
          cursor: this.cursor,
          searchPrompt: this.getReverseSearchPrompt(),
        };
      }
    }

    // Enter
    if (data === '\r' || data === '\n') {
      return this.submitCurrentLine();
    }

    // Shift+Enter or literal newline inside pasted multiline
    if (data === '\x1b\r' || data === '\x1b\n') {
      this.multilinePrefix += `${this.buffer}\n`;
      this.buffer = '';
      this.cursor = 0;
      return { type: 'continue-multiline', line: '', cursor: 0 };
    }

    // Tab
    if (data === '\t') {
      const comp = completeInput(
        this.buffer,
        this.cursor,
        context.shell,
        context.vfs,
        context.cwd
      );
      if (comp.completedLine !== this.buffer) {
        this.buffer = comp.completedLine;
        this.cursor = comp.newCursor;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      const ghost = this.getGhost(context.shell);
      if (ghost) {
        this.buffer = this.buffer + ghost;
        this.cursor = this.buffer.length;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      if (comp.candidates.length > 1) {
        return {
          type: 'candidates',
          line: this.buffer,
          cursor: this.cursor,
          candidates: comp.candidates,
        };
      }
      return { type: 'noop' };
    }

    // Up Arrow
    if (data === '\x1b[A') {
      const prev = this.history.previous(this.buffer);
      if (prev !== null) {
        this.buffer = prev;
        this.cursor = prev.length;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Down Arrow
    if (data === '\x1b[B') {
      const next = this.history.next();
      if (next !== null) {
        this.buffer = next;
        this.cursor = next.length;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Left Arrow
    if (data === '\x1b[D') {
      if (this.cursor > 0) {
        this.cursor--;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Right Arrow (accept ghost suggestion if at end of line)
    if (data === '\x1b[C') {
      if (this.cursor < this.buffer.length) {
        this.cursor++;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      const ghost = this.getGhost(context.shell);
      if (ghost) {
        this.buffer = this.buffer + ghost;
        this.cursor = this.buffer.length;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Home / Ctrl+A
    if (data === '\x01' || data === '\x1b[H' || data === '\x1b[1~') {
      this.cursor = 0;
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // End / Ctrl+E
    if (data === '\x05' || data === '\x1b[F' || data === '\x1b[4~') {
      this.cursor = this.buffer.length;
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // Ctrl+U (delete before cursor)
    if (data === '\x15') {
      this.buffer = this.buffer.slice(this.cursor);
      this.cursor = 0;
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // Ctrl+K (delete after cursor)
    if (data === '\x0b') {
      this.buffer = this.buffer.slice(0, this.cursor);
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // Ctrl+W (delete previous word)
    if (data === '\x17') {
      const before = this.buffer.slice(0, this.cursor);
      const after = this.buffer.slice(this.cursor);
      const trimmed = before.replace(/\S+\s*$/, '');
      this.buffer = trimmed + after;
      this.cursor = trimmed.length;
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // Backspace
    if (data === '\x7f' || data === '\b') {
      if (this.cursor > 0) {
        this.buffer = this.buffer.slice(0, this.cursor - 1) + this.buffer.slice(this.cursor);
        this.cursor--;
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Delete key
    if (data === '\x1b[3~') {
      if (this.cursor < this.buffer.length) {
        this.buffer = this.buffer.slice(0, this.cursor) + this.buffer.slice(this.cursor + 1);
        return { type: 'render', line: this.buffer, cursor: this.cursor };
      }
      return { type: 'noop' };
    }

    // Ignore unhandled escape sequences
    if (data.startsWith('\x1b')) {
      return { type: 'noop' };
    }

    // Printable characters or pasted text (strip control chars except newline)
    const cleaned = data.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (cleaned.includes('\n')) {
      const lines = cleaned.split('\n');
      const last = lines.pop() ?? '';
      const full = this.multilinePrefix + this.buffer + lines.join('\n');
      this.multilinePrefix = '';
      this.buffer = last;
      this.cursor = last.length;
      if (full.trim()) {
        return { type: 'submit', submittedText: full, line: last, cursor: this.cursor };
      }
      return { type: 'render', line: this.buffer, cursor: this.cursor };
    }

    // Filter non-printable single control chars
    const printable = Array.from(cleaned)
      .filter((ch) => ch >= ' ')
      .join('');
    if (!printable) return { type: 'noop' };

    this.buffer =
      this.buffer.slice(0, this.cursor) + printable + this.buffer.slice(this.cursor);
    this.cursor += printable.length;
    return { type: 'render', line: this.buffer, cursor: this.cursor };
  }

  private submitCurrentLine(): InputEffect {
    const combined = this.multilinePrefix + this.buffer;
    if (hasUnclosedQuotesOrTrailingSlash(combined)) {
      const withoutTrailingSlash = combined.endsWith('\\') ? combined.slice(0, -1) : combined + '\n';
      this.multilinePrefix = withoutTrailingSlash;
      this.buffer = '';
      this.cursor = 0;
      return { type: 'continue-multiline', line: '', cursor: 0 };
    }
    this.multilinePrefix = '';
    this.buffer = '';
    this.cursor = 0;
    this.history.resetCursor();
    return { type: 'submit', submittedText: combined, line: '', cursor: 0 };
  }
}
