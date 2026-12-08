import type { CompilerDiagnostic, DesignSystemAdapter, TargetOptions } from '@design-system/compiler';
import { canonicalJson } from '@design-system/compiler/artifacts';
import type { PreparedComponent, ResolvedToken } from '@design-system/core';
import { lowerProperty, nativeCapability, shadowSupport, slotKind } from './lower.ts';
import type { NativeDeclaration, NativePlatform, NativePreset, NativeRecipe, NativeSlotRecipe, NativeTheme, NativeToken, SlotKind } from './runtime.ts';
import { boxShadow, color, family, length, milliseconds, stroke, text, timing, weight } from './values.ts';

type NativeTarget = TargetOptions & { readonly platform: NativePlatform };

function projectToken(token: ResolvedToken, target: NativeTarget): { token?: NativeToken; warning?: string } {
  const { type, value, sourcePath } = token;
  switch (type) {
    case 'number': return { token: { type, value, sourcePath } };
    case 'cubicBezier': return { token: { type, value, sourcePath } };
    case 'color': {
      const tint = color(value);
      return tint ? { token: { type, value: tint, sourcePath } } : { warning: 'Native token colors require sRGB.' };
    }
    case 'dimension': {
      const size = length(value);
      return size === undefined ? { warning: 'Native token dimensions require px.' } : { token: { type, value: size, sourcePath } };
    }
    case 'fontFamily': {
      const result = family(value, target.platform);
      return result ? {
        token: { type, value: result.value, sourcePath },
        ...(result.approximate && { warning: 'Native exposes the first family of this font stack.' }),
      } : { warning: 'Native needs a single named font family.' };
    }
    case 'fontWeight': {
      const result = weight(value);
      return { token: { type, value: result.value, sourcePath },
        ...(result.approximate && { warning: 'Native uses the nearest supported font weight.' }) };
    }
    case 'typography': {
      const result = text(value, target.platform);
      return result ? {
        token: { type, value: { ...result.value, lineHeight: result.ratio * result.value.fontSize }, sourcePath },
        ...(result.approximate && { warning: 'Native uses the first font and nearest supported weight.' }),
      } : { warning: 'Native typography needs compatible dimensions and line-height ratio.' };
    }
    case 'shadow': {
      const result = boxShadow(value);
      const support = result && shadowSupport(target, result);
      return result && support?.available ? { token: { type, value: result, sourcePath } }
        : { warning: support?.reason ?? 'Native box shadows require supported units, color and blur.' };
    }
    case 'border': {
      const borderColor = color(value.color);
      const borderWidth = length(value.width);
      const borderStyle = stroke(value.style);
      return borderColor && borderWidth !== undefined && borderWidth >= 0 && borderStyle
        ? { token: { type, value: { borderColor, borderWidth, borderStyle }, sourcePath } }
        : { warning: 'Native border token needs sRGB, non-negative px and a supported stroke.' };
    }
    case 'strokeStyle': {
      const result = stroke(value);
      return result ? { token: { type, value: result, sourcePath } } : { warning: 'Native supports solid, dotted and dashed strokes.' };
    }
    case 'duration': {
      const result = milliseconds(value);
      return result === undefined ? { warning: 'Native animation duration exceeded the numeric range.' } : { token: { type, value: result, sourcePath } };
    }
    case 'transition': {
      const result = timing(value);
      return result ? { token: { type, value: result, sourcePath } } : { warning: 'Native transition timing exceeded the numeric range.' };
    }
    case 'gradient': return { warning: 'No Native gradient renderer is registered for this target.' };
  }
}

function compileRecipe(recipe: PreparedComponent, target: NativeTarget): NativeRecipe {
  const slots: Record<string, NativeSlotRecipe> = Object.create(null);
  for (const slot of recipe.slots) {
    const kind = slotKind(recipe.name, slot);
    if (!kind) continue;
    const layers: { when: NativeSlotRecipe['layers'][number]['when']; declarations: Record<string, NativeDeclaration<SlotKind> | null> }[] = [];
    for (const layer of recipe.layers) {
      const properties = layer.styles[slot];
      if (!properties) continue;
      const declarations: Record<string, NativeDeclaration<SlotKind> | null> = Object.create(null);
      for (const [property, rule] of Object.entries(properties)) {
        if (rule === null) declarations[property] = null;
        else if (rule) {
          const result = lowerProperty(target, kind, slot, property, rule.value);
          if (!('declaration' in result) || (result.support.status === 'conditional' && !result.support.available)) {
            throw new Error(`Capability output could not lower "${rule.sourcePath}".`);
          }
          declarations[property] = result.declaration;
        }
      }
      layers.push({ when: layer.when, declarations });
    }
    // Capability assessment and lowering use the same category mapping for every slot.
    slots[slot] = { kind, layers } as NativeSlotRecipe;
  }
  return { name: recipe.name, defaults: recipe.defaults, states: recipe.states, slots };
}

export const nativeAdapter: DesignSystemAdapter = {
  id: 'native',
  platforms: ['ios', 'android'],
  capabilities: nativeCapability,
  compile(design, context) {
    const platform = context.platform;
    if (platform === 'web') throw new Error('Native compilation requires an iOS or Android target.');
    const target: NativeTarget = { ...context, platform };
    const diagnostics: CompilerDiagnostic[] = [];
    const modes: Record<string, NativeTheme> = Object.create(null);
    for (const [name, { theme, recipes }] of Object.entries(context.modes)) {
      const tokens: Record<string, NativeToken> = Object.create(null);
      for (const [path, source] of Object.entries(theme.tokens)) {
        if (!source) continue;
        const lowered = projectToken(source, target);
        if (lowered.token) tokens[path] = lowered.token;
        if (lowered.warning) diagnostics.push({
          code: lowered.token ? 'APPROXIMATE_NATIVE_TOKEN' : 'UNSUPPORTED_NATIVE_TOKEN',
          severity: 'warning', mode: name, sourcePath: source.sourcePath, message: `${path}: ${lowered.warning}`,
          resolution: lowered.token ? 'Use the documented Native projection.' : 'Omit this token from the Native token dictionary.',
        });
      }
      modes[name] = {
        name, platform, appearance: theme.appearance, brand: theme.brand, density: theme.density,
        tokens, breakpoints: theme.breakpoints,
        recipes: Object.fromEntries(Object.entries(recipes).map(([name, recipe]) => [name, compileRecipe(recipe, target)])),
      };
    }
    const preset: NativePreset = { defaultMode: design.defaultMode, systemModes: design.systemModes, modes };
    return {
      diagnostics,
      files: [{
        path: 'preset.ts',
        content: `// Generated by the Universal Design System compiler.\nimport type { NativePreset } from '@design-system/native-adapter/runtime';\nexport const nativePreset = ${canonicalJson(preset).trimEnd()} as const satisfies NativePreset;\n`,
      }],
    };
  },
};
