import { useEffect, useRef, useState } from 'react';
import { useTerminalStore } from '../store/useTerminalStore';

export function NanoEditor() {
  const editor = useTerminalStore((s) => s.editor);
  const closeEditor = useTerminalStore((s) => s.closeEditor);
  const saveEditorFile = useTerminalStore((s) => s.saveEditorFile);

  const [text, setText] = useState(editor?.content ?? '');
  const [status, setStatus] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (editor) {
      setText(editor.content);
      setStatus('');
      textareaRef.current?.focus();
    }
  }, [editor]);

  if (!editor) return null;

  const handleSave = () => {
    const res = saveEditorFile(editor.filePath, text);
    if (res.ok) {
      setStatus(`Saved ${editor.filePath}`);
    } else {
      setStatus(`Error: ${res.error}`);
    }
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Editing ${editor.filePath}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeEditor();
        } else if (e.ctrlKey && e.key.toLowerCase() === 'o') {
          e.preventDefault();
          handleSave();
        } else if (e.ctrlKey && e.key.toLowerCase() === 'x') {
          e.preventDefault();
          closeEditor();
        }
      }}
    >
      <div className="nano-window">
        <div className="nano-header">
          <span>GNU nano (virtual) — {editor.filePath}</span>
          <span className="nano-status">{status || 'Modified in workspace'}</span>
        </div>
        <textarea
          ref={textareaRef}
          className="nano-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          aria-label={`File contents of ${editor.filePath}`}
        />
        <div className="nano-footer">
          <button type="button" className="tb-btn" onClick={handleSave}>
            ^O Save
          </button>
          <button type="button" className="tb-btn" onClick={closeEditor}>
            ^X / Esc Close
          </button>
        </div>
      </div>
    </div>
  );
}
