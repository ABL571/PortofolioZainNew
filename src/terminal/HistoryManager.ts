export class HistoryManager {
  private entries: string[];
  private cursor: number;
  private draft = '';

  constructor(initial: string[] = []) {
    this.entries = [...initial];
    this.cursor = this.entries.length;
  }

  sync(entries: string[]): void {
    this.entries = [...entries];
    this.cursor = this.entries.length;
  }

  getEntries(): string[] {
    return this.entries;
  }

  push(command: string): void {
    const trimmed = command.trim();
    if (!trimmed) return;
    if (this.entries[this.entries.length - 1] !== trimmed) {
      this.entries.push(trimmed);
    }
    this.cursor = this.entries.length;
    this.draft = '';
  }

  previous(currentLine: string): string | null {
    if (this.entries.length === 0) return null;
    if (this.cursor === this.entries.length) {
      this.draft = currentLine;
    }
    if (this.cursor > 0) {
      this.cursor--;
      return this.entries[this.cursor];
    }
    return this.entries[0] ?? null;
  }

  next(): string | null {
    if (this.cursor >= this.entries.length) return null;
    this.cursor++;
    if (this.cursor === this.entries.length) {
      return this.draft;
    }
    return this.entries[this.cursor] ?? '';
  }

  resetCursor(): void {
    this.cursor = this.entries.length;
    this.draft = '';
  }

  reverseSearch(query: string, startIndex?: number): { match: string; index: number } | null {
    if (!query) return null;
    const from = startIndex !== undefined ? Math.min(startIndex, this.entries.length - 1) : this.entries.length - 1;
    const lower = query.toLowerCase();
    for (let i = from; i >= 0; i--) {
      if (this.entries[i].toLowerCase().includes(lower)) {
        return { match: this.entries[i], index: i };
      }
    }
    return null;
  }
}
