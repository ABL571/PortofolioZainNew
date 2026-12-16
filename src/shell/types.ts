import type { VirtualFileSystem } from '../filesystem/VirtualFileSystem';
import type { ProjectScreenshot } from '../portfolio/types';
import type { ThemeId } from '../themes/themes';

export type ShellType = 'bash' | 'powershell';

export type ShellAction =
  | { type: 'clear' }
  | { type: 'open-viewer'; screenshots: ProjectScreenshot[]; initialIndex: number }
  | { type: 'open-editor'; filePath: string; initialContent: string }
  | { type: 'open-url'; url: string }
  | { type: 'switch-shell'; shell: ShellType }
  | { type: 'set-theme'; themeId: ThemeId }
  | { type: 'set-sound'; enabled: boolean }
  | { type: 'set-crt'; enabled: boolean }
  | { type: 'copy-text'; label: string; text: string }
  | { type: 'print-cv' }
  | { type: 'shake' };

export type PsObject = Record<string, string | number | boolean>;

export interface DirListItem {
  name: string;
  type: 'dir' | 'file' | 'image';
  size: number;
  mode: string;
  modifiedAt: string;
  fullPath: string;
}

export interface SearchHit {
  source: string;
  category: 'project' | 'experience' | 'skill' | 'education' | 'file';
  snippet: string;
  runCommand: string;
}

export type TuiViewPayload =
  | { kind: 'about' }
  | { kind: 'experience' }
  | { kind: 'education' }
  | { kind: 'skills' }
  | { kind: 'contact' }
  | { kind: 'projects-list' }
  | { kind: 'project-detail'; projectId: string }
  | { kind: 'fastfetch'; shell: ShellType }
  | { kind: 'help'; shell: ShellType }
  | { kind: 'tour'; initialStep: number }
  | { kind: 'dir-list'; cwd: string; targetPath: string; shell: ShellType; items: DirListItem[] }
  | { kind: 'architecture'; target: 'showroom-os' | 'cloom' }
  | { kind: 'pipeline' }
  | { kind: 'search-results'; query: string; hits: SearchHit[] }
  | { kind: 'mail'; initialSubject?: string };

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  actions?: ShellAction[];
  objects?: PsObject[];
  view?: TuiViewPayload;
}

export interface ShellState {
  vfs: VirtualFileSystem;
  shell: ShellType;
  cwd: string;
  prevCwd: string;
  env: Record<string, string>;
  history: string[];
  lastExitCode: number;
}
