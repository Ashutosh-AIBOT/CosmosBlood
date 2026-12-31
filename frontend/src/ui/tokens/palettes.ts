/* Typed 6-palette resolver referencing primitives.css vars (zero raw colors). */

export type PaletteId =
  | 'cosmos-clay'
  | 'obsidian-blue'
  | 'forest-moss'
  | 'amber-gold'
  | 'violet-dusk'
  | 'neutral-slate';

export type ThemeMode = 'light' | 'dark';
export type ContrastMode = 'standard' | 'high';
export type DensityMode = 'compact' | 'comfortable' | 'roomy';
export type RadiusMode = 'sharp' | 'default' | 'rounded';

export const SEMANTIC_TOKEN_KEYS = [
  '--page',
  '--sidebar',
  '--surface',
  '--raised',
  '--hover',
  '--line',
  '--selected',
  '--text',
  '--muted',
  '--primary',
  '--primary-hover',
  '--accent',
  '--user',
  '--danger',
  '--green',
  '--diff-add',
  '--diff-remove',
  '--word-change',
  '--syntax-keyword',
  '--syntax-string',
  '--syntax-number',
  '--syntax-property',
] as const;

export type SemanticTokenKey = (typeof SEMANTIC_TOKEN_KEYS)[number];

export interface AppearanceVarsInput {
  palette: PaletteId;
  theme: ThemeMode;
  contrast: ContrastMode;
  density: DensityMode;
  radius: RadiusMode;
  customOverrides?: Partial<Record<SemanticTokenKey, string>>;
}

export const PALETTE_IDS: readonly PaletteId[] = [
  'cosmos-clay',
  'obsidian-blue',
  'forest-moss',
  'amber-gold',
  'violet-dusk',
  'neutral-slate',
] as const;

const PALETTE_PREFIX: Record<PaletteId, string> = {
  'cosmos-clay': 'clay',
  'obsidian-blue': 'blue',
  'forest-moss': 'moss',
  'amber-gold': 'amber',
  'violet-dusk': 'violet',
  'neutral-slate': 'slate',
};

const DENSITY_VARS: Record<DensityMode, Record<string, string>> = {
  compact: {
    '--fs-base': '13px',
    '--fs-code': '12px',
    '--lh-body': '1.4',
    '--titlebar': '34px',
    '--control': '28px',
    '--w-sidebar': '220px',
  },
  comfortable: {
    '--fs-base': '14px',
    '--fs-code': '13px',
    '--lh-body': '1.5',
    '--titlebar': '38px',
    '--control': '32px',
    '--w-sidebar': '248px',
  },
  roomy: {
    '--fs-base': '15px',
    '--fs-code': '14px',
    '--lh-body': '1.62',
    '--titlebar': '42px',
    '--control': '36px',
    '--w-sidebar': '272px',
  },
};

const RADIUS_VARS: Record<RadiusMode, Record<string, string>> = {
  sharp: { '--r-xs': '2px', '--r-sm': '2px', '--r-md': '4px', '--r-lg': '4px', '--r-xl': '6px' },
  default: { '--r-xs': '4px', '--r-sm': '6px', '--r-md': '8px', '--r-lg': '12px', '--r-xl': '16px' },
  rounded: { '--r-xs': '6px', '--r-sm': '10px', '--r-md': '12px', '--r-lg': '16px', '--r-xl': '22px' },
};

function buildSemanticTokens(palette: PaletteId, theme: ThemeMode): Record<SemanticTokenKey, string> {
  const p = PALETTE_PREFIX[palette];
  const t = theme === 'dark' ? 'd' : 'l';
  return {
    '--page': `var(--p-${p}-${t}-page)`,
    '--sidebar': `var(--p-${p}-${t}-sidebar)`,
    '--surface': `var(--p-${p}-${t}-surface)`,
    '--raised': `var(--p-${p}-${t}-raised)`,
    '--hover': `var(--p-${p}-${t}-hover)`,
    '--line': `var(--p-${p}-${t}-line)`,
    '--selected': `var(--p-${p}-${t}-selected)`,
    '--text': `var(--p-${p}-${t}-text)`,
    '--muted': `var(--p-${p}-${t}-muted)`,
    '--primary': `var(--p-${p}-${t}-primary)`,
    '--primary-hover': `var(--p-${p}-${t}-primary-hover)`,
    '--accent': `var(--p-${p}-${t}-accent)`,
    '--user': `var(--p-${p}-${t}-user)`,
    '--danger': `var(--p-${t}-danger)`,
    '--green': `var(--p-${t}-green)`,
    '--diff-add': `var(--p-${t}-diff-add)`,
    '--diff-remove': `var(--p-${t}-diff-remove)`,
    '--word-change': `var(--p-${t}-word-change)`,
    '--syntax-keyword': `var(--p-${t}-syn-keyword)`,
    '--syntax-string': `var(--p-${t}-syn-string)`,
    '--syntax-number': `var(--p-${t}-syn-number)`,
    '--syntax-property': `var(--p-${t}-syn-property)`,
  };
}

export function resolvePaletteTokens(input: AppearanceVarsInput): Record<string, string> {
  const semantic = buildSemanticTokens(input.palette, input.theme);
  const vars: Record<string, string> = {
    ...semantic,
    ...DENSITY_VARS[input.density],
    ...RADIUS_VARS[input.radius],
    '--focus': 'var(--primary)',
  };

  if (input.contrast === 'high') {
    const isDark = input.theme === 'dark';
    vars['--page'] = isDark ? 'var(--p-black)' : 'var(--p-white)';
    vars['--surface'] = isDark ? 'var(--p-black)' : 'var(--p-white)';
    vars['--text'] = isDark ? 'var(--p-hc-dark-text)' : 'var(--p-hc-light-text)';
    vars['--muted'] = isDark ? 'var(--p-hc-dark-muted)' : 'var(--p-hc-light-muted)';
    vars['--line'] = isDark ? 'var(--p-hc-dark-line)' : 'var(--p-hc-light-line)';
    vars['--hairline'] = vars['--line'];
  }

  if (input.customOverrides) {
    for (const [key, value] of Object.entries(input.customOverrides)) {
      if (value !== undefined) vars[key] = value;
    }
  }

  return vars;
}

export function resolveSystemTheme(prefersDark: boolean): ThemeMode {
  return prefersDark ? 'dark' : 'light';
}

export function applyAppearanceToDocument(root: HTMLElement, input: AppearanceVarsInput): void {
  root.setAttribute('data-palette', input.palette);
  root.setAttribute('data-theme', input.theme);
  root.setAttribute('data-contrast', input.contrast);
  root.setAttribute('data-density', input.density);
  root.setAttribute('data-radius', input.radius);
  root.style.colorScheme = input.theme;

  const vars = resolvePaletteTokens(input);
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
}
