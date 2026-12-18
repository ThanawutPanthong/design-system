import type { CapabilityRequest, CapabilitySupport, TargetOptions } from '@design-system/compiler';
import type { ResolvedStyleDeclaration } from '@design-system/core';
import type { TextStyle, ViewStyle } from 'react-native';
import type { NativeDeclaration, NativePlatform, SlotKind } from './runtime.ts';
import { boxShadow, color, family, length, milliseconds, stroke, text, timing, weight, type TokenValue } from './values.ts';

type StyleValue = ResolvedStyleDeclaration['value'];
type Accepted = Exclude<CapabilitySupport, { status: 'unsupported' }>;
type Lowered = { support: Accepted; declaration: NativeDeclaration<SlotKind> } | { support: { status: 'unsupported'; reason: string } };

const recipeSlots: Readonly<Partial<Record<string, Readonly<Record<string, SlotKind>>>>> = {
  view: { root: 'view' },
  text: { root: 'text' },
  pressable: { root: 'view' },
  image: { root: 'image' },
  scrollView: { root: 'view', content: 'view' },
  stack: { root: 'view' },
  divider: { root: 'view' },
  button: { root: 'view', label: 'text', leadingIcon: 'view', trailingIcon: 'view', indicator: 'view' },
  textInput: { container: 'view', input: 'text', label: 'text', outline: 'view', helperText: 'text', leadingIcon: 'view', trailingIcon: 'view' },
  iconButton: { root: 'view', icon: 'view' },
  switch: { root: 'view', track: 'view', thumb: 'view' },
  checkbox: { root: 'view', indicator: 'view', label: 'text', mark: 'text' },
  radio: { root: 'view', indicator: 'view', label: 'text', mark: 'view' },
  searchInput: { container: 'view', input: 'text', clearButton: 'view', clearLabel: 'text' },
};
const recipeStates: Readonly<Partial<Record<string, readonly string[]>>> = {
  pressable: ['pressed', 'disabled'],
  button: ['pressed', 'focused', 'focusVisible', 'disabled', 'loading'],
  textInput: ['focused', 'disabled', 'readOnly', 'required', 'error', 'invalid'],
  iconButton: ['pressed', 'disabled', 'loading'],
  switch: ['checked', 'unchecked', 'disabled'],
  checkbox: ['checked', 'unchecked', 'indeterminate', 'pressed', 'disabled'],
  radio: ['selected', 'checked', 'unchecked', 'pressed', 'disabled'],
  searchInput: ['focused', 'disabled', 'readOnly', 'required', 'error', 'invalid'],
};

const direct = { status: 'direct' } as const;
function transformed(reason: string, approximate = false): Accepted {
  return { status: 'transformed', fidelity: approximate ? 'approximate' : 'equivalent', reason };
}

function unsupported(reason: string): Lowered {
  return { support: { status: 'unsupported', reason } };
}

function accepted(declaration: NativeDeclaration<SlotKind>, support: Accepted = direct): Lowered {
  return { declaration, support };
}

const dimensions: Readonly<Partial<Record<string, keyof ViewStyle | 'fontSize' | 'letterSpacing'>>> = {
  width: 'width', height: 'height', minWidth: 'minWidth', maxWidth: 'maxWidth',
  minHeight: 'minHeight', maxHeight: 'maxHeight', padding: 'padding', paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical', paddingInlineStart: 'paddingStart', paddingInlineEnd: 'paddingEnd',
  margin: 'margin', marginInline: 'marginHorizontal', marginBlock: 'marginVertical', gap: 'gap',
  borderWidth: 'borderWidth', borderRadius: 'borderRadius', fontSize: 'fontSize',
  letterSpacing: 'letterSpacing', outlineWidth: 'outlineWidth',
};
const numbers = new Set(['opacity', 'aspectRatio', 'zIndex', 'flexGrow', 'flexShrink', 'elevation']);
const colors = new Set(['color', 'backgroundColor', 'borderColor', 'outlineColor']);
const textOnly = new Set(['fontSize', 'fontFamily', 'fontWeight', 'letterSpacing', 'textAlign', 'textDecoration', 'lineHeight', 'typography']);
const nonImageStyles = new Set(['borderStyle', 'elevation', 'outlineColor', 'outlineWidth']);
const alignment = { start: 'flex-start', end: 'flex-end' } as const;

function versionSupportsNewStyle(target: TargetOptions): boolean {
  const version = target.versions?.reactNative?.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return target.architecture === 'new' && version !== undefined && version !== null
    && (Number(version[1]) > 0 || Number(version[2]) >= 76);
}

export function shadowSupport(target: TargetOptions, shadows: Exclude<ViewStyle['boxShadow'], string | undefined>): Accepted & { status: 'conditional' } {
  const minimum = shadows.some(({ inset }) => inset) ? 29 : 28;
  const android = target.platform === 'android';
  return {
    status: 'conditional',
    available: versionSupportsNewStyle(target) && (!android || Number(target.versions?.androidMinApi) >= minimum),
    reason: `Box shadows require the New Architecture and React Native 0.76 or later${android ? ` with Android API ${minimum} or later` : ''}.`,
  };
}

export function slotKind(component: string, slot: string): SlotKind | undefined {
  const slots = Object.hasOwn(recipeSlots, component) ? recipeSlots[component] : undefined;
  return slots && Object.hasOwn(slots, slot) ? slots[slot] : undefined;
}

function relativeAlignment(value: StyleValue): StyleValue {
  return value === 'start' || value === 'end' ? alignment[value] : value;
}

export function lowerProperty(
  target: TargetOptions & { readonly platform: NativePlatform }, kind: SlotKind, slot: string, property: string, value: StyleValue,
): Lowered {
  function style(patch: TextStyle, support?: Accepted): Lowered {
    return accepted({ style: patch }, support);
  }
  if (kind !== 'text' && textOnly.has(property)) return unsupported('A text style requires a Native text slot.');
  if (kind === 'image' && (nonImageStyles.has(property) || (property === 'overflow' && value === 'scroll'))) {
    return unsupported('This style is unavailable on React Native Image.');
  }

  if (colors.has(property)) {
    const tint = color(value as TokenValue<'color'>);
    if (!tint) return unsupported('Native color strings require sRGB. Author an sRGB fallback for wider gamut.');
    if (property === 'color' && kind !== 'text') {
      if (slot === 'root' || slot === 'container' || slot === 'outline') return unsupported('This Native view slot has no foreground color.');
      return accepted({ foregroundColor: tint }, transformed('Pass a Native foreground color to the hosted accessory.'));
    }
    if (property === 'outlineColor') return style({ outlineColor: tint }, {
      status: 'conditional', available: versionSupportsNewStyle(target), reason: 'Native outlines use the New Architecture.',
    });
    return style({ [property]: tint }, transformed('Convert the sRGB token to a React Native color string.'));
  }

  const nativeKey = Object.hasOwn(dimensions, property) ? dimensions[property] : undefined;
  if (nativeKey) {
    const logical = length(value as TokenValue<'dimension'>);
    if (logical === undefined) return unsupported('Native lengths require px in the supported numeric range. No rem baseline is configured.');
    if (logical < 0 && !property.startsWith('margin') && property !== 'letterSpacing') {
      return unsupported('This Native length must be non-negative.');
    }
    if (property === 'fontSize' && logical === 0) return unsupported('Native font size must be positive.');
    if (property === 'outlineWidth') {
      return style({ outlineWidth: logical, outlineStyle: 'solid' }, {
        status: 'conditional', available: versionSupportsNewStyle(target),
        reason: 'Native outlines use the New Architecture.',
      });
    }
    return style({ [nativeKey]: logical }, transformed('Convert px to React Native logical units.'));
  }

  if (numbers.has(property) && typeof value === 'number') {
    if (property === 'elevation' && target.platform !== 'android') return unsupported('Elevation is Android-only.');
    if (!Number.isFinite(Math.fround(value)) || (property === 'zIndex' && !Number.isInteger(value)) || (property === 'aspectRatio' && value <= 0)
      || (['elevation', 'flexGrow', 'flexShrink'].includes(property) && value < 0)) {
      return unsupported('This number falls outside the supported Native style range.');
    }
    return style({ [property]: value });
  }

  // Concrete enum and composite shapes come from the validated, resolved schema.
  switch (property) {
    case 'alignItems': return style({ alignItems: relativeAlignment(value) as ViewStyle['alignItems'] });
    case 'justifyContent': return style({ justifyContent: relativeAlignment(value) as ViewStyle['justifyContent'] });
    case 'display': return style({ display: value as ViewStyle['display'] });
    case 'flexDirection': return style({ flexDirection: value as ViewStyle['flexDirection'] });
    case 'overflow': return style({ overflow: value as ViewStyle['overflow'] });
    case 'borderStyle': {
      const borderStyle = stroke(value as TokenValue<'strokeStyle'>);
      return borderStyle ? style({ borderStyle }) : unsupported('Native borders support solid, dotted and dashed.');
    }
    case 'fontFamily': {
      const font = family(value as TokenValue<'fontFamily'>, target.platform);
      return font ? style({ fontFamily: font.value }, transformed('Use the first Native font family.', font.approximate))
        : unsupported('The Native font family is absent.');
    }
    case 'fontWeight': {
      const fontWeight = weight(value as TokenValue<'fontWeight'>);
      return style({ fontWeight: fontWeight.value }, transformed('Map to a supported Native font weight.', fontWeight.approximate));
    }
    case 'typography': {
      const typography = text(value as TokenValue<'typography'>, target.platform);
      return typography ? accepted({ style: typography.value, lineHeightRatio: typography.ratio },
        transformed('Resolve typography for a Native text slot.', typography.approximate))
        : unsupported('Native typography needs valid px font dimensions and a positive line-height ratio.');
    }
    case 'lineHeight': return unsupported('Use a typography composite so the line-height ratio has a font size.');
    case 'textAlign':
      if (value === 'start' || value === 'end') return accepted({ logicalTextAlign: value }, transformed('Use the layout direction at runtime.'));
      if (value === 'justify' && target.platform === 'android') return style({ textAlign: 'justify' }, {
        status: 'conditional', available: Number(target.versions?.androidMinApi) >= 26, reason: 'Android justification requires API 26.',
      });
      return style({ textAlign: value as TextStyle['textAlign'] });
    case 'textDecoration': return style({ textDecorationLine: value as TextStyle['textDecorationLine'] });
    case 'shadow': {
      if (kind !== 'view') return unsupported('Native box shadows require a view slot.');
      const shadows = boxShadow(value as TokenValue<'shadow'>);
      return shadows ? style({ boxShadow: shadows }, shadowSupport(target, shadows))
        : unsupported('Native box shadows need sRGB colors, px offsets and non-negative px blur.');
    }
    case 'transition': {
      const motion = timing(value as TokenValue<'transition'>);
      return motion ? accepted({ motion }, transformed('Emit Native animation timing for the component to use.'))
        : unsupported('Animation timing exceeds the supported numeric range.');
    }
    case 'animationDuration': {
      const duration = milliseconds(value as TokenValue<'duration'>);
      return duration === undefined ? unsupported('Animation duration exceeds the supported numeric range.')
        : accepted({ motion: { duration, delay: 0 } }, transformed('Emit Native animation timing for the component to use.'));
    }
    default: return unsupported('No Native transformation for this property in the initial adapter.');
  }
}

export function nativeCapability(request: CapabilityRequest, target: TargetOptions): CapabilitySupport {
  if (target.platform === 'web') return { status: 'unsupported', reason: 'The Native adapter requires an iOS or Android target.' };
  if (!Object.hasOwn(recipeSlots, request.component)) return { status: 'unsupported', reason: 'No Native slot mapping for this component.' };
  if (request.kind === 'state') {
    if (request.state === 'hover') return {
      status: 'conditional', available: target.deviceFeatures?.includes('pointer') === true && request.component === 'button',
      reason: 'Hover needs a supported pointer event source on Pressable.',
    };
    if (request.state && recipeStates[request.component]?.includes(request.state)) return direct;
    return { status: 'unsupported', reason: 'No Native interaction signal for this recipe state.' };
  }
  if (request.kind === 'slot' || request.kind === 'property') {
    const kind = slotKind(request.component, request.slot ?? '');
    if (!kind) return { status: 'unsupported', reason: 'This logical slot has no Native style category.' };
    if (request.kind === 'property' && request.property && request.value !== undefined) {
      if (request.component === 'switch' && request.slot !== 'root' && request.property !== 'color') {
        return unsupported('Native Switch track and thumb slots expose color through native props.').support;
      }
      return lowerProperty({ ...target, platform: target.platform }, kind, request.slot ?? '', request.property, request.value).support;
    }
  }
  return direct;
}
