import { ThemeColorId, ThemeMode } from '../types/studysprint';

export interface ThemeColorPreset {
  id: Exclude<ThemeColorId, 'custom'>;
  label: string;
  swatch: string;
  description: string;
}

export const THEME_COLOR_PRESETS: ThemeColorPreset[] = [
  {
    id: 'aether',
    label: 'Aether Dark',
    swatch: '#6B8AFD',
    description: 'Signature deep obsidian-indigo surfaces with calm cobalt-indigo focus accents',
  },
  {
    id: 'mono',
    label: 'Black & White',
    swatch: '#111111',
    description: 'Pure monochrome white & black with zero tint',
  },
  {
    id: 'blue',
    label: 'StudySprint Blue',
    swatch: '#285A9B',
    description: 'Signature crisp white, soft-grey, and calm academic blue',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#1E7E5A',
    description: 'Calm botanical emerald palette across the app',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: '#5B4B9E',
    description: 'Restrained muted violet palette across the app',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#B44257',
    description: 'Restrained warm rose palette across the app',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#B46914',
    description: 'Restrained warm amber palette across the app',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    swatch: '#1D6F8A',
    description: 'Calm steel-teal palette across the app',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: '#475569',
    description: 'Cool neutral steel-slate palette across the app',
  },
];

export const DEFAULT_CUSTOM_THEME_HEX = '#6B8AFD';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input?: string | null): string {
  if (!input) return DEFAULT_CUSTOM_THEME_HEX;
  const trimmed = input.trim();
  const shortMatch = /^#?([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const fullMatch = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toUpperCase()}`;
  }
  return DEFAULT_CUSTOM_THEME_HEX;
}

function hexToRgb(hex: string): RGB {
  const safe = normalizeHex(hex).slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

function hslHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function rgbaFromHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const convert = (channel: number) => {
    const v = channel / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * convert(r) + 0.7152 * convert(g) + 0.0722 * convert(b);
}

export function getContrastTextColor(hex: string): string {
  return getRelativeLuminance(hex) > 0.42 ? '#050505' : '#FFFFFF';
}

export function resolveSeedHex(colorId: ThemeColorId, customHex?: string): string {
  if (colorId === 'custom') return normalizeHex(customHex);
  const match = THEME_COLOR_PRESETS.find((preset) => preset.id === colorId);
  return match ? match.swatch : '#000000';
}

export interface ComputedThemePalette {
  vars: Record<string, string>;
  metaThemeColor: string;
  accentHex: string;
  surfaceHex: string;
  canvasHex: string;
  textPrimaryHex: string;
  textMutedHex: string;
  borderHex: string;
  panelAccentHex: string;
}

export function computeThemePalette(
  mode: ThemeMode,
  colorId: ThemeColorId,
  customHex?: string
): ComputedThemePalette {
  // Flagship StudySprint X — Aether Edition (dark-first cobalt-indigo obsidian system)
  if (colorId === 'aether') {
    if (mode === 'light') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#F5F7FB',
        '--bg-secondary': '#FFFFFF',
        '--bg-surface': '#FFFFFF',
        '--bg-elevated': '#EEF1F7',
        '--bg-subtle': '#E3E8F2',
        '--text-primary': '#0F172A',
        '--text-secondary': '#334155',
        '--text-muted': '#5B6B82',
        '--border-hairline': '#D8DFEC',
        '--border-strong': '#B8C4D9',
        '--border-luminous': '#C4CFE3',
        '--accent-primary': '#2D52C4',
        '--accent-contrast': '#FFFFFF',
        '--accent-secondary': '#2342A3',
        '--accent-soft': 'rgba(45, 82, 196, 0.10)',
        '--accent-border': 'rgba(45, 82, 196, 0.28)',
        '--glow-color': 'rgba(45, 82, 196, 0.16)',
        '--glow-soft': 'rgba(45, 82, 196, 0.06)',
        '--specular-top': 'rgba(255, 255, 255, 0.94)',
        '--spotlight-radial': 'radial-gradient(ellipse 68% 52% at 12% 0%, rgba(45, 82, 196, 0.06), transparent 68%)',
        '--ambient-canvas': 'none',
        '--color-success': '#0F7A56',
        '--color-warning': '#B46914',
        '--color-error': '#B9382C',
        '--color-blue': '#2D52C4',
        '--color-purple': '#4F46E5',
        '--color-pink': '#BE185D',
        '--color-green': '#0F7A56',
        '--color-orange': '#B46914',
        '--color-cyan': '#0E7490',
        '--color-red': '#B9382C',
        '--color-indigo': '#2D52C4',
        '--shadow-soft': '0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 16px -6px rgba(15, 23, 42, 0.05)',
        '--shadow-card': '0 2px 8px rgba(15, 23, 42, 0.04), 0 14px 32px -12px rgba(15, 23, 42, 0.08)',
        '--shadow-glow-hover': '0 4px 16px rgba(45, 82, 196, 0.12), 0 12px 28px -10px rgba(15, 23, 42, 0.08)',
        '--glass-bg': 'rgba(245, 247, 251, 0.86)',
      };
      return {
        vars,
        metaThemeColor: '#F5F7FB',
        accentHex: '#2D52C4',
        surfaceHex: '#FFFFFF',
        canvasHex: '#F5F7FB',
        textPrimaryHex: '#0F172A',
        textMutedHex: '#5B6B82',
        borderHex: '#D8DFEC',
        panelAccentHex: '#2D52C4',
      };
    }

    if (mode === 'amoled') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#000000',
        '--bg-secondary': '#05070B',
        '--bg-surface': '#0A0D14',
        '--bg-elevated': '#121824',
        '--bg-subtle': '#1A2232',
        '--text-primary': '#F3F6FA',
        '--text-secondary': '#CBD5E1',
        '--text-muted': '#8C9BB2',
        '--border-hairline': 'rgba(255, 255, 255, 0.10)',
        '--border-strong': 'rgba(255, 255, 255, 0.22)',
        '--border-luminous': 'rgba(107, 138, 253, 0.24)',
        '--accent-primary': '#6B8AFD',
        '--accent-contrast': '#070A12',
        '--accent-secondary': '#8DA6FE',
        '--accent-soft': 'rgba(107, 138, 253, 0.14)',
        '--accent-border': 'rgba(107, 138, 253, 0.34)',
        '--glow-color': 'rgba(107, 138, 253, 0.24)',
        '--glow-soft': 'rgba(107, 138, 253, 0.08)',
        '--specular-top': 'rgba(255, 255, 255, 0.09)',
        '--spotlight-radial': 'radial-gradient(ellipse 66% 52% at 14% 0%, rgba(107, 138, 253, 0.10), transparent 72%)',
        '--ambient-canvas': 'radial-gradient(ellipse 72% 38% at 50% -12%, rgba(107, 138, 253, 0.07), transparent 65%)',
        '--color-success': '#34D399',
        '--color-warning': '#FBBF24',
        '--color-error': '#F87171',
        '--color-blue': '#6B8AFD',
        '--color-purple': '#A78BFA',
        '--color-pink': '#F472B6',
        '--color-green': '#34D399',
        '--color-orange': '#FBBF24',
        '--color-cyan': '#38BDF8',
        '--color-red': '#F87171',
        '--color-indigo': '#6B8AFD',
        '--shadow-soft': '0 1px 0 rgba(255, 255, 255, 0.05) inset, 0 4px 16px rgba(0, 0, 0, 0.72)',
        '--shadow-card': '0 1px 0 rgba(255, 255, 255, 0.08) inset, 0 12px 34px rgba(0, 0, 0, 0.88)',
        '--shadow-glow-hover': '0 1px 0 rgba(255, 255, 255, 0.12) inset, 0 0 24px -10px rgba(107, 138, 253, 0.24)',
        '--glass-bg': 'rgba(5, 7, 11, 0.86)',
      };
      return {
        vars,
        metaThemeColor: '#000000',
        accentHex: '#6B8AFD',
        surfaceHex: '#0A0D14',
        canvasHex: '#000000',
        textPrimaryHex: '#F3F6FA',
        textMutedHex: '#8C9BB2',
        borderHex: '#1C2434',
        panelAccentHex: '#6B8AFD',
      };
    }

    // Default Aether Dark
    const vars: Record<string, string> = {
      '--bg-canvas': '#090B10',
      '--bg-secondary': '#0D1017',
      '--bg-surface': '#111620',
      '--bg-elevated': '#181F2C',
      '--bg-subtle': '#212A3B',
      '--text-primary': '#F1F5F9',
      '--text-secondary': '#C9D4E4',
      '--text-muted': '#8C9BB2',
      '--border-hairline': 'rgba(255, 255, 255, 0.085)',
      '--border-strong': 'rgba(255, 255, 255, 0.18)',
      '--border-luminous': 'rgba(107, 138, 253, 0.22)',
      '--accent-primary': '#6B8AFD',
      '--accent-contrast': '#070A12',
      '--accent-secondary': '#8DA6FE',
      '--accent-soft': 'rgba(107, 138, 253, 0.13)',
      '--accent-border': 'rgba(107, 138, 253, 0.34)',
      '--glow-color': 'rgba(107, 138, 253, 0.22)',
      '--glow-soft': 'rgba(107, 138, 253, 0.075)',
      '--specular-top': 'rgba(255, 255, 255, 0.08)',
      '--spotlight-radial': 'radial-gradient(ellipse 68% 52% at 14% 0%, rgba(107, 138, 253, 0.10), rgba(141, 166, 254, 0.03) 45%, transparent 72%)',
      '--ambient-canvas': 'radial-gradient(ellipse 75% 40% at 50% -12%, rgba(107, 138, 253, 0.08), transparent 66%)',
      '--color-success': '#34D399',
      '--color-warning': '#FBBF24',
      '--color-error': '#F87171',
      '--color-blue': '#6B8AFD',
      '--color-purple': '#A78BFA',
      '--color-pink': '#F472B6',
      '--color-green': '#34D399',
      '--color-orange': '#FBBF24',
      '--color-cyan': '#38BDF8',
      '--color-red': '#F87171',
      '--color-indigo': '#6B8AFD',
      '--shadow-soft': '0 1px 0 rgba(255, 255, 255, 0.05) inset, 0 8px 24px -10px rgba(0, 0, 0, 0.52)',
      '--shadow-card': '0 1px 0 rgba(255, 255, 255, 0.07) inset, 0 14px 36px -14px rgba(0, 0, 0, 0.65)',
      '--shadow-glow-hover': '0 1px 0 rgba(255, 255, 255, 0.11) inset, 0 0 24px -12px rgba(107, 138, 253, 0.25), 0 16px 36px -14px rgba(0, 0, 0, 0.7)',
      '--glass-bg': 'rgba(13, 16, 23, 0.80)',
    };
    return {
      vars,
      metaThemeColor: '#090B10',
      accentHex: '#6B8AFD',
      surfaceHex: '#111620',
      canvasHex: '#090B10',
      textPrimaryHex: '#F1F5F9',
      textMutedHex: '#8C9BB2',
      borderHex: '#1E2736',
      panelAccentHex: '#6B8AFD',
    };
  }

  // Pure Black & White monochrome mode (zero hue tint)
  if (colorId === 'mono') {
    if (mode === 'light') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#FFFFFF',
        '--bg-secondary': '#FAFAFA',
        '--bg-surface': '#FFFFFF',
        '--bg-elevated': '#F4F4F5',
        '--bg-subtle': '#E9E9EC',
        '--text-primary': '#09090B',
        '--text-secondary': '#27272A',
        '--text-muted': '#5C5C66',
        '--border-hairline': '#E4E4E7',
        '--border-strong': '#A1A1AA',
        '--accent-primary': '#000000',
        '--accent-contrast': '#FFFFFF',
        '--accent-secondary': '#27272A',
        '--accent-soft': 'rgba(0, 0, 0, 0.06)',
        '--accent-border': 'rgba(0, 0, 0, 0.18)',
        '--color-success': '#059669',
        '--color-warning': '#D97706',
        '--color-error': '#DC2626',
        '--color-blue': '#18181B',
        '--color-purple': '#27272A',
        '--color-pink': '#DB2777',
        '--color-green': '#059669',
        '--color-orange': '#D97706',
        '--color-cyan': '#3F3F46',
        '--color-red': '#DC2626',
        '--color-indigo': '#000000',
        '--shadow-soft': '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 18px rgba(0, 0, 0, 0.03)',
        '--shadow-card': '0 2px 8px rgba(0, 0, 0, 0.06), 0 16px 36px rgba(0, 0, 0, 0.04)',
        '--glass-bg': 'rgba(255, 255, 255, 0.90)',
      };
      return {
        vars,
        metaThemeColor: '#FFFFFF',
        accentHex: '#000000',
        surfaceHex: '#FFFFFF',
        canvasHex: '#FFFFFF',
        textPrimaryHex: '#09090B',
        textMutedHex: '#5C5C66',
        borderHex: '#E4E4E7',
        panelAccentHex: '#111111',
      };
    }

    if (mode === 'amoled') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#000000',
        '--bg-secondary': '#050505',
        '--bg-surface': '#0A0A0A',
        '--bg-elevated': '#141414',
        '--bg-subtle': '#1F1F1F',
        '--text-primary': '#FFFFFF',
        '--text-secondary': '#E4E4E7',
        '--text-muted': '#A1A1AA',
        '--border-hairline': 'rgba(255, 255, 255, 0.14)',
        '--border-strong': 'rgba(255, 255, 255, 0.30)',
        '--accent-primary': '#FFFFFF',
        '--accent-contrast': '#000000',
        '--accent-secondary': '#D4D4D8',
        '--accent-soft': 'rgba(255, 255, 255, 0.10)',
        '--accent-border': 'rgba(255, 255, 255, 0.24)',
        '--color-success': '#34D399',
        '--color-warning': '#FBBF24',
        '--color-error': '#F87171',
        '--color-blue': '#E4E4E7',
        '--color-purple': '#D4D4D8',
        '--color-pink': '#F472B6',
        '--color-green': '#34D399',
        '--color-orange': '#FBBF24',
        '--color-cyan': '#A1A1AA',
        '--color-red': '#F87171',
        '--color-indigo': '#FFFFFF',
        '--shadow-soft': '0 2px 12px rgba(0, 0, 0, 0.85)',
        '--shadow-card': '0 8px 28px rgba(0, 0, 0, 0.92)',
        '--glass-bg': 'rgba(0, 0, 0, 0.90)',
      };
      return {
        vars,
        metaThemeColor: '#000000',
        accentHex: '#FFFFFF',
        surfaceHex: '#0A0A0A',
        canvasHex: '#000000',
        textPrimaryHex: '#FFFFFF',
        textMutedHex: '#A1A1AA',
        borderHex: '#262626',
        panelAccentHex: '#18181B',
      };
    }

    // Standard dark monochrome (black & white)
    const vars: Record<string, string> = {
      '--bg-canvas': '#09090B',
      '--bg-secondary': '#101012',
      '--bg-surface': '#111113',
      '--bg-elevated': '#1A1A1E',
      '--bg-subtle': '#242429',
      '--text-primary': '#FFFFFF',
      '--text-secondary': '#E4E4E7',
      '--text-muted': '#A1A1AA',
      '--border-hairline': 'rgba(255, 255, 255, 0.11)',
      '--border-strong': 'rgba(255, 255, 255, 0.24)',
      '--accent-primary': '#FFFFFF',
      '--accent-contrast': '#09090B',
      '--accent-secondary': '#D4D4D8',
      '--accent-soft': 'rgba(255, 255, 255, 0.08)',
      '--accent-border': 'rgba(255, 255, 255, 0.20)',
      '--color-success': '#34D399',
      '--color-warning': '#FBBF24',
      '--color-error': '#F87171',
      '--color-blue': '#E4E4E7',
      '--color-purple': '#D4D4D8',
      '--color-pink': '#F472B6',
      '--color-green': '#34D399',
      '--color-orange': '#FBBF24',
      '--color-cyan': '#A1A1AA',
      '--color-red': '#F87171',
      '--color-indigo': '#FFFFFF',
      '--shadow-soft': '0 1px 2px rgba(0, 0, 0, 0.5), 0 12px 32px rgba(0, 0, 0, 0.4)',
      '--shadow-card': '0 4px 16px rgba(0, 0, 0, 0.55), 0 20px 48px rgba(0, 0, 0, 0.45)',
      '--glass-bg': 'rgba(17, 17, 19, 0.88)',
    };
    return {
      vars,
      metaThemeColor: '#09090B',
      accentHex: '#FFFFFF',
      surfaceHex: '#111113',
      canvasHex: '#09090B',
      textPrimaryHex: '#FFFFFF',
      textMutedHex: '#A1A1AA',
      borderHex: '#27272A',
      panelAccentHex: '#18181B',
    };
  }

  // Flagship StudySprint Blue design system (exact palette from design spec)
  if (colorId === 'blue') {
    if (mode === 'light') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#F4F6F9',
        '--bg-secondary': '#FFFFFF',
        '--bg-surface': '#FFFFFF',
        '--bg-elevated': '#EDF0F5',
        '--bg-subtle': '#E3E8F0',
        '--text-primary': '#171B22',
        '--text-secondary': '#3B4454',
        '--text-muted': '#667085',
        '--border-hairline': '#D5DBE5',
        '--border-strong': '#B8C2D1',
        '--border-luminous': '#C3CEDE',
        '--accent-primary': '#285A9B',
        '--accent-contrast': '#FFFFFF',
        '--accent-secondary': '#1E467A',
        '--accent-soft': '#E5EDF8',
        '--accent-border': '#B8CEE9',
        '--glow-color': 'rgba(40, 90, 155, 0.14)',
        '--glow-soft': 'rgba(40, 90, 155, 0.05)',
        '--specular-top': 'rgba(255, 255, 255, 0.92)',
        '--spotlight-radial': 'none',
        '--ambient-canvas': 'none',
        '--color-success': '#1E7E5A',
        '--color-warning': '#B46914',
        '--color-error': '#B9382C',
        '--color-blue': '#285A9B',
        '--color-purple': '#285A9B',
        '--color-pink': '#285A9B',
        '--color-green': '#1E7E5A',
        '--color-orange': '#B46914',
        '--color-cyan': '#1D6F8A',
        '--color-red': '#B9382C',
        '--color-indigo': '#285A9B',
        '--shadow-soft': '0 1px 2px rgba(23, 27, 34, 0.04), 0 4px 12px -4px rgba(23, 27, 34, 0.05)',
        '--shadow-card': '0 2px 6px rgba(23, 27, 34, 0.04), 0 10px 26px -10px rgba(23, 27, 34, 0.08)',
        '--shadow-glow-hover': '0 4px 14px rgba(40, 90, 155, 0.1), 0 12px 28px -10px rgba(23, 27, 34, 0.09)',
        '--glass-bg': 'rgba(255, 255, 255, 0.92)',
      };
      return {
        vars,
        metaThemeColor: '#F4F6F9',
        accentHex: '#285A9B',
        surfaceHex: '#FFFFFF',
        canvasHex: '#F4F6F9',
        textPrimaryHex: '#171B22',
        textMutedHex: '#667085',
        borderHex: '#D5DBE5',
        panelAccentHex: '#285A9B',
      };
    }

    if (mode === 'amoled') {
      const vars: Record<string, string> = {
        '--bg-canvas': '#000000',
        '--bg-secondary': '#0A0D12',
        '--bg-surface': '#0F141B',
        '--bg-elevated': '#171E28',
        '--bg-subtle': '#1F2836',
        '--text-primary': '#F1F5F9',
        '--text-secondary': '#CBD5E1',
        '--text-muted': '#8E9BB0',
        '--border-hairline': '#242E3D',
        '--border-strong': '#38465C',
        '--border-luminous': '#2F3D52',
        '--accent-primary': '#5B92DC',
        '--accent-contrast': '#0A1019',
        '--accent-secondary': '#7BA9E6',
        '--accent-soft': 'rgba(91, 146, 220, 0.15)',
        '--accent-border': 'rgba(91, 146, 220, 0.35)',
        '--glow-color': 'rgba(91, 146, 220, 0.22)',
        '--glow-soft': 'rgba(91, 146, 220, 0.08)',
        '--specular-top': 'rgba(255, 255, 255, 0.08)',
        '--spotlight-radial': 'none',
        '--ambient-canvas': 'none',
        '--color-success': '#34A87E',
        '--color-warning': '#D99B3D',
        '--color-error': '#DF6A60',
        '--color-blue': '#5B92DC',
        '--color-purple': '#5B92DC',
        '--color-pink': '#5B92DC',
        '--color-green': '#34A87E',
        '--color-orange': '#D99B3D',
        '--color-cyan': '#5FA8C4',
        '--color-red': '#DF6A60',
        '--color-indigo': '#5B92DC',
        '--shadow-soft': '0 1px 3px rgba(0, 0, 0, 0.6)',
        '--shadow-card': '0 4px 16px rgba(0, 0, 0, 0.72)',
        '--shadow-glow-hover': '0 6px 20px rgba(0, 0, 0, 0.8)',
        '--glass-bg': 'rgba(10, 13, 18, 0.92)',
      };
      return {
        vars,
        metaThemeColor: '#000000',
        accentHex: '#5B92DC',
        surfaceHex: '#0F141B',
        canvasHex: '#000000',
        textPrimaryHex: '#F1F5F9',
        textMutedHex: '#8E9BB0',
        borderHex: '#242E3D',
        panelAccentHex: '#285A9B',
      };
    }

    const vars: Record<string, string> = {
      '--bg-canvas': '#0E131B',
      '--bg-secondary': '#121822',
      '--bg-surface': '#161E2B',
      '--bg-elevated': '#1E2837',
      '--bg-subtle': '#273346',
      '--text-primary': '#EDF2F7',
      '--text-secondary': '#C8D2E0',
      '--text-muted': '#8E9BB0',
      '--border-hairline': '#283447',
      '--border-strong': '#3B4B64',
      '--border-luminous': '#324158',
      '--accent-primary': '#5B92DC',
      '--accent-contrast': '#0B121D',
      '--accent-secondary': '#7EA9E3',
      '--accent-soft': 'rgba(91, 146, 220, 0.16)',
      '--accent-border': 'rgba(91, 146, 220, 0.36)',
      '--glow-color': 'rgba(91, 146, 220, 0.2)',
      '--glow-soft': 'rgba(91, 146, 220, 0.08)',
      '--specular-top': 'rgba(255, 255, 255, 0.07)',
      '--spotlight-radial': 'none',
      '--ambient-canvas': 'none',
      '--color-success': '#34A87E',
      '--color-warning': '#D99B3D',
      '--color-error': '#DF6A60',
      '--color-blue': '#5B92DC',
      '--color-purple': '#5B92DC',
      '--color-pink': '#5B92DC',
      '--color-green': '#34A87E',
      '--color-orange': '#D99B3D',
      '--color-cyan': '#5FA8C4',
      '--color-red': '#DF6A60',
      '--color-indigo': '#5B92DC',
      '--shadow-soft': '0 1px 3px rgba(0, 0, 0, 0.4)',
      '--shadow-card': '0 6px 20px -6px rgba(0, 0, 0, 0.55)',
      '--shadow-glow-hover': '0 8px 24px -6px rgba(0, 0, 0, 0.65)',
      '--glass-bg': 'rgba(18, 24, 34, 0.92)',
    };
    return {
      vars,
      metaThemeColor: '#0E131B',
      accentHex: '#5B92DC',
      surfaceHex: '#161E2B',
      canvasHex: '#0E131B',
      textPrimaryHex: '#EDF2F7',
      textMutedHex: '#8E9BB0',
      borderHex: '#283447',
      panelAccentHex: '#285A9B',
    };
  }

  // Full-app tinted color theme derived from chosen preset or custom hex
  const seedHex = resolveSeedHex(colorId, customHex);
  const hsl = rgbToHsl(hexToRgb(seedHex));
  const h = hsl.h;
  const isNeutralSeed = hsl.s < 8;
  const tintSat = isNeutralSeed ? 8 : Math.min(82, Math.max(40, hsl.s));
  const surfaceSat = isNeutralSeed ? 6 : Math.min(72, Math.max(30, tintSat * 0.82));
  const inkSat = isNeutralSeed ? 8 : Math.min(48, Math.max(22, tintSat * 0.55));

  if (mode === 'light') {
    // Full-app crisp color-washed light palette: entire app takes on the chosen color family
    const accentHex = isNeutralSeed
      ? hslHex(h, 8, Math.max(12, Math.min(28, hsl.l)))
      : hslHex(h, Math.min(90, Math.max(60, hsl.s)), Math.max(32, Math.min(48, hsl.l)));
    const accentContrast = getContrastTextColor(accentHex);
    const canvasHex = hslHex(h, surfaceSat * 0.72, 95.5);
    const secondaryHex = hslHex(h, surfaceSat * 0.65, 97.2);
    const surfaceHex = hslHex(h, surfaceSat * 0.55, 98.8);
    const elevatedHex = hslHex(h, surfaceSat * 0.75, 92.2);
    const subtleHex = hslHex(h, surfaceSat * 0.82, 87.5);
    const borderHairline = hslHex(h, surfaceSat * 0.55, 81.5);
    const borderStrong = hslHex(h, surfaceSat * 0.62, 65.0);
    const textPrimaryHex = hslHex(h, inkSat, 11.5);
    const textSecondaryHex = hslHex(h, inkSat * 0.9, 25.0);
    const textMutedHex = hslHex(h, inkSat * 0.72, 41.5);
    const panelAccentHex = hslHex(h, Math.min(85, tintSat), Math.max(24, Math.min(42, hsl.l)));

    const vars: Record<string, string> = {
      '--bg-canvas': canvasHex,
      '--bg-secondary': secondaryHex,
      '--bg-surface': surfaceHex,
      '--bg-elevated': elevatedHex,
      '--bg-subtle': subtleHex,
      '--text-primary': textPrimaryHex,
      '--text-secondary': textSecondaryHex,
      '--text-muted': textMutedHex,
      '--border-hairline': borderHairline,
      '--border-strong': borderStrong,
      '--accent-primary': accentHex,
      '--accent-contrast': accentContrast,
      '--accent-secondary': hslHex(h, Math.min(80, tintSat), 30),
      '--accent-soft': rgbaFromHex(accentHex, 0.12),
      '--accent-border': rgbaFromHex(accentHex, 0.34),
      '--color-success': '#059669',
      '--color-warning': '#D97706',
      '--color-error': '#DC2626',
      '--color-blue': accentHex,
      '--color-purple': accentHex,
      '--color-pink': accentHex,
      '--color-green': '#059669',
      '--color-orange': '#D97706',
      '--color-cyan': accentHex,
      '--color-red': '#DC2626',
      '--color-indigo': accentHex,
      '--shadow-soft': `0 1px 2px ${rgbaFromHex(accentHex, 0.08)}, 0 8px 24px ${rgbaFromHex(accentHex, 0.06)}`,
      '--shadow-card': `0 2px 10px ${rgbaFromHex(accentHex, 0.10)}, 0 18px 40px ${rgbaFromHex(accentHex, 0.07)}`,
      '--glass-bg': rgbaFromHex(canvasHex, 0.88),
    };

    return {
      vars,
      metaThemeColor: canvasHex,
      accentHex,
      surfaceHex,
      canvasHex,
      textPrimaryHex,
      textMutedHex,
      borderHex: borderHairline,
      panelAccentHex,
    };
  }

  // Dark & AMOLED full-app color-washed themes
  const isAmoled = mode === 'amoled';
  const accentHex = isNeutralSeed
    ? '#F4F4F5'
    : hslHex(h, Math.min(92, Math.max(62, hsl.s)), Math.max(58, Math.min(72, hsl.l + 12)));
  const accentContrast = getContrastTextColor(accentHex);
  const canvasHex = isAmoled ? '#000000' : hslHex(h, surfaceSat * 0.65, 5.8);
  const secondaryHex = isAmoled ? hslHex(h, surfaceSat * 0.5, 3.8) : hslHex(h, surfaceSat * 0.62, 8.2);
  const surfaceHex = isAmoled ? hslHex(h, surfaceSat * 0.55, 5.5) : hslHex(h, surfaceSat * 0.6, 10.2);
  const elevatedHex = isAmoled ? hslHex(h, surfaceSat * 0.58, 9.8) : hslHex(h, surfaceSat * 0.58, 14.5);
  const subtleHex = isAmoled ? hslHex(h, surfaceSat * 0.6, 14.5) : hslHex(h, surfaceSat * 0.55, 19.5);
  const borderHairline = rgbaFromHex(accentHex, isAmoled ? 0.24 : 0.22);
  const borderStrong = rgbaFromHex(accentHex, isAmoled ? 0.44 : 0.40);
  const textPrimaryHex = hslHex(h, Math.min(35, surfaceSat * 0.5), 96.5);
  const textSecondaryHex = hslHex(h, Math.min(38, surfaceSat * 0.55), 84.0);
  const textMutedHex = hslHex(h, Math.min(36, surfaceSat * 0.5), 67.5);
  const panelAccentHex = isNeutralSeed
    ? '#27272A'
    : hslHex(h, Math.min(82, tintSat), Math.max(24, Math.min(40, hsl.l)));

  const vars: Record<string, string> = {
    '--bg-canvas': canvasHex,
    '--bg-secondary': secondaryHex,
    '--bg-surface': surfaceHex,
    '--bg-elevated': elevatedHex,
    '--bg-subtle': subtleHex,
    '--text-primary': textPrimaryHex,
    '--text-secondary': textSecondaryHex,
    '--text-muted': textMutedHex,
    '--border-hairline': borderHairline,
    '--border-strong': borderStrong,
    '--accent-primary': accentHex,
    '--accent-contrast': accentContrast,
    '--accent-secondary': hslHex(h, Math.min(88, tintSat), 76),
    '--accent-soft': rgbaFromHex(accentHex, 0.14),
    '--accent-border': rgbaFromHex(accentHex, 0.36),
    '--color-success': '#34D399',
    '--color-warning': '#FBBF24',
    '--color-error': '#F87171',
    '--color-blue': accentHex,
    '--color-purple': accentHex,
    '--color-pink': accentHex,
    '--color-green': '#34D399',
    '--color-orange': '#FBBF24',
    '--color-cyan': accentHex,
    '--color-red': '#F87171',
    '--color-indigo': accentHex,
    '--shadow-soft': `0 2px 10px rgba(0, 0, 0, 0.55), 0 0 0 1px ${rgbaFromHex(accentHex, 0.05)}`,
    '--shadow-card': `0 8px 26px rgba(0, 0, 0, 0.65), 0 0 24px ${rgbaFromHex(accentHex, 0.08)}`,
    '--glass-bg': rgbaFromHex(canvasHex, 0.88),
  };

  return {
    vars,
    metaThemeColor: canvasHex,
    accentHex,
    surfaceHex,
    canvasHex,
    textPrimaryHex,
    textMutedHex,
    borderHex: hslHex(h, Math.min(50, surfaceSat), isAmoled ? 20 : 25),
    panelAccentHex,
  };
}

export function applyThemeToDocument(
  mode: ThemeMode,
  colorId: ThemeColorId,
  customHex?: string
): ComputedThemePalette {
  const root = document.documentElement;
  root.classList.remove('dark', 'amoled', 'light');
  root.classList.add(mode);
  root.dataset.themeColor = colorId;
  root.dataset.themeMode = mode;

  const palette = computeThemePalette(mode, colorId, customHex);
  for (const [key, value] of Object.entries(palette.vars)) {
    root.style.setProperty(key, value);
  }
  root.style.colorScheme = mode === 'light' ? 'light' : 'dark';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', palette.metaThemeColor);
  }

  return palette;
}
