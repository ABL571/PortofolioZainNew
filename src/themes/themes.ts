export type ThemeId =
  | 'default-dark'
  | 'green'
  | 'amber'
  | 'tokyo-night'
  | 'gruvbox'
  | 'light'
  | 'monochrome';

export interface TerminalThemeSpec {
  id: ThemeId;
  label: string;
  shortName: string;
  isLight: boolean;
  ui: {
    background: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    line: string;
    foreground: string;
    bright: string;
    muted: string;
    dimmer: string;
    accent: string;
    green: string;
    yellow: string;
    red: string;
    purple: string;
    selection: string;
    glow: string;
  };
}

export const TERMINAL_THEMES: Record<ThemeId, TerminalThemeSpec> = {
  'default-dark': {
    id: 'default-dark',
    label: 'Default Dark',
    shortName: 'dark',
    isLight: false,
    ui: {
      background: '#0D1117',
      surface: '#11161E',
      surfaceElevated: '#161B22',
      border: '#30363D',
      line: 'rgba(121, 192, 255, 0.16)',
      foreground: '#C9D1D9',
      bright: '#F0F6FC',
      muted: '#8B949E',
      dimmer: '#3B434E',
      accent: '#79C0FF',
      green: '#7EE787',
      yellow: '#E3B341',
      red: '#F85149',
      purple: '#D2A8FF',
      selection: '#264F78',
      glow: 'rgba(121, 192, 255, 0.08)',
    },
  },
  green: {
    id: 'green',
    label: 'Phosphor Green',
    shortName: 'green',
    isLight: false,
    ui: {
      background: '#040704',
      surface: '#070C07',
      surfaceElevated: '#0C140C',
      border: '#27452D',
      line: 'rgba(140, 255, 160, 0.14)',
      foreground: '#9CFF9C',
      bright: '#E8FFE8',
      muted: '#418149',
      dimmer: '#27452D',
      accent: '#7ADFFF',
      green: '#9CFF9C',
      yellow: '#FFB454',
      red: '#FF6B6B',
      purple: '#FFAB70',
      selection: '#27452D',
      glow: 'rgba(110, 255, 130, 0.13)',
    },
  },
  amber: {
    id: 'amber',
    label: 'Phosphor Amber',
    shortName: 'amber',
    isLight: false,
    ui: {
      background: '#070503',
      surface: '#0D0905',
      surfaceElevated: '#161009',
      border: '#4D3B1F',
      line: 'rgba(255, 200, 120, 0.16)',
      foreground: '#FFCF8F',
      bright: '#FFF3DA',
      muted: '#93713C',
      dimmer: '#4D3B1F',
      accent: '#FFD894',
      green: '#FFF0B8',
      yellow: '#FFE9B0',
      red: '#FF8A7A',
      purple: '#FFD894',
      selection: '#4D3B1F',
      glow: 'rgba(255, 190, 110, 0.12)',
    },
  },
  'tokyo-night': {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    shortName: 'tokyo',
    isLight: false,
    ui: {
      background: '#1A1B26',
      surface: '#16161E',
      surfaceElevated: '#24283B',
      border: '#292E42',
      line: 'rgba(122, 162, 247, 0.16)',
      foreground: '#C0CAF5',
      bright: '#E0E8FF',
      muted: '#787C99',
      dimmer: '#414868',
      accent: '#7AA2F7',
      green: '#9ECE6A',
      yellow: '#E0AF68',
      red: '#F7768E',
      purple: '#BB9AF7',
      selection: '#33467C',
      glow: 'rgba(122, 162, 247, 0.08)',
    },
  },
  gruvbox: {
    id: 'gruvbox',
    label: 'Gruvbox',
    shortName: 'gruvbox',
    isLight: false,
    ui: {
      background: '#282828',
      surface: '#1D2021',
      surfaceElevated: '#3C3836',
      border: '#504945',
      line: 'rgba(235, 219, 178, 0.14)',
      foreground: '#EBDBB2',
      bright: '#FBF1C7',
      muted: '#A89984',
      dimmer: '#504945',
      accent: '#83A598',
      green: '#B8BB26',
      yellow: '#FABD2F',
      red: '#FB4934',
      purple: '#D3869B',
      selection: '#504945',
      glow: 'rgba(250, 189, 47, 0.06)',
    },
  },
  light: {
    id: 'light',
    label: 'Light',
    shortName: 'light',
    isLight: true,
    ui: {
      background: '#FFFFFF',
      surface: '#F6F8FA',
      surfaceElevated: '#EAEEF2',
      border: '#D0D7DE',
      line: 'rgba(9, 105, 218, 0.14)',
      foreground: '#1F2328',
      bright: '#0A0C10',
      muted: '#656D76',
      dimmer: '#D0D7DE',
      accent: '#0969DA',
      green: '#116329',
      yellow: '#9A6700',
      red: '#CF222E',
      purple: '#8250DF',
      selection: '#B6E3FF',
      glow: 'none',
    },
  },
  monochrome: {
    id: 'monochrome',
    label: 'Monochrome',
    shortName: 'mono',
    isLight: false,
    ui: {
      background: '#0C0C0C',
      surface: '#141414',
      surfaceElevated: '#1E1E1E',
      border: '#333333',
      line: 'rgba(255, 255, 255, 0.14)',
      foreground: '#E5E5E5',
      bright: '#FFFFFF',
      muted: '#888888',
      dimmer: '#3A3A3A',
      accent: '#FFFFFF',
      green: '#E5E5E5',
      yellow: '#CCCCCC',
      red: '#F0F0F0',
      purple: '#D4D4D4',
      selection: '#404040',
      glow: 'none',
    },
  },
};

export const THEME_ORDER: ThemeId[] = [
  'default-dark',
  'green',
  'amber',
  'tokyo-night',
  'gruvbox',
  'light',
  'monochrome',
];
