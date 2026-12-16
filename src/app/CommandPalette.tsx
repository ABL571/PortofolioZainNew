import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMAND_CATALOG } from '../shell/commands/suggest';
import { useTerminalStore } from '../store/useTerminalStore';

export function CommandPalette() {
  const open = useTerminalStore((s) => s.paletteOpen);
  const tabs = useTerminalStore((s) => s.tabs);
  const activeTabId = useTerminalStore((s) => s.activeTabId);
  const setPaletteOpen = useTerminalStore((s) => s.setPaletteOpen);
  const dispatchCommand = useTerminalStore((s) => s.dispatchCommand);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeShell = (tabs.find((t) => t.id === activeTabId) ?? tabs[0])?.shell ?? 'bash';

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = COMMAND_CATALOG.filter((c) => c.shells.includes(activeShell));
    if (!q) return list;
    return list.filter(
      (c) =>
        c.command.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [query, activeShell]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const runSelected = (idx: number) => {
    const target = items[idx];
    if (target) {
      dispatchCommand(target.command);
    }
  };

  return (
    <div
      className="palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      data-testid="command-palette"
      onClick={() => setPaletteOpen(false)}
    >
      <div
        className="palette-window"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            setPaletteOpen(false);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((i) =>
              items.length ? (i - 1 + items.length) % items.length : 0
            );
          } else if (e.key === 'Enter') {
            e.preventDefault();
            runSelected(selectedIndex);
          }
        }}
      >
        <div className="palette-input-row">
          <span className="palette-prompt">&gt;</span>
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter commands (e.g. about, showroom, gallery, experience)..."
            aria-label="Filter terminal commands"
          />
          <span className="palette-esc-hint">ESC</span>
        </div>

        <ul className="palette-list" role="listbox" aria-label="Matching commands">
          {items.length === 0 ? (
            <li className="palette-empty">No matching commands</li>
          ) : (
            items.map((item, idx) => (
              <li
                key={item.command}
                role="option"
                aria-selected={idx === selectedIndex}
                className={`palette-item ${idx === selectedIndex ? 'is-selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => runSelected(idx)}
              >
                <span className="palette-cmd">{item.command}</span>
                <span className="palette-desc">{item.description}</span>
              </li>
            ))
          )}
        </ul>

        <div className="palette-footer">
          <span>↑↓ navigate</span>
          <span>Enter execute in terminal</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
