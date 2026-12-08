import { compileDesignSystem, formatDiagnostics } from '../packages/compiler/src/index.ts';
import { writeArtifacts } from '../packages/compiler/src/artifacts.ts';
import { optionsFor, type TargetSelection } from './design-system-targets.ts';
import { readDesignSystem } from './read-design-system.ts';

const argumentsList = process.argv.slice(2);
const selection: TargetSelection = argumentsList[0] === '--web' ? 'web' : argumentsList[0] === '--native' ? 'native' : 'universal';
const outputDefault = selection === 'universal' ? 'generated' : `packages/${selection}/generated`;
const [input = 'configs/design-system.json', output = outputDefault, ...extra]
  = selection === 'universal' ? argumentsList : argumentsList.slice(1);

try {
  if (extra.length || input.startsWith('--')) {
    throw new Error('Usage: pnpm compile:design-system [--web|--native] [input.json] [output-directory]');
  }
  const source = await readDesignSystem(input);
  const compilation = compileDesignSystem(source, await optionsFor(selection));
  if (compilation.diagnostics.length) process.stderr.write(formatDiagnostics(compilation.diagnostics));
  if (compilation.ok) {
    await writeArtifacts(output, compilation.files);
    console.log(`Generated ${compilation.files.length} verified artifacts in ${output}.`);
  } else {
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Design system compilation failed.');
  process.exitCode = 1;
}
