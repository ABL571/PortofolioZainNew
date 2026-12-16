import { Fragment, type ReactNode } from 'react';

interface AnsiSegment {
  text: string;
  classes: string[];
}

const ANSI_TOKEN_RE = /\x1b\[([0-9;]*)m/g;
const URL_RE = /(https?:\/\/[^\s<>"')]+)/g;
const CLICKABLE_CMD_RE =
  /\b(about|experience|projects show showroom-os|projects show cloom|projects show hunirasa-erp|projects show citizen-reporting-ai|projects|gallery showroom-os|gallery cloom|skills|education|contact|resume|help|fastfetch|cd projects\/showroom-os)\b/g;

function mapSgrCode(params: string, current: string[]): string[] {
  if (!params || params === '0') return [];
  const next = new Set(current);
  const parts = params.split(';');
  if (parts[0] === '38' && parts[1] === '2') {
    const rgb = `${parts[2]},${parts[3]},${parts[4]}`;
    next.delete('c-blue');
    next.delete('c-green');
    next.delete('c-yellow');
    next.delete('c-red');
    next.delete('c-purple');
    next.delete('c-muted');
    next.delete('c-fg');
    if (rgb === '121,192,255') next.add('c-blue');
    else if (rgb === '126,231,135') next.add('c-green');
    else if (rgb === '227,179,65') next.add('c-yellow');
    else if (rgb === '248,81,73') next.add('c-red');
    else if (rgb === '210,168,255') next.add('c-purple');
    else if (rgb === '139,148,158') next.add('c-muted');
    else next.add('c-fg');
    return Array.from(next);
  }
  for (const p of parts) {
    if (p === '1') next.add('c-bold');
    else if (p === '2') next.add('c-muted');
    else if (p === '0') return [];
  }
  return Array.from(next);
}

export function parseAnsiSegments(input: string): AnsiSegment[] {
  const segments: AnsiSegment[] = [];
  let classes: string[] = [];
  let lastIdx = 0;

  ANSI_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ANSI_TOKEN_RE.exec(input)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: input.slice(lastIdx, match.index), classes });
    }
    classes = mapSgrCode(match[1], classes);
    lastIdx = ANSI_TOKEN_RE.lastIndex;
  }
  if (lastIdx < input.length) {
    segments.push({ text: input.slice(lastIdx), classes });
  }
  return segments;
}

function renderTextWithLinksAndCmds(
  text: string,
  onRunCommand?: (cmd: string) => void
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const urlParts = text.split(URL_RE);

  urlParts.forEach((part, uIdx) => {
    if (!part) return;
    if (/^https?:\/\//.test(part)) {
      nodes.push(
        <a key={`u-${uIdx}`} href={part} target="_blank" rel="noopener noreferrer">
          {part}
        </a>
      );
      return;
    }
    if (!onRunCommand) {
      nodes.push(<Fragment key={`t-${uIdx}`}>{part}</Fragment>);
      return;
    }

    let last = 0;
    CLICKABLE_CMD_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    let cIdx = 0;
    while ((m = CLICKABLE_CMD_RE.exec(part)) !== null) {
      if (m.index > last) {
        nodes.push(<Fragment key={`p-${uIdx}-${cIdx++}`}>{part.slice(last, m.index)}</Fragment>);
      }
      const cmd = m[1];
      nodes.push(
        <button
          key={`cmd-${uIdx}-${cIdx++}`}
          type="button"
          className="inline-cmd-link"
          onClick={(e) => {
            e.stopPropagation();
            onRunCommand(cmd);
          }}
          title={`Run '${cmd}'`}
        >
          {cmd}
        </button>
      );
      last = CLICKABLE_CMD_RE.lastIndex;
    }
    if (last < part.length) {
      nodes.push(<Fragment key={`p-${uIdx}-${cIdx++}`}>{part.slice(last)}</Fragment>);
    }
  });

  return nodes;
}

export function AnsiText({
  text,
  onRunCommand,
  interactive = false,
}: {
  text: string;
  onRunCommand?: (cmd: string) => void;
  interactive?: boolean;
}) {
  const segs = parseAnsiSegments(text);
  return (
    <>
      {segs.map((seg, idx) => (
        <span key={idx} className={seg.classes.join(' ') || undefined}>
          {renderTextWithLinksAndCmds(seg.text, interactive ? onRunCommand : undefined)}
        </span>
      ))}
    </>
  );
}
