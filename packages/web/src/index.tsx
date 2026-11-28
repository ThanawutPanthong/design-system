'use client';

import { ThemeProvider, type Theme } from '@mui/material/styles';
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { availableModes, defaultMode as presetDefault, getDesignSystemTheme, systemModes, tokensFor, type DesignSystemMode, type NamedMode } from './theme';

export { getDesignSystemTheme };
export type { DesignSystemMode, NamedMode };
export type { WebDesignTokens } from './theme';

const darkQuery = '(prefers-color-scheme: dark)';
function subscribe(listener: () => void) {
  const query = window.matchMedia(darkQuery);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
const noSubscription = () => () => {};
const prefersDark = () => window.matchMedia(darkQuery).matches;
const prefersLight = () => false;

type DesignSystemValue = {
  mode: DesignSystemMode;
  resolvedMode: NamedMode;
  modes: readonly NamedMode[];
  setMode: (mode: DesignSystemMode) => void;
};
const DesignSystemContext = createContext<DesignSystemValue | undefined>(undefined);

export interface DesignSystemProviderProps {
  children: ReactNode;
  mode?: DesignSystemMode;
  defaultMode?: DesignSystemMode;
  onModeChange?: (mode: DesignSystemMode) => void;
  customizeTheme?: (theme: Theme) => Theme;
}

export function DesignSystemProvider({ children, mode, defaultMode = presetDefault, onModeChange, customizeTheme }: DesignSystemProviderProps) {
  const [localMode, setLocalMode] = useState(defaultMode);
  const selection = mode ?? localMode;
  const system = selection === 'system';
  const dark = useSyncExternalStore(system ? subscribe : noSubscription, system ? prefersDark : prefersLight, prefersLight);
  const resolvedMode = system ? systemModes[dark ? 'dark' : 'light'] : selection;
  const theme = useMemo(() => {
    const base = getDesignSystemTheme(selection);
    return customizeTheme ? customizeTheme(base) : base;
  }, [selection, customizeTheme]);
  const setMode = useCallback((next: DesignSystemMode) => {
    if (mode === undefined) setLocalMode(next);
    onModeChange?.(next);
  }, [mode, onModeChange]);
  const value = useMemo(() => ({ mode: selection, resolvedMode, modes: availableModes, setMode }), [selection, resolvedMode, setMode]);

  return (
    <DesignSystemContext.Provider value={value}>
      <ThemeProvider theme={theme} storageManager={null} defaultMode="system">{children}</ThemeProvider>
    </DesignSystemContext.Provider>
  );
}

export function useDesignSystem(): DesignSystemValue {
  const value = useContext(DesignSystemContext);
  if (!value) throw new Error('useDesignSystem requires a DesignSystemProvider.');
  return value;
}

export function useDesignTokens() {
  return tokensFor(useDesignSystem().resolvedMode);
}
