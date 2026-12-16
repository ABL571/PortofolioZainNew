import { useEffect, useRef } from 'react';
import { useTerminalStore } from '../store/useTerminalStore';
import { TERMINAL_THEMES, type ThemeId } from '../themes/themes';

export function SettingsMenu() {
  const settingsOpen = useTerminalStore((s) => s.settingsOpen);
  const themeId = useTerminalStore((s) => s.themeId);
  const fontSize = useTerminalStore((s) => s.fontSize);
  const soundEnabled = useTerminalStore((s) => s.soundEnabled);
  const crtEnabled = useTerminalStore((s) => s.crtEnabled);

  const setTheme = useTerminalStore((s) => s.setTheme);
  const setFontSize = useTerminalStore((s) => s.setFontSize);
  const setSoundEnabled = useTerminalStore((s) => s.setSoundEnabled);
  const setCrtEnabled = useTerminalStore((s) => s.setCrtEnabled);
  const resetWorkspace = useTerminalStore((s) => s.resetWorkspace);
  const resetAllSession = useTerminalStore((s) => s.resetAllSession);
  const setSettingsOpen = useTerminalStore((s) => s.setSettingsOpen);
  const requestTerminalFocus = useTerminalStore((s) => s.requestTerminalFocus);

  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        requestTerminalFocus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen, setSettingsOpen, requestTerminalFocus]);

  if (!settingsOpen) return null;

  return (
    <div
      ref={panelRef}
      className="settings-popover"
      role="dialog"
      aria-label="Terminal settings"
    >
      <div className="settings-row">
        <label htmlFor="theme-select">Theme</label>
        <select
          id="theme-select"
          className="tb-select"
          value={themeId}
          onChange={(e) => setTheme(e.target.value as ThemeId)}
        >
          {Object.values(TERMINAL_THEMES).map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="settings-row">
        <span>Font Size</span>
        <div className="settings-font-controls">
          <button
            type="button"
            className="tb-btn"
            onClick={() => setFontSize(fontSize - 1)}
            aria-label="Decrease font size"
          >
            -
          </button>
          <span className="settings-font-val">{fontSize}px</span>
          <button
            type="button"
            className="tb-btn"
            onClick={() => setFontSize(fontSize + 1)}
            aria-label="Increase font size"
          >
            +
          </button>
        </div>
      </div>

      <div className="settings-row">
        <span>Keypress Sound</span>
        <button
          type="button"
          className="tb-btn"
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? 'on' : 'off'}
        </button>
      </div>

      <div className="settings-row">
        <span>CRT Scanlines</span>
        <button
          type="button"
          className="tb-btn"
          onClick={() => setCrtEnabled(!crtEnabled)}
        >
          {crtEnabled ? 'on' : 'off'}
        </button>
      </div>

      <div className="settings-divider" />

      <div className="settings-actions">
        <button
          type="button"
          className="tb-btn"
          onClick={() => {
            resetWorkspace();
            setSettingsOpen(false);
          }}
        >
          Reset Workspace
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => {
            resetAllSession();
            setSettingsOpen(false);
          }}
        >
          Reset Session
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => {
            setSettingsOpen(false);
            requestTerminalFocus();
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}
