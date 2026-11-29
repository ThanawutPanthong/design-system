import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { AccessibilityInfo, Easing, I18nManager, Platform, useColorScheme, useWindowDimensions } from 'react-native';
import {
  resolveNativeRecipe, selectNativeTheme, type NativePlatform, type NativePreset, type NativeRecipeOptions,
  type NativeTheme, type NativeTiming, type ResolvedNativeRecipe,
} from '@design-system/native-adapter/runtime';
import { nativePreset as android } from '../generated/native/android/preset';
import { nativePreset as ios } from '../generated/native/ios/preset';

export { getNativeStyle, getNativeSlot } from '@design-system/native-adapter/runtime';
export type { NativePlatform, NativeRecipeOptions, NativeTheme, NativeTiming, ResolvedNativeRecipe };

type NamedNativeMode = keyof typeof ios.modes & keyof typeof android.modes;
export type NativeDesignMode = NamedNativeMode | 'system';
export type NativeRecipeName = keyof typeof ios.modes[NamedNativeMode]['recipes'] & keyof typeof android.modes[NamedNativeMode]['recipes'];

function freezePreset<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezePreset(child);
    Object.freeze(value);
  }
  return value;
}

const presets = { ios, android } as const satisfies Readonly<Record<NativePlatform, NativePreset>>;

function getPreset() {
  const os = Platform.OS;
  if (os !== 'ios' && os !== 'android') throw new Error(`The Native design system has no preset for "${os}".`);
  return freezePreset(presets[os]);
}

type ThemeContextValue = {
  readonly theme: NativeTheme;
  readonly mode: NativeDesignMode;
  readonly setMode: (mode: NativeDesignMode) => void;
};
const DesignContext = createContext<ThemeContextValue | undefined>(undefined);

export interface DesignSystemProviderProps {
  children: ReactNode;
  mode?: NativeDesignMode;
  defaultMode?: NativeDesignMode;
  onModeChange?: (mode: NativeDesignMode) => void;
}

export function DesignSystemProvider({ children, mode, defaultMode, onModeChange }: DesignSystemProviderProps) {
  const preset = getPreset();
  const appearance = useColorScheme();
  const [localMode, setLocalMode] = useState<NativeDesignMode>(defaultMode ?? preset.defaultMode);
  const selection = mode ?? localMode;
  const theme = selectNativeTheme(preset, selection, appearance === 'light' || appearance === 'dark' ? appearance : null);
  const setMode = useCallback((next: NativeDesignMode) => {
    if (mode === undefined) setLocalMode(next);
    onModeChange?.(next);
  }, [mode, onModeChange]);
  const value = useMemo(() => ({ theme, mode: selection, setMode }), [theme, selection, setMode]);
  return <DesignContext.Provider value={value}>{children}</DesignContext.Provider>;
}

export function useDesignSystem(): ThemeContextValue {
  const value = useContext(DesignContext);
  if (!value) throw new Error('Native design hooks require a DesignSystemProvider.');
  return value;
}

export function useDesignTheme(): NativeTheme {
  return useDesignSystem().theme;
}

export function useDesignTokens(): NativeTheme['tokens'] {
  return useDesignTheme().tokens;
}

export function useDesignViewport(): ReturnType<typeof useWindowDimensions> {
  return useWindowDimensions();
}

export function useOptionalDesignRecipe(name: string) {
  const { recipes } = useDesignTheme();
  const { width } = useDesignViewport();
  const recipe = recipes[name];
  return useCallback((options: NativeRecipeOptions = {}) => {
    if (!recipe) return undefined;
    return resolveNativeRecipe(recipe, { ...options, width: options.width ?? width, rtl: options.rtl ?? I18nManager.isRTL });
  }, [recipe, width]);
}

export function useDesignRecipe(name: NativeRecipeName): (options?: NativeRecipeOptions) => ResolvedNativeRecipe {
  const resolve = useOptionalDesignRecipe(name);
  return useCallback((options?: NativeRecipeOptions) => {
    const recipe = resolve(options);
    if (!recipe) throw new Error(`Unknown Native recipe "${name}".`);
    return recipe;
  }, [name, resolve]);
}

export function useDesignReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    let notified = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (next) => {
      notified = true;
      setReduced(next);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((next) => {
      if (active && !notified) setReduced(next);
    }, () => {
      // Keep reduced motion when the preference cannot be read.
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function nativeAnimationTiming(motion: NativeTiming, reduceMotion: boolean) {
  if (reduceMotion) return { duration: 0, delay: 0 };
  return {
    duration: motion.duration,
    delay: motion.delay,
    ...(motion.easing && { easing: Easing.bezier(...motion.easing) }),
  };
}
