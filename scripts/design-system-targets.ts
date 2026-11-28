import type { CompilationOptions, TargetOptions } from '../packages/compiler/src/index.ts';

export type TargetSelection = 'universal' | 'web' | 'native' | 'all';

export async function optionsFor(selection: TargetSelection): Promise<CompilationOptions> {
  const targets: TargetOptions[] = [];
  const adapters = [];
  if (selection === 'web' || selection === 'all') {
    const { muiAdapter } = await import('../packages/mui-adapter/src/index.ts');
    adapters.push(muiAdapter);
    targets.push({ adapter: 'mui', platform: 'web', versions: { mui: '9.6.0' } });
  }
  if (selection === 'native' || selection === 'all') {
    const { nativeAdapter } = await import('../packages/native-adapter/src/index.ts');
    adapters.push(nativeAdapter);
    for (const platform of ['ios', 'android'] as const) {
      targets.push({ adapter: 'native', platform, versions: { reactNative: '0.85.3' }, architecture: 'new' });
    }
  }
  return { adapters, targets };
}
