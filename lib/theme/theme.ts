export type Theme = {
  name: string;
  colors: {
    background: string;
    surface: string;
    border: string;
    textPrimary: string;
    textMuted: string;
    accent: string;
    accentContrast: string;
    badge: string;
    badgeText: string;
    success: string;
    error: string;
  };
};

export const defaultTheme: Theme = {
  name: 'default',
  colors: {
    background: '#f8fafc',
    surface: '#ffffff',
    border: '#e2e8f0',
    textPrimary: '#0f172a',
    textMuted: '#475569',
    accent: '#111827',
    accentContrast: '#ffffff',
    badge: '#0ea5e9',
    badgeText: '#0b3b52',
    success: '#15803d',
    error: '#dc2626',
  },
};

export function themeVars(theme: Theme): Record<string, string> {
  return {
    '--background': theme.colors.background,
    '--foreground': theme.colors.textPrimary,
    '--tf-bg': theme.colors.background,
    '--tf-surface': theme.colors.surface,
    '--tf-border': theme.colors.border,
    '--tf-text-primary': theme.colors.textPrimary,
    '--tf-text-muted': theme.colors.textMuted,
    '--tf-accent': theme.colors.accent,
    '--tf-accent-contrast': theme.colors.accentContrast,
    '--tf-badge': theme.colors.badge,
    '--tf-badge-text': theme.colors.badgeText,
    '--tf-success': theme.colors.success,
    '--tf-error': theme.colors.error,
  };
}
