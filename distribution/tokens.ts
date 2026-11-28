import snapshots from '../generated/universal/tokens.json';
import themes from '../generated/universal/themes.json';

type TokenValue = string | number | boolean | null | readonly TokenValue[] | { readonly [key: string]: TokenValue };

export interface DesignToken {
  readonly type: string;
  readonly value: TokenValue;
  readonly dependencies: readonly string[];
  readonly sourcePath: string;
}

export type DesignTokens = Readonly<Partial<Record<string, DesignToken>>>;

function freeze(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  for (const child of Object.values(value)) freeze(child);
  Object.freeze(value);
}

freeze(snapshots);
const modes: Readonly<Partial<Record<string, DesignTokens>>> = snapshots;

export const defaultMode: string = themes.defaultMode;
export const availableModes: readonly string[] = Object.freeze(Object.keys(modes));

export function getDesignTokens(mode: string = defaultMode): DesignTokens {
  const tokens = Object.hasOwn(modes, mode) ? modes[mode] : undefined;
  if (!tokens) throw new RangeError(`Unknown design token mode "${mode}".`);
  return tokens;
}
