export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  blue: '\x1b[38;2;121;192;255m',
  green: '\x1b[38;2;126;231;135m',
  yellow: '\x1b[38;2;227;179;65m',
  red: '\x1b[38;2;248;81;73m',
  purple: '\x1b[38;2;210;168;255m',
  muted: '\x1b[38;2;139;148;158m',
  fg: '\x1b[38;2;201;209;217m',
} as const;

// eslint-disable-next-line no-control-regex
const ANSI_PATTERN = /\x1b\[[0-9;]*m/g;

export function stripAnsi(text: string): string {
  return text.replace(ANSI_PATTERN, '');
}
