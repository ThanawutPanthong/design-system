import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import type { ArtifactFile } from './contracts.ts';

type ManifestEntry = { path: string; bytes: number; sha256: string };
const manifestPath = 'manifest.json';

export function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function canonicalJson(value: unknown): string {
  const text = JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => compareText(left, right)))
      : item, 2);
  if (text === undefined) throw new Error('Cannot serialize an absent artifact value.');
  return `${text}\n`;
}

export function assertArtifactPath(path: string): void {
  const portableSegment = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}(?![\s\S])/;
  const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
  if (typeof path !== 'string' || path.length > 512 || path.split('/').some((part) =>
    !portableSegment.test(part) || part.endsWith('.') || reserved.test(part))) {
    throw new Error(`Unsafe artifact path "${path}".`);
  }
}

function sortedArtifacts(files: readonly ArtifactFile[]): ArtifactFile[] {
  const seen = new Set<string>();
  const directoryNames = new Map<string, string>();
  for (const { path, content } of files) {
    assertArtifactPath(path);
    const key = path.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate artifact path "${path}".`);
    seen.add(key);
    const parts = path.split('/');
    while (parts.length > 1) {
      parts.pop();
      const name = parts.join('/');
      const directoryKey = name.toLowerCase();
      const prior = directoryNames.get(directoryKey);
      if (prior && prior !== name) throw new Error(`Artifact directory casing collides at "${name}".`);
      directoryNames.set(directoryKey, name);
    }
    if (typeof content !== 'string' || Buffer.from(content, 'utf8').toString('utf8') !== content) {
      throw new Error(`Expected UTF-8 text at "${path}".`);
    }
    if (key.endsWith('.json')) {
      try {
        JSON.parse(content);
      } catch {
        throw new Error(`Invalid JSON artifact "${path}".`);
      }
    }
  }
  for (const directory of directoryNames.keys()) {
    if (seen.has(directory)) throw new Error(`Artifact paths collide at "${directory}".`);
  }
  return [...files].sort((a, b) => compareText(a.path, b.path));
}

function index(files: readonly ArtifactFile[]): ManifestEntry[] {
  return files.map(({ path, content }) => ({ path, bytes: Buffer.byteLength(content, 'utf8'), sha256: sha256(content) }));
}

export function sealArtifacts(files: readonly ArtifactFile[]): readonly ArtifactFile[] {
  const sorted = sortedArtifacts(files);
  if (sorted.some(({ path }) => path.toLowerCase() === manifestPath || path.toLowerCase().startsWith(`${manifestPath}/`))) {
    throw new Error('The build tool owns manifest.json.');
  }
  return Object.freeze([...sorted, { path: manifestPath, content: canonicalJson({ version: 1, files: index(sorted) }) }]
    .sort((a, b) => compareText(a.path, b.path)).map((file) => Object.freeze({ ...file })));
}

export function verifyArtifacts(files: readonly ArtifactFile[]): void {
  const sorted = sortedArtifacts(files);
  const manifest = sorted.find(({ path }) => path === manifestPath);
  const payload = sorted.filter(({ path }) => path !== manifestPath);
  const expected = canonicalJson({ version: 1, files: index(payload) });
  if (!manifest || manifest.content !== expected) throw new Error('Artifact manifest does not match the generated files.');
}

async function readManaged(directory: string): Promise<ArtifactFile[]> {
  if (!(await lstat(directory)).isDirectory()) throw new Error('Artifact output must be a real directory.');
  const manifest = await lstat(join(directory, manifestPath)).catch(() => undefined);
  if (!manifest?.isFile()) throw new Error('Refusing to replace an unmanaged artifact directory.');
  const files: ArtifactFile[] = [];
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  async function visit(folder: string, prefix = ''): Promise<void> {
    const entries = await readdir(folder, { withFileTypes: true });
    if (!entries.length) throw new Error(`Unexpected empty directory "${prefix}".`);
    for (const entry of entries) {
      const path = `${prefix}${entry.name}`;
      assertArtifactPath(path);
      const location = join(folder, entry.name);
      if (entry.isDirectory()) await visit(location, `${path}/`);
      else if (entry.isFile()) {
        files.push({ path, content: decoder.decode(await readFile(location)) });
      } else throw new Error(`Unexpected non-file entry "${path}".`);
    }
  }

  await visit(directory);
  try {
    verifyArtifacts(files);
  } catch (error) {
    throw new Error('Refusing to replace an unmanaged or modified artifact directory.', { cause: error });
  }
  return files;
}

export async function writeArtifacts(output: string, files: readonly ArtifactFile[]): Promise<void> {
  // Capture caller-owned data before awaiting filesystem operations.
  const snapshot = files.map((file) => ({ ...file }));
  verifyArtifacts(snapshot);
  const directory = resolve(output);
  const parent = dirname(directory);
  if (directory === parent) throw new Error('Cannot write artifacts to a filesystem root.');
  const folder = basename(directory);

  await mkdir(parent, { recursive: true });
  const lock = join(parent, `.${folder}.compile-lock`);
  await mkdir(lock);
  try {
    const existing = await lstat(directory).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return undefined;
    });
    if (existing) {
      const current = await readManaged(directory);
      const currentManifest = current.find(({ path }) => path === manifestPath)?.content;
      const nextManifest = snapshot.find(({ path }) => path === manifestPath)?.content;
      // Both manifests have been verified against their files.
      if (currentManifest === nextManifest) return;
    }

    const staging = await mkdtemp(join(lock, 'stage-'));
    const previous = join(lock, 'previous');
    let installed = false;
    let backedUp = false;
    try {
      for (const { path, content } of snapshot) {
        const dest = join(staging, ...path.split('/'));
        await mkdir(dirname(dest), { recursive: true });
        await writeFile(dest, content, { encoding: 'utf8', flag: 'wx' });
      }
      await readManaged(staging);

      if (existing) {
        await rename(directory, previous);
        backedUp = true;
      }
      await rename(staging, directory);
      installed = true;
    } catch (error) {
      if (backedUp) {
        try {
          await rename(previous, directory);
          backedUp = false;
        } catch (restoreError) {
          throw new AggregateError([error, restoreError], `Previous artifacts preserved at "${previous}".`);
        }
      }
      throw error;
    } finally {
      await rm(staging, { recursive: true, force: true });
      if (installed && backedUp) await rm(previous, { recursive: true });
    }
  } finally {
    // A failed restore may leave the previous artifact set in this directory.
    if ((await readdir(lock)).length === 0) await rmdir(lock);
  }
}
