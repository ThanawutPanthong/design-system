import { createReadStream } from 'node:fs';
import { maxConfigBytes } from '../packages/schema/src/index.ts';

export async function readDesignSystem(path: string): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of createReadStream(path, { end: maxConfigBytes })) {
    if (!(chunk instanceof Buffer)) throw new Error('Expected a file byte stream.');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.length > maxConfigBytes) throw new Error('Configuration exceeds 2 MiB.');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
