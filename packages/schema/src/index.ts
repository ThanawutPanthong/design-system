import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js';
import { visit } from 'jsonc-parser';
import { pointer } from './pointer.ts';
import schema from '../../../configs/design-system.schema.json' with { type: 'json' };
import { checkReferences, checkRelationships } from './semantic.ts';
import type { DesignSystemConfig, Diagnostic, ValidationResult } from './types.ts';

export type * from './types.ts';

const supportedSchemaVersion = '1.0.0';
export const maxConfigBytes = 2 * 1024 * 1024;
const maxDepth = 40;
const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype']);
const ajv = new Ajv2020({ strict: true, ownProperties: true });
ajv.addSchema(schema, 'design-system');
const structuralValidator = ajv.compile<DesignSystemConfig>({ $ref: 'design-system' });


function invalid(code: string, message: string, sourcePath = ''): ValidationResult {
  return { ok: false, diagnostics: [{ code, message, sourcePath }] };
}

function inspectJson(input: unknown): Diagnostic | undefined {
  const active = new Set<object>();
  let nodes = 0;
  let textSize = 0;

  function inspect(value: unknown, path: string, depth: number): Diagnostic | undefined {
    function reject(message: string): Diagnostic {
      return { code: 'INVALID_JSON_DATA', sourcePath: path, message };
    }

    if (++nodes > 30_000 || depth > maxDepth) return reject('JSON exceeds the supported depth or node count.');
    if (typeof value === 'string') {
      textSize += value.length;
      return textSize > maxConfigBytes ? reject('JSON strings exceed the supported size.') : undefined;
    }
    if (value === null || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
      return undefined;
    }
    if (typeof value !== 'object') return reject('Expected a JSON value.');

    const array = Array.isArray(value);
    const prototype: unknown = Object.getPrototypeOf(value);
    const plain = array ? prototype === Array.prototype : prototype === Object.prototype || prototype === null;
    if (!plain) {
      return reject('Expected a plain JSON object or array.');
    }
    if (active.has(value)) return reject('JSON values cannot contain object cycles.');

    const keys = Reflect.ownKeys(value);
    if (keys.length > 1024 || (array && keys.length !== value.length + 1)) {
      return reject('JSON containers must be bounded and arrays must be dense.');
    }
    active.add(value);
    for (const key of keys) {
      if (typeof key !== 'string' || unsafeKeys.has(key)) return reject('JSON contains an unsafe object key.');
      if (array && key === 'length') continue;
      if (array && (!/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)) {
        return reject('Arrays can contain only indexed JSON values.');
      }
      const entry = Object.getOwnPropertyDescriptor(value, key);
      if (!entry?.enumerable || !Object.hasOwn(entry, 'value')) return reject('Expected an enumerable JSON data property.');
      textSize += key.length;
      if (textSize > maxConfigBytes) return reject('JSON object keys exceed the supported size.');
      const diagnostic = inspect(entry.value, pointer(path, key), depth + 1);
      if (diagnostic) return diagnostic;
    }
    active.delete(value);
    return undefined;
  }

  return inspect(input, '', 0);
}

function structuralDiagnostic(error: ErrorObject): Diagnostic {
  const { instancePath, keyword, params, message } = error;
  const field: unknown = keyword === 'required' ? params.missingProperty : params.additionalProperty;
  return {
    code: 'INVALID_STRUCTURE',
    sourcePath: typeof field === 'string' ? pointer(instancePath, field) : instancePath,
    message: `${message ?? 'Invalid structure'} (${keyword}).`,
  };
}

function validateInspected(input: unknown): ValidationResult {
  if (typeof input === 'object' && input !== null && Object.hasOwn(input, 'schemaVersion')
    && 'schemaVersion' in input && input.schemaVersion !== supportedSchemaVersion) {
    return invalid('UNSUPPORTED_SCHEMA_VERSION', `Expected schemaVersion ${supportedSchemaVersion}.`, '/schemaVersion');
  }
  if (!structuralValidator(input)) {
    const errors = structuralValidator.errors ?? [];
    const [first, ...rest] = errors.map(structuralDiagnostic);
    return first ? { ok: false, diagnostics: [first, ...rest] } : invalid('INVALID_STRUCTURE', 'Invalid design system.');
  }
  const diagnostics = [
    ...checkRelationships(input),
    ...checkReferences(input, (type, value) => ajv.getSchema(`design-system#/$defs/value_${type}`)?.(value) === true),
  ];
  const [first, ...rest] = diagnostics;
  return first ? { ok: false, diagnostics: [first, ...rest] } : { ok: true, config: input, diagnostics: [] };
}

export function validateDesignSystem(input: unknown): ValidationResult {
  const unsafe = inspectJson(input);
  return unsafe ? { ok: false, diagnostics: [unsafe] } : validateInspected(input);
}

function utf8Size(text: string): number {
  let bytes = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export function parseDesignSystem(text: string): ValidationResult {
  if (text.length > maxConfigBytes || utf8Size(text) > maxConfigBytes) {
    return invalid('CONFIG_TOO_LARGE', 'Configuration exceeds 2 MiB.');
  }
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return invalid('INVALID_JSON', 'Expected strict JSON with no comments or trailing commas.');
  }
  const unsafe = inspectJson(input);
  if (unsafe) return { ok: false, diagnostics: [unsafe] };

  const objects: Set<string>[] = [];
  const depthLimit = new Error('JSON exceeds the supported depth.');
  let depth = 0;
  let duplicate: Diagnostic | undefined;
  function beginContainer() {
    if (depth++ > maxDepth) throw depthLimit;
  }
  function endContainer() {
    depth--;
  }

  try {
    visit(text, {
      onObjectBegin: () => { beginContainer(); objects.push(new Set()); },
      onObjectEnd: () => { objects.pop(); endContainer(); },
      onArrayBegin: beginContainer,
      onArrayEnd: endContainer,
      onObjectProperty: (key, _offset, _length, line, column, path) => {
        const keys = objects.at(-1);
        if (!duplicate && keys?.has(key)) {
          const sourcePath = [...path(), key].reduce<string>((current, part) => pointer(current, part), '');
          duplicate = { code: 'DUPLICATE_KEY', sourcePath, message: `Duplicate key at ${line + 1}:${column + 1}.` };
        }
        keys?.add(key);
      },
    });
  } catch (error) {
    if (error !== depthLimit) throw error;
    return invalid('INVALID_JSON_DATA', depthLimit.message);
  }
  return duplicate ? { ok: false, diagnostics: [duplicate] } : validateInspected(input);
}
