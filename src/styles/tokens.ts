export const designTokens = {
  colors: {
    canvas: 'var(--ss-bg-canvas)',
    surface: 'var(--ss-bg-surface)',
    subtle: 'var(--ss-bg-subtle)',
    hover: 'var(--ss-bg-hover)',
    active: 'var(--ss-bg-active)',
    textPrimary: 'var(--ss-text-primary)',
    textSecondary: 'var(--ss-text-secondary)',
    textMuted: 'var(--ss-text-muted)',
    borderHairline: 'var(--ss-border-hairline)',
    borderSubtle: 'var(--ss-border-subtle)',
    borderDefault: 'var(--ss-border-default)',
    accentBrand: 'var(--ss-accent-brand)',
    accentPrimary: 'var(--ss-accent-primary)',
  },
  typography: {
    display: 'var(--ss-font-display)',
    body: 'var(--ss-font-body)',
    mono: 'var(--ss-font-mono)',
  },
  spacing: {
    xs: 'var(--ss-space-1)',
    sm: 'var(--ss-space-2)',
    md: 'var(--ss-space-4)',
    lg: 'var(--ss-space-6)',
    xl: 'var(--ss-space-8)',
    '2xl': 'var(--ss-space-12)',
  },
  controls: {
    sm: 'var(--ss-control-sm)',
    md: 'var(--ss-control-md)',
    lg: 'var(--ss-control-lg)',
    inputSurface:
      'rounded-md border border-zinc-200/90 bg-white text-zinc-900 placeholder:text-zinc-400 transition-[border-color,box-shadow,background-color] duration-150 hover:border-zinc-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15',
  },
  radius: {
    xs: 'var(--ss-radius-xs)',
    sm: 'var(--ss-radius-sm)',
    md: 'var(--ss-radius-md)',
    lg: 'var(--ss-radius-lg)',
    full: 'var(--ss-radius-full)',
  },
  shadows: {
    xs: 'var(--ss-shadow-xs)',
    sm: 'var(--ss-shadow-sm)',
    md: 'var(--ss-shadow-md)',
    overlay: 'var(--ss-shadow-overlay)',
  },
  transitions: {
    easeOut: 'var(--ss-ease-out)',
    fast: 'var(--ss-duration-fast)',
    normal: 'var(--ss-duration-normal)',
    slow: 'var(--ss-duration-slow)',
  },
  focus: {
    ringClass:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/90 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
    insetRingClass:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600/40',
  },
} as const;

export type DesignTokens = typeof designTokens;
