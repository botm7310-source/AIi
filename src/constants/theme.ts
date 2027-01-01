import { useColorScheme } from 'react-native';

/**
 * Codex AI — glass theme.
 * Deep midnight-teal backdrop with translucent glass surfaces.
 */
const palette = {
  light: {
    primary: '#0E8F8A',
    onPrimary: '#FFFFFF',
    background: '#071A1F',
    card: 'rgba(255,255,255,0.10)',
    text: '#F4FBFA',
    muted: 'rgba(226,244,242,0.62)',
    border: 'rgba(255,255,255,0.18)',
    danger: '#FF7A7A',
    accent: '#5EEAD4',
    bubbleUser: 'rgba(94,234,212,0.20)',
    bubbleAi: 'rgba(255,255,255,0.08)',
    input: 'rgba(255,255,255,0.10)',
    glowA: '#0E8F8A',
    glowB: '#1E3A8A',
    glowC: '#0F766E',
  },
  dark: {
    primary: '#5EEAD4',
    onPrimary: '#04201E',
    background: '#04121A',
    card: 'rgba(255,255,255,0.08)',
    text: '#F4FBFA',
    muted: 'rgba(226,244,242,0.60)',
    border: 'rgba(255,255,255,0.16)',
    danger: '#FF7A7A',
    accent: '#5EEAD4',
    bubbleUser: 'rgba(94,234,212,0.18)',
    bubbleAi: 'rgba(255,255,255,0.07)',
    input: 'rgba(255,255,255,0.09)',
    glowA: '#0E8F8A',
    glowB: '#1E3A8A',
    glowC: '#0F766E',
  },
};

export type Colors = typeof palette.light;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? palette.light : palette.dark;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 14, md: 20, lg: 28, pill: 999 };
