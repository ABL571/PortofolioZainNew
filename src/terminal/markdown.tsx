import { Fragment, type ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <span key={idx} className="ic">
          {part.slice(1, -1)}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const href = linkMatch[2];
      const safeHref = /^https?:\/\/|^mailto:/i.test(href) ? href : '#';
      return (
        <a key={idx} href={safeHref} target="_blank" rel="noopener noreferrer">
          {linkMatch[1]}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function MarkdownView({ source }: { source: string }) {
  const lines = source.replace(/\t/g, '  ').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let para: string[] = [];
  let keyCounter = 0;

  const flushPara = () => {
    if (para.length > 0) {
      blocks.push(
        <p key={`p-${keyCounter++}`} className="mp">
          {renderInline(para.join(' '))}
        </p>
      );
      para = [];
    }
  };

  while (i < lines.length) {
    const ln = lines[i];

    const fence = ln.match(/^```(\w*)/);
    if (fence) {
      flushPara();
      const lang = fence[1] || 'text';
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i++]);
      }
      i++;
      blocks.push(
        <div key={`code-${keyCounter++}`} className="scrollx">
          <pre className="mcode">
            <span className="lang">{lang}</span>
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    const heading = ln.match(/^(#{1,4})\s+(.*)/);
    if (heading) {
      flushPara();
      const lvl = Math.min(heading[1].length, 3);
      blocks.push(
        <div key={`h-${keyCounter++}`} className={`mh${lvl}`}>
          {renderInline(heading[2])}
        </div>
      );
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) {
      flushPara();
      blocks.push(<hr key={`hr-${keyCounter++}`} className="mhr" />);
      i++;
      continue;
    }

    if (/^>/.test(ln)) {
      flushPara();
      const quotes: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) {
        quotes.push(lines[i++].replace(/^>\s?/, ''));
      }
      blocks.push(
        <blockquote key={`q-${keyCounter++}`} className="mq">
          {renderInline(quotes.join(' '))}
        </blockquote>
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(ln)) {
      flushPara();
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*]\s+(.*)/);
        if (m) {
          items.push(m[1]);
          i++;
        } else if (/^\s{2,}\S/.test(lines[i]) && items.length > 0) {
          items[items.length - 1] += ' ' + lines[i].trim();
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ul key={`ul-${keyCounter++}`} className="mul">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(ln)) {
      flushPara();
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*\d+\.\s+(.*)/);
        if (m) {
          items.push(m[1]);
          i++;
        } else if (/^\s{2,}\S/.test(lines[i]) && items.length > 0) {
          items[items.length - 1] += ' ' + lines[i].trim();
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ol key={`ol-${keyCounter++}`} className="mol">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (/^\s*$/.test(ln)) {
      flushPara();
      i++;
      continue;
    }

    para.push(ln.trim());
    i++;
  }

  flushPara();
  return <div className="mdwrap">{blocks}</div>;
}
