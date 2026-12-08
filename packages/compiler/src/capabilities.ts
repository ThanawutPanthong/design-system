import type { PreparedComponent, PreparedRecipeLayer, ResolvedStyleDeclaration } from '@design-system/core';
import type { CapabilityReportEntry, CapabilityRequest, CapabilitySupport, CompilerDiagnostic, DesignSystemAdapter, PreparedMode, TargetOptions } from './contracts.ts';

const unsupportedCodes = {
  component: 'UNKNOWN_COMPONENT_RECIPE',
  slot: 'UNSUPPORTED_COMPONENT_SLOT',
  state: 'UNSUPPORTED_COMPONENT_STATE',
  property: 'UNSUPPORTED_PROPERTY',
  feature: 'UNSUPPORTED_FEATURE',
} as const;

function allowed(support: CapabilitySupport, required: boolean): boolean {
  switch (support.status) {
    case 'direct': return true;
    case 'transformed': return !required || support.fidelity === 'equivalent';
    case 'conditional': return support.available;
    case 'unsupported': return false;
  }
}

function reason(support: CapabilitySupport): string {
  return support.status === 'direct' ? 'Supported directly.' : support.reason;
}

function layerHasRequired(layer: PreparedRecipeLayer): boolean {
  return Object.values(layer.styles).some((properties) => Object.values(properties ?? {}).some((rule) => rule?.required));
}

function slotHasRequired(layers: readonly PreparedRecipeLayer[], slot: string): boolean {
  return layers.some(({ styles }) => Object.values(styles[slot] ?? {}).some((rule) => rule?.required));
}

export function assessCapabilities(
  modes: Readonly<Record<string, PreparedMode>>,
  adapter: DesignSystemAdapter,
  target: TargetOptions,
) {
  const diagnostics: CompilerDiagnostic[] = [];
  const compatibility: CapabilityReportEntry[] = [];

  function evaluate(request: CapabilityRequest, declaration?: ResolvedStyleDeclaration): boolean | ResolvedStyleDeclaration {
    const { kind, required, mode, component, slot, state, property, feature, sourcePath, when } = request;
    const location = { mode, component, slot, state, property, feature, sourcePath, adapter: adapter.id, platform: target.platform };
    const subject = { ...location, kind, required, ...(when && { when }) };
    const emit = (
      severity: CompilerDiagnostic['severity'],
      code: string,
      message: string,
      resolution?: string,
    ) => {
      diagnostics.push({ ...location, severity, code, message, ...(resolution && { resolution }) });
    };
    const support = adapter.capabilities(request, target);
    if (support.status !== 'unsupported' && allowed(support, required)) {
      compatibility.push({
        ...subject,
        classification: support.status,
        ...(support.status !== 'direct' && { reason: support.reason }),
      });
      if (support.status === 'transformed' && support.fidelity === 'approximate') {
        emit('warning', 'APPROXIMATE_PLATFORM_TRANSFORMATION', support.reason, 'Apply the adapter transformation.');
      }
      return declaration ?? true;
    }
    if (declaration?.fallback !== undefined) {
      const fallback = adapter.capabilities({ ...request, candidate: 'fallback', value: declaration.fallback }, target);
      if (allowed(fallback, request.required)) {
        compatibility.push({ ...subject, classification: 'fallback', reason: reason(fallback) });
        emit('warning', 'FALLBACK_APPLIED', reason(support), `Use the configured fallback. ${reason(fallback)}`);
        return { value: declaration.fallback, required: declaration.required, sourcePath: declaration.sourcePath };
      }
    }
    compatibility.push({
      ...subject,
      classification: request.required ? 'unsupported-required' : 'unsupported-optional',
      reason: reason(support),
    });
    const requiredCode = request.kind === 'property' ? 'REQUIRED_PROPERTY_UNSUPPORTED' : 'REQUIRED_CAPABILITY_UNSUPPORTED';
    emit(request.required ? 'error' : 'warning', request.required ? requiredCode : unsupportedCodes[request.kind],
      reason(support), request.required ? 'Supply a supported declaration for the target.' : 'Skip the unsupported optional declaration.');
    return false;
  }

  function prepareRecipe(mode: string, recipe: PreparedComponent): PreparedComponent | undefined {
    const component = recipe.name;
    const prefix = `/components/${component}`;
    const base = { mode, component };
    if (!evaluate({ ...base, kind: 'component', sourcePath: prefix, required: recipe.layers.some(layerHasRequired) })) {
      return undefined;
    }
    const slots = recipe.slots.filter((slot, index) => evaluate({
      ...base, slot, kind: 'slot', sourcePath: `${prefix}/slots/${index}`, required: slotHasRequired(recipe.layers, slot),
    }));
    const states = recipe.states.filter((state) => evaluate({
      ...base, state, kind: 'state', sourcePath: `${prefix}/states/${state}`,
      required: recipe.layers.some((layer) => layer.when.states?.[state] === true && layerHasRequired(layer)),
    }));

    const layers: PreparedRecipeLayer[] = [];
    for (const layer of recipe.layers) {
      const { sourcePath } = layer;
      const conditions = Object.entries(layer.when.states ?? {});
      if (conditions.some(([state, value]) => value && !states.some((name) => name === state))) continue;
      const feature = layer.kind === 'responsive' ? 'responsive' : layer.kind === 'compound' ? 'compound' : undefined;
      if (feature && !evaluate({ ...base, feature, kind: 'feature', sourcePath, when: layer.when, required: layerHasRequired(layer) })) continue;
      const supportedConditions = conditions.filter(([state]) => states.some((name) => name === state));
      const { minWidth, variants } = layer.when;
      const condition = { ...(minWidth !== undefined && { minWidth }), ...(variants && { variants }) };
      const when = supportedConditions.length ? { ...condition, states: Object.fromEntries(supportedConditions) } : condition;
      const styles: Record<string, Record<string, ResolvedStyleDeclaration | null>> = Object.create(null);

      for (const slot of slots) {
        const declarations: Record<string, ResolvedStyleDeclaration | null> = Object.create(null);
        for (const [property, rule] of Object.entries(layer.styles[slot] ?? {})) {
          if (rule === null) declarations[property] = null;
          else if (rule) {
            const selected = evaluate({
              ...base, slot, property, kind: 'property', candidate: 'primary', value: rule.value,
              sourcePath: rule.sourcePath, required: rule.required, when,
            }, rule);
            if (typeof selected === 'object') declarations[property] = selected;
          }
        }
        if (Object.keys(declarations).length) styles[slot] = declarations;
      }
      if (Object.keys(styles).length) layers.push({ ...layer, when, styles });
    }
    return { ...recipe, slots, states, layers };
  }

  const compatibleModes: Record<string, PreparedMode> = Object.create(null);
  for (const [mode, prepared] of Object.entries(modes)) {
    const recipes: Record<string, PreparedComponent> = Object.create(null);
    for (const [name, recipe] of Object.entries(prepared.recipes)) {
      const compatible = prepareRecipe(mode, recipe);
      if (compatible) recipes[name] = compatible;
    }
    compatibleModes[mode] = { theme: prepared.theme, recipes };
  }
  return { modes: compatibleModes, diagnostics, compatibility };
}
