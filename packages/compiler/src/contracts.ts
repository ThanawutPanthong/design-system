import type { PreparedComponent, ResolvedTheme, RuleCondition } from '@design-system/core';
import type { Diagnostic, JsonValue, Target } from '@design-system/schema';

export interface ArtifactFile {
  readonly path: string;
  readonly content: string;
}

export interface CompilerDiagnostic extends Diagnostic {
  readonly severity: 'info' | 'warning' | 'error';
  readonly adapter?: string;
  readonly component?: string;
  readonly slot?: string;
  readonly state?: string;
  readonly property?: string;
  readonly feature?: string;
  readonly resolution?: string;
}

export interface CompilationMetadata {
  readonly configuration: { readonly name: string; readonly version: string };
  readonly schemaVersion: string;
  readonly compilerVersion: string;
  readonly configurationHash: string;
  readonly targets: readonly TargetOptions[];
}

export interface PreparedMode {
  readonly theme: ResolvedTheme;
  readonly recipes: Readonly<Record<string, PreparedComponent>>;
}

export interface NormalizedDesignSystem {
  readonly metadata: CompilationMetadata;
  readonly defaultMode: string;
  readonly systemModes: Readonly<{ light: string; dark: string }>;
  readonly modes: Readonly<Record<string, PreparedMode>>;
}

export interface TargetOptions {
  readonly adapter: string;
  readonly platform: Target;
  readonly versions?: Readonly<Record<string, string>>;
  readonly architecture?: string;
  readonly deviceFeatures?: readonly string[];
}

export interface CompilationContext extends TargetOptions {
  readonly modes: Readonly<Record<string, PreparedMode>>;
}

type CapabilityKind = 'component' | 'slot' | 'state' | 'property' | 'feature';

export interface CapabilityRequest {
  readonly kind: CapabilityKind;
  readonly mode: string;
  readonly component: string;
  readonly slot?: string;
  readonly state?: string;
  readonly property?: string;
  readonly feature?: string;
  readonly sourcePath: string;
  readonly required: boolean;
  readonly when?: RuleCondition;
  readonly candidate?: 'primary' | 'fallback';
  readonly value?: JsonValue;
}

export type CapabilitySupport =
  | { readonly status: 'direct' }
  | { readonly status: 'transformed'; readonly fidelity: 'equivalent' | 'approximate'; readonly reason: string }
  | { readonly status: 'conditional'; readonly available: boolean; readonly reason: string }
  | { readonly status: 'unsupported'; readonly reason: string };

export interface CapabilityReportEntry extends Omit<CapabilityRequest, 'candidate' | 'value'> {
  readonly adapter: string;
  readonly platform: Target;
  readonly classification: 'direct' | 'transformed' | 'conditional' | 'fallback' | 'unsupported-optional' | 'unsupported-required';
  readonly reason?: string;
}

export interface AdapterOutput {
  readonly files: readonly ArtifactFile[];
  readonly diagnostics?: readonly CompilerDiagnostic[];
}

export interface DesignSystemAdapter {
  readonly id: string;
  readonly platforms: readonly Target[];
  capabilities(request: CapabilityRequest, target: TargetOptions): CapabilitySupport;
  validate?(design: NormalizedDesignSystem, context: CompilationContext): readonly CompilerDiagnostic[];
  compile(design: NormalizedDesignSystem, context: CompilationContext): AdapterOutput;
}

export interface CompilationOptions {
  readonly adapters?: readonly DesignSystemAdapter[];
  readonly targets?: readonly TargetOptions[];
}

type CompilationReports = {
  readonly diagnostics: readonly CompilerDiagnostic[];
  readonly compatibility: readonly CapabilityReportEntry[];
};

export type CompilationResult = CompilationReports & (
  | { readonly ok: true; readonly metadata: CompilationMetadata; readonly files: readonly ArtifactFile[] }
  | { readonly ok: false }
);
