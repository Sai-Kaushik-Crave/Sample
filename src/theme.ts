import { createContext, useContext } from 'react';

/** In the order the theme button cycles through them. */
export const THEMES = ['classic', 'sketch', 'casefile', 'neon'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_NAMES: Record<Theme, string> = { classic: 'Classic', sketch: 'Sketch', casefile: 'Case File', neon: 'Neon Noir' };

export const nextTheme = (theme: Theme): Theme => THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];

/** The active theme, for the few pieces that behave differently per theme (most differences are CSS). */
export const ThemeContext = createContext<Theme>('classic');

export const useTheme = () => useContext(ThemeContext);
