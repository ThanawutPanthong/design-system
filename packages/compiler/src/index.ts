import { createDesignSystemEngineFromJson, type DesignSystemEngine, type PreparedComponent } from '@design-system/core';
import type { Target } from '@design-system/schema';
import manifest from '../package.json' with { type: 'json' };
import { assertArtifactPath, canonicalJson, compareText, sealArtifacts, sha256 } from './artifacts.ts';
import { assessCapabilities } from './capabilities.ts';
import type {
  ArtifactFile, CapabilityReportEntry, CompilationContext, CompilationMetadata, CompilationOptions, CompilationResult,
  CompilerDiagnostic, DesignSystemAdapter, NormalizedDesignSystem, PreparedMode, TargetOptions,
} from './contracts.ts';

export type * from './contracts.ts';

const knownPlatforms: ReadonlySet<Target> = new Set(['web', 'ios', 'android']);
const adapterId = /^[a-z][a-z0-9-]{0,63}$/;

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

function prepareModes(engine: DesignSystemEngine, platform?: Target): Readonly<Record<string, PreparedMode>> {
  const modes: Record<string, PreparedMode> = Object.create(null);
  const componentNames = Object.keys(engine.configuration.components).sort(compareText);
  for (const mode of Object.keys(engine.configuration.themes.modes).sort(compareText)) {
    const context = { mode, platform };
    const recipes: Record<string, PreparedComponent> = Object.create(null);
    for (const component of componentNames) recipes[component] = engine.prepareComponent(component, context);
    modes[mode] = { theme: engine.resolveTheme(context), recipes };
  }
  return freeze(modes);
}

function normalizeTarget({ adapter, platform, versions, architecture, deviceFeatures }: TargetOptions): TargetOptions {
  return {
    adapter,
    platform,
    ...(versions && { versions: { ...versions } }),
    ...(architecture !== undefined && { architecture }),
    ...(deviceFeatures && { deviceFeatures: [...new Set(deviceFeatures)].sort(compareText) }),
  };
}

export function formatDiagnostics(diagnostics: readonly CompilerDiagnostic[]): string {
  if (!diagnostics.length) return 'No diagnostics.\n';
  return `${diagnostics.map((item) => {
    const context = [item.adapter, item.platform, item.mode].filter(Boolean).join('/');
    return `${item.severity.toUpperCase()} [${item.code}]${context ? ` (${context})` : ''} ${item.sourcePath || '/'} ${item.message}${item.resolution ? ` ${item.resolution}` : ''}`;
  }).join('\n')}\n`;
}

export function compileDesignSystem(source: string, options: CompilationOptions = {}): CompilationResult {
  const diagnostics: CompilerDiagnostic[] = [];
  const compatibility: CapabilityReportEntry[] = [];
  const failure = () => ({ ok: false as const, diagnostics, compatibility });
  const hasErrors = () => diagnostics.some(({ severity }) => severity === 'error');
  function error(code: string, message: string, target?: TargetOptions): void {
    diagnostics.push({
      code, severity: 'error', message, sourcePath: '',
      ...(target && { adapter: target.adapter, platform: target.platform }),
    });
  }

  const initialized = createDesignSystemEngineFromJson(source);
  if (!initialized.ok) {
    for (const item of initialized.diagnostics) diagnostics.push({ ...item, severity: 'error' });
    return failure();
  }

  const adapters = new Map<string, DesignSystemAdapter>();
  for (const adapter of options.adapters ?? []) {
    if (!adapterId.test(adapter.id) || adapters.has(adapter.id) || !adapter.platforms.length
      || adapter.platforms.some((platform) => !knownPlatforms.has(platform))) {
      error('INVALID_ADAPTER', `Invalid or duplicate adapter registration "${adapter.id}".`);
    } else {
      adapters.set(adapter.id, adapter);
    }
  }
  const targets = (options.targets ?? []).map(normalizeTarget).sort((a, b) => compareText(a.platform, b.platform));
  const seen = new Set<string>();
  for (const target of targets) {
    const selected = adapters.get(target.adapter);
    if (!selected?.platforms.includes(target.platform)) {
      error('ADAPTER_NOT_REGISTERED', `No adapter "${target.adapter}" registered for ${target.platform}.`, target);
    }
    if (seen.has(target.platform)) error('DUPLICATE_TARGET', `Target "${target.platform}" was requested more than once.`, target);
    seen.add(target.platform);
  }
  if (hasErrors()) return failure();

  const { engine } = initialized;
  const { configuration } = engine;
  const metadata: CompilationMetadata = freeze({
    configuration: { name: configuration.metadata.name, version: configuration.metadata.version },
    schemaVersion: configuration.schemaVersion,
    compilerVersion: manifest.version,
    configurationHash: sha256(canonicalJson(configuration)),
    targets,
  });
  const design: NormalizedDesignSystem = freeze({
    metadata,
    defaultMode: configuration.themes.default,
    systemModes: configuration.themes.system,
    modes: prepareModes(engine),
  });
  const selectedAdapters: {
    adapter: DesignSystemAdapter;
    context: CompilationContext;
  }[] = [];

  function addDiagnostics(items: readonly CompilerDiagnostic[], target: TargetOptions): void {
    for (const item of items) diagnostics.push({ ...item, adapter: target.adapter, platform: target.platform });
  }

  for (const target of targets) {
    const adapter = adapters.get(target.adapter);
    if (!adapter) continue;
    try {
      const assessed = assessCapabilities(prepareModes(engine, target.platform), adapter, target);
      compatibility.push(...assessed.compatibility);
      addDiagnostics(assessed.diagnostics, target);
      const context: CompilationContext = freeze({ ...target, modes: assessed.modes });
      selectedAdapters.push({ adapter, context });
      addDiagnostics(adapter.validate?.(design, context) ?? [], target);
    } catch (cause) {
      error('ADAPTER_FAILED', cause instanceof Error ? cause.message : 'Adapter capability assessment or validation failed.', target);
    }
  }
  if (hasErrors()) return failure();

  const files: ArtifactFile[] = [];
  for (const { adapter, context } of selectedAdapters) {
    const prefix = context.platform === 'web' ? 'web' : `native/${context.platform}`;
    try {
      const output = adapter.compile(design, context);
      addDiagnostics(output.diagnostics ?? [], context);
      if (!output.files.length && !hasErrors()) error('EMPTY_ADAPTER_OUTPUT', 'Adapter returned no artifact files.', context);
      for (const file of output.files) {
        try {
          assertArtifactPath(file.path);
          files.push({ path: `${prefix}/${file.path}`, content: file.content });
        } catch (cause) {
          error('INVALID_ARTIFACT', cause instanceof Error ? cause.message : 'Invalid adapter artifact.', context);
        }
      }
    } catch (cause) {
      error('ADAPTER_FAILED', cause instanceof Error ? cause.message : 'Adapter compilation failed.', context);
    }
  }
  if (hasErrors()) return failure();

  const modeEntries = Object.entries(design.modes);
  const themes = Object.fromEntries(modeEntries.map(([name, { theme }]) => {
    const { tokens, ...info } = theme;
    return [name, { ...info, tokenCount: Object.keys(tokens).length }];
  }));
  const json = (path: string, data: unknown) => ({ path, content: canonicalJson(data) });
  files.push(
    json('metadata.json', metadata),
    json('universal/tokens.json', Object.fromEntries(modeEntries.map(([name, { theme }]) => [name, theme.tokens]))),
    json('universal/themes.json', { defaultMode: design.defaultMode, systemModes: design.systemModes, modes: themes }),
    json('universal/recipes.json', Object.fromEntries(modeEntries.map(([name, { recipes }]) => [name, recipes]))),
    json('reports/compilation-report.json', { metadata, diagnostics }),
    json('reports/compatibility-report.json', { targets, entries: compatibility }),
    { path: 'reports/compilation-report.txt', content: formatDiagnostics(diagnostics) },
  );

  try {
    return { ok: true, metadata, files: sealArtifacts(files), diagnostics, compatibility };
  } catch (cause) {
    error('INVALID_ARTIFACT', cause instanceof Error ? cause.message : 'Invalid artifact files.');
    return failure();
  }
}
