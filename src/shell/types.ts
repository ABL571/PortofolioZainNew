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
  | { type: 'set-crt'; enabled: boolean };

export type PsObject = Record<string, string | number | boolean>;

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  actions?: ShellAction[];
  objects?: PsObject[];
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
