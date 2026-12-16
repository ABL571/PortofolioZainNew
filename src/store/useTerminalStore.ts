import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { HOME_POSIX } from '../filesystem/PathResolver';
import {
  VirtualFileSystem,
  type PersistedWorkspaceSnapshot,
} from '../filesystem/VirtualFileSystem';
import type { ProjectScreenshot } from '../portfolio/types';
import type { ShellType } from '../shell/types';
import { THEME_ORDER, type ThemeId } from '../themes/themes';

export interface TerminalTabState {
  id: string;
  title: string;
  shell: ShellType;
  cwd: string;
  prevCwd: string;
  env: Record<string, string>;
}

export interface ViewerState {
  screenshots: ProjectScreenshot[];
  currentIndex: number;
}

export interface EditorState {
  filePath: string;
  content: string;
}

interface PersistedSlice {
  tabs: TerminalTabState[];
  activeTabId: string;
  history: string[];
  themeId: ThemeId;
  fontSize: number;
  soundEnabled: boolean;
  crtEnabled: boolean;
  workspaceSnapshot: PersistedWorkspaceSnapshot | null;
}

interface TerminalStoreState extends PersistedSlice {
  vfs: VirtualFileSystem;
  viewer: ViewerState | null;
  editor: EditorState | null;
  accessibleViewOpen: boolean;
  printCvOpen: boolean;
  settingsOpen: boolean;
  paletteOpen: boolean;
  toast: string | null;
  shakeTick: number;
  liveInput: string;
  terminalSize: { cols: number; rows: number };
  pendingCommand: { tabId: string; command: string; nonce: number } | null;
  pendingKeyAction: { tabId: string; action: 'tab' | 'hist-up'; nonce: number } | null;
  focusNonce: number;

  createTab: (shell?: ShellType) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  setTabShell: (id: string, shell: ShellType) => void;
  updateTabState: (id: string, patch: Partial<TerminalTabState>) => void;
  pushHistory: (cmd: string) => void;
  clearHistory: () => void;
  syncWorkspace: () => void;
  resetWorkspace: () => void;
  resetAllSession: () => void;
  setTheme: (themeId: ThemeId) => void;
  cycleTheme: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setCrtEnabled: (enabled: boolean) => void;
  setFontSize: (fontSize: number) => void;
  openViewer: (screenshots: ProjectScreenshot[], initialIndex: number) => void;
  closeViewer: () => void;
  setViewerIndex: (index: number) => void;
  openEditor: (filePath: string, content: string) => void;
  closeEditor: () => void;
  saveEditorFile: (filePath: string, content: string) => { ok: boolean; error?: string };
  setAccessibleViewOpen: (open: boolean) => void;
  setPrintCvOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  showToast: (message: string) => void;
  triggerShake: () => void;
  setLiveInput: (text: string) => void;
  setTerminalSize: (cols: number, rows: number) => void;
  dispatchCommand: (command: string) => void;
  clearPendingCommand: () => void;
  dispatchKeyAction: (action: 'tab' | 'hist-up') => void;
  clearPendingKeyAction: () => void;
  requestTerminalFocus: () => void;
}

function defaultEnv(shell: ShellType): Record<string, string> {
  return {
    USER: 'zain',
    USERNAME: 'zain',
    HOSTNAME: 'portfolio',
    HOME: HOME_POSIX,
    USERPROFILE: 'C:\\Users\\Zain',
    PWD: HOME_POSIX,
    SHELL: shell === 'bash' ? '/bin/bash' : 'powershell',
    PATH: '/usr/local/bin:/usr/bin:/bin',
  };
}

function makeTab(id: string, shell: ShellType = 'bash', index = 1): TerminalTabState {
  return {
    id,
    title: `${shell} (${index})`,
    shell,
    cwd: HOME_POSIX,
    prevCwd: HOME_POSIX,
    env: defaultEnv(shell),
  };
}

let sharedVfs = new VirtualFileSystem();

export const useTerminalStore = create<TerminalStoreState>()(
  persist(
    (set, get) => ({
      tabs: [makeTab('tab-1', 'bash', 1)],
      activeTabId: 'tab-1',
      history: [],
      themeId: 'default-dark',
      fontSize: 14,
      soundEnabled: false,
      crtEnabled: false,
      workspaceSnapshot: null,
      vfs: sharedVfs,
      viewer: null,
      editor: null,
      accessibleViewOpen: false,
      printCvOpen: false,
      settingsOpen: false,
      paletteOpen: false,
      toast: null,
      shakeTick: 0,
      liveInput: '',
      terminalSize: { cols: 80, rows: 24 },
      pendingCommand: null,
      pendingKeyAction: null,
      focusNonce: 0,

      createTab: (shell = 'bash') => {
        const tabs = get().tabs;
        if (tabs.length >= 8) return;
        const nextIdx = tabs.length + 1;
        const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newTab = makeTab(id, shell, nextIdx);
        set({
          tabs: [...tabs, newTab],
          activeTabId: id,
          focusNonce: get().focusNonce + 1,
        });
      },

      closeTab: (id) => {
        const { tabs, activeTabId } = get();
        if (tabs.length <= 1) return;
        const idx = tabs.findIndex((t) => t.id === id);
        if (idx === -1) return;
        const nextTabs = tabs.filter((t) => t.id !== id);
        const nextActive =
          activeTabId === id
            ? nextTabs[Math.max(0, idx - 1)].id
            : activeTabId;
        set({
          tabs: nextTabs,
          activeTabId: nextActive,
          focusNonce: get().focusNonce + 1,
        });
      },

      setActiveTab: (id) => {
        set({ activeTabId: id, focusNonce: get().focusNonce + 1 });
      },

      setTabShell: (id, shell) => {
        set((state) => ({
          tabs: state.tabs.map((t, idx) =>
            t.id === id
              ? {
                  ...t,
                  shell,
                  title: `${shell} (${idx + 1})`,
                  env: {
                    ...t.env,
                    SHELL: shell === 'bash' ? '/bin/bash' : 'powershell',
                  },
                }
              : t
          ),
          focusNonce: state.focusNonce + 1,
        }));
      },

      updateTabState: (id, patch) => {
        set((state) => ({
          tabs: state.tabs.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }));
      },

      pushHistory: (cmd) => {
        const trimmed = cmd.trim();
        if (!trimmed) return;
        set((state) => {
          const prev = state.history;
          if (prev[prev.length - 1] === trimmed) return state;
          return { history: [...prev.slice(-499), trimmed] };
        });
      },

      clearHistory: () => set({ history: [] }),

      syncWorkspace: () => {
        const snap = get().vfs.exportSnapshot();
        set({ workspaceSnapshot: snap });
      },

      resetWorkspace: () => {
        get().vfs.resetWorkspace();
        set({
          workspaceSnapshot: get().vfs.exportSnapshot(),
          focusNonce: get().focusNonce + 1,
        });
      },

      resetAllSession: () => {
        sharedVfs = new VirtualFileSystem();
        const initialTab = makeTab('tab-1', 'bash', 1);
        set({
          vfs: sharedVfs,
          tabs: [initialTab],
          activeTabId: initialTab.id,
          history: [],
          workspaceSnapshot: null,
          themeId: 'default-dark',
          fontSize: 14,
          viewer: null,
          editor: null,
          focusNonce: get().focusNonce + 1,
        });
      },

      setTheme: (themeId) => set({ themeId }),
      cycleTheme: () => {
        const curr = get().themeId;
        const idx = THEME_ORDER.indexOf(curr);
        const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
        set({ themeId: next });
      },
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setCrtEnabled: (crtEnabled) => set({ crtEnabled }),
      setFontSize: (fontSize) =>
        set({ fontSize: Math.min(20, Math.max(11, fontSize)) }),

      openViewer: (screenshots, initialIndex) =>
        set({
          viewer: {
            screenshots,
            currentIndex: Math.min(Math.max(0, initialIndex), Math.max(0, screenshots.length - 1)),
          },
        }),

      closeViewer: () =>
        set((state) => ({ viewer: null, focusNonce: state.focusNonce + 1 })),

      setViewerIndex: (index) =>
        set((state) => {
          if (!state.viewer) return state;
          const total = state.viewer.screenshots.length;
          if (total === 0) return state;
          const wrapped = ((index % total) + total) % total;
          return { viewer: { ...state.viewer, currentIndex: wrapped } };
        }),

      openEditor: (filePath, content) => set({ editor: { filePath, content } }),

      closeEditor: () =>
        set((state) => ({ editor: null, focusNonce: state.focusNonce + 1 })),

      saveEditorFile: (filePath, content) => {
        const res = get().vfs.writeFile(filePath, '/', content);
        if (res.ok) {
          get().syncWorkspace();
        }
        return res;
      },

      setAccessibleViewOpen: (open) =>
        set((state) => ({
          accessibleViewOpen: open,
          focusNonce: open ? state.focusNonce : state.focusNonce + 1,
        })),

      setPrintCvOpen: (open) =>
        set((state) => ({
          printCvOpen: open,
          focusNonce: open ? state.focusNonce : state.focusNonce + 1,
        })),

      setSettingsOpen: (open) => set({ settingsOpen: open }),

      setPaletteOpen: (open) =>
        set((state) => ({
          paletteOpen: open,
          focusNonce: open ? state.focusNonce : state.focusNonce + 1,
        })),

      showToast: (message) => {
        set({ toast: message });
        setTimeout(() => {
          if (get().toast === message) {
            set({ toast: null });
          }
        }, 2600);
      },

      triggerShake: () => set((state) => ({ shakeTick: state.shakeTick + 1 })),

      setLiveInput: (text) => set({ liveInput: text }),

      setTerminalSize: (cols, rows) => set({ terminalSize: { cols, rows } }),

      dispatchCommand: (command) =>
        set((state) => ({
          pendingCommand: {
            tabId: state.activeTabId,
            command,
            nonce: (state.pendingCommand?.nonce ?? 0) + 1,
          },
          paletteOpen: false,
          focusNonce: state.focusNonce + 1,
        })),

      clearPendingCommand: () => set({ pendingCommand: null }),

      dispatchKeyAction: (action) =>
        set((state) => ({
          pendingKeyAction: {
            tabId: state.activeTabId,
            action,
            nonce: (state.pendingKeyAction?.nonce ?? 0) + 1,
          },
          focusNonce: state.focusNonce + 1,
        })),

      clearPendingKeyAction: () => set({ pendingKeyAction: null }),

      requestTerminalFocus: () =>
        set((state) => ({ focusNonce: state.focusNonce + 1 })),
    }),
    {
      name: 'ahmad-zaini-terminal-session-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedSlice => ({
        tabs: state.tabs,
        activeTabId: state.activeTabId,
        history: state.history,
        themeId: state.themeId,
        fontSize: state.fontSize,
        soundEnabled: state.soundEnabled,
        crtEnabled: state.crtEnabled,
        workspaceSnapshot: state.workspaceSnapshot,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          sharedVfs = new VirtualFileSystem(state.workspaceSnapshot);
          state.vfs = sharedVfs;
          if (!state.tabs || state.tabs.length === 0) {
            state.tabs = [makeTab('tab-1', 'bash', 1)];
            state.activeTabId = 'tab-1';
          }
        }
      },
    }
  )
);
