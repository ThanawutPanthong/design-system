import { pointer } from './pointer.ts';
import type { DesignSystemConfig, Platform, Target, Token, TokenGroup, TokenOverrides, TokenType } from './types.ts';

export { pointer };
export type TokenEntry = { type: TokenType; value: unknown; path: string };
type Report = (code: string, path: string, message: string) => void;
const styleTypes: Partial<Record<string, TokenType>> = {
  backgroundColor: 'color', borderColor: 'color', color: 'color', outlineColor: 'color',
  width: 'dimension', height: 'dimension', minWidth: 'dimension', maxWidth: 'dimension', minHeight: 'dimension',
  maxHeight: 'dimension', padding: 'dimension', paddingInline: 'dimension', paddingBlock: 'dimension',
  paddingInlineStart: 'dimension', paddingInlineEnd: 'dimension', margin: 'dimension', marginInline: 'dimension',
  marginBlock: 'dimension', gap: 'dimension', borderWidth: 'dimension', borderRadius: 'dimension',
  fontSize: 'dimension', letterSpacing: 'dimension', outlineWidth: 'dimension',
  lineHeight: 'number', opacity: 'number', aspectRatio: 'number', zIndex: 'number', flexGrow: 'number', flexShrink: 'number',
  elevation: 'number', fontFamily: 'fontFamily', fontWeight: 'fontWeight', borderStyle: 'strokeStyle',
  shadow: 'shadow', gradient: 'gradient', transition: 'transition', animationDuration: 'duration', typography: 'typography',
};
const compositeFields: Partial<Record<TokenType, Record<string, TokenType>>> = {
  typography: { fontFamily: 'fontFamily', fontSize: 'dimension', fontWeight: 'fontWeight', lineHeight: 'number', letterSpacing: 'dimension' },
  border: { width: 'dimension', color: 'color', style: 'strokeStyle' },
  transition: { duration: 'duration', delay: 'duration', timingFunction: 'cubicBezier' },
  shadow: { color: 'color', offsetX: 'dimension', offsetY: 'dimension', blur: 'dimension', spread: 'dimension' },
  gradient: { color: 'color', position: 'number' },
};

export const targetLayers: Record<Target, readonly Platform[]> = { web: ['web'], ios: ['native', 'ios'], android: ['native', 'android'] };
export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}


export function indexTokens(config: DesignSystemConfig): Map<string, TokenEntry> {
  const tokens = new Map<string, TokenEntry>();
  function collect(group: TokenGroup, name: string, path: string): void {
    for (const [key, entry] of Object.entries(group)) {
      const tokenPath = `${name}.${key}`;
      const sourcePath = pointer(path, key);
      if (isToken(entry)) {
        tokens.set(tokenPath, { type: entry.$type, value: entry.$value, path: pointer(sourcePath, '$value') });
      } else {
        collect(entry, tokenPath, sourcePath);
      }
    }
  }
  for (const [key, group] of Object.entries(config.tokens)) collect(group, key, pointer('/tokens', key));

  return tokens;
}

export function indexOverrides(
  tokens: ReadonlyMap<string, TokenEntry>,
  entries: TokenOverrides | undefined,
  base: string,
  report: Report,
  validValue: (type: TokenType, value: unknown) => boolean = () => true,
): Map<string, TokenEntry> {
  const result = new Map<string, TokenEntry>();
  for (const [name, { $value }] of Object.entries(entries ?? {})) {
    const path = pointer(pointer(base, name), '$value');
    const token = tokens.get(name);
    if (!token) {
      report('TOKEN_REFERENCE_NOT_FOUND', path, `Cannot override undeclared token "${name}".`);
    } else if (!isAlias($value) && !validValue(token.type, $value)) {
      report('INVALID_TOKEN_TYPE', path, `Override of "${name}" requires a ${token.type} value.`);
    } else {
      result.set(name, { type: token.type, value: $value, path });
    }
  }
  return result;
}

export function isStyleDeclaration(value: unknown): value is { value: unknown; required?: boolean; fallback?: unknown } {
  return object(value) && Object.hasOwn(value, 'value') && !Object.hasOwn(value, 'unit');
}

export function createTokenEvaluator(context: ReadonlyMap<string, TokenEntry>, report: Report) {
  const active = new Set<string>();
  const memo = new Map<string, { value: unknown; depth: number; dependencies: readonly string[] }>();
  const maxDepth = 128;

  function resolveToken(name: string, path: string, type?: TokenType) {
    const token = context.get(name);
    if (!token) {
      report('TOKEN_REFERENCE_NOT_FOUND', path, `Reference {${name}} must name an existing token.`);
      return undefined;
    }
    if (type && token.type !== type) {
      report('INVALID_TOKEN_TYPE', path, `Reference {${name}} has type ${token.type}. Expected ${type}.`);
      return undefined;
    }
    if (active.has(name)) {
      report('TOKEN_REFERENCE_CYCLE', path, `Circular reference to "${name}".`);
      return undefined;
    }
    const cached = memo.get(name);
    if (active.size + (cached?.depth ?? 1) > maxDepth) {
      report('TOKEN_REFERENCE_LIMIT', path, 'Token dependency chain exceeds 128 entries.');
      return undefined;
    }
    if (cached) return cached;

    active.add(name);
    const dependencies = new Set<string>();
    let depth = 1;
    const value = evaluate(token.type, token.value, token.path, (dependency, dependencyDepth) => {
      dependencies.add(dependency);
      depth = Math.max(depth, 1 + dependencyDepth);
    });
    active.delete(name);
    const resolved = { value, depth, dependencies: [...dependencies].sort() };
    memo.set(name, resolved);
    return resolved;
  }

  function evaluate(type: TokenType, value: unknown, path: string, track?: (name: string, depth: number) => void): unknown {
    if (isAlias(value)) {
      const name = value.slice(1, -1);
      const resolved = resolveToken(name, path, type);
      if (resolved) track?.(name, resolved.depth);
      return resolved?.value;
    }
    const fields = compositeFields[type];
    if (!fields) return value;

    function part(entry: unknown, sourcePath: string) {
      if (!object(entry)) return entry;
      const result = { ...entry };
      for (const [key, fieldType] of Object.entries(fields ?? {})) {
        const fieldPath = pointer(sourcePath, key);
        const fieldValue = evaluate(fieldType, entry[key], fieldPath, track);
        if (type === 'gradient' && key === 'position') checkFraction(fieldValue, fieldPath);
        result[key] = fieldValue;
      }
      return result;
    }

    return Array.isArray(value)
      ? value.map((entry, index) => part(entry, pointer(path, index)))
      : part(value, path);
  }

  function checkFraction(value: unknown, path: string): void {
    if (typeof value === 'number' && (value < 0 || value > 1)) {
      report('VALUE_OUT_OF_RANGE', path, 'Expected a number between 0 and 1.');
    }
  }

  function evaluateStyle(property: string, value: unknown, path: string): unknown {
    const type = styleTypes[property];
    if (type) {
      const resolved = evaluate(type, value, path);
      if (property === 'opacity') checkFraction(resolved, path);
      return resolved;
    }
    if (property === 'gridTemplateColumns' && Array.isArray(value)) {
      return value.map((width, index) => evaluate('dimension', width, pointer(path, index)));
    }
    return value;
  }

  return { resolveToken, evaluate, evaluateStyle };
}

export function isAlias(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('{');
}

function isToken(entry: Token | TokenGroup): entry is Token {
  return typeof entry.$type === 'string' && Object.hasOwn(entry, '$value');
}
