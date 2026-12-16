import { TERMINAL_THEMES, THEME_ORDER, type ThemeId } from '../../themes/themes';
import type { CommandResult } from '../types';

export function runUiUtilityCommand(name: string, args: string[]): CommandResult | null {
  const lower = name.toLowerCase();

  if (lower === 'theme') {
    const target = (args[0] ?? '').toLowerCase() as ThemeId;
    if (!target) {
      return {
        stdout: `Available themes: ${THEME_ORDER.join(', ')}\nUsage: theme <name>`,
        stderr: '',
        exitCode: 0,
      };
    }
    if (!TERMINAL_THEMES[target]) {
      return {
        stdout: '',
        stderr: `theme: unknown theme '${args[0]}'. Available: ${THEME_ORDER.join(', ')}`,
        exitCode: 1,
      };
    }
    return {
      stdout: `Theme switched to ${TERMINAL_THEMES[target].label} (${target}).`,
      stderr: '',
      exitCode: 0,
      actions: [{ type: 'set-theme', themeId: target }],
    };
  }

  if (lower === 'sound') {
    const mode = (args[0] ?? '').toLowerCase();
    if (mode !== 'on' && mode !== 'off') {
      return {
        stdout: 'Usage: sound <on|off>',
        stderr: '',
        exitCode: mode ? 1 : 0,
      };
    }
    return {
      stdout: `Keypress sound: ${mode}.`,
      stderr: '',
      exitCode: 0,
      actions: [{ type: 'set-sound', enabled: mode === 'on' }],
    };
  }

  if (lower === 'scanlines' || lower === 'crt') {
    const mode = (args[0] ?? '').toLowerCase();
    if (mode !== 'on' && mode !== 'off') {
      return {
        stdout: `Usage: ${lower} <on|off>`,
        stderr: '',
        exitCode: mode ? 1 : 0,
      };
    }
    return {
      stdout: `CRT scanlines: ${mode}.`,
      stderr: '',
      exitCode: 0,
      actions: [{ type: 'set-crt', enabled: mode === 'on' }],
    };
  }

  return null;
}
