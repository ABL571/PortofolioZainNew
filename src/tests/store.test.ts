import { beforeEach, describe, expect, it } from 'vitest';
import { useTerminalStore } from '../store/useTerminalStore';

describe('useTerminalStore session & workspace management', () => {
  beforeEach(() => {
    localStorage.clear();
    useTerminalStore.getState().resetAllSession();
  });

  it('creates, switches, updates shell, and closes terminal tabs', () => {
    const store = useTerminalStore.getState();
    expect(store.tabs).toHaveLength(1);
    expect(store.tabs[0].shell).toBe('bash');

    store.createTab('powershell');
    const afterCreate = useTerminalStore.getState();
    expect(afterCreate.tabs).toHaveLength(2);
    expect(afterCreate.activeTabId).toBe(afterCreate.tabs[1].id);
    expect(afterCreate.tabs[1].shell).toBe('powershell');

    afterCreate.setTabShell(afterCreate.tabs[0].id, 'powershell');
    expect(useTerminalStore.getState().tabs[0].shell).toBe('powershell');

    afterCreate.closeTab(afterCreate.tabs[1].id);
    expect(useTerminalStore.getState().tabs).toHaveLength(1);
  });

  it('manages themes, font size bounds, viewer focus restoration, and workspace reset', () => {
    const store = useTerminalStore.getState();
    store.setTheme('gruvbox');
    store.setFontSize(25);
    expect(useTerminalStore.getState().themeId).toBe('gruvbox');
    expect(useTerminalStore.getState().fontSize).toBe(20);

    const beforeFocus = useTerminalStore.getState().focusNonce;
    store.openViewer(
      [
        {
          id: 'test',
          filename: 'erp.webp',
          path: '/portfolio/sanitized/kemudi-erp.webp',
          vfsPath: '/home/zain/projects/showroom-os/erp/screenshots/erp.webp',
          caption: 'Kemudi ERP',
          altText: 'Kemudi ERP',
        },
      ],
      0
    );
    expect(useTerminalStore.getState().viewer?.screenshots).toHaveLength(1);
    store.closeViewer();
    expect(useTerminalStore.getState().viewer).toBeNull();
    expect(useTerminalStore.getState().focusNonce).toBeGreaterThan(beforeFocus);

    // Write file to workspace then reset workspace
    store.vfs.writeFile('workspace/temp.txt', '/home/zain', '123');
    store.syncWorkspace();
    expect(store.vfs.getNode('/home/zain/workspace/temp.txt')).not.toBeNull();
    store.resetWorkspace();
    expect(useTerminalStore.getState().vfs.getNode('/home/zain/workspace/temp.txt')).toBeNull();
    expect(useTerminalStore.getState().vfs.getNode('/home/zain/about.txt')).not.toBeNull();
  });
});
