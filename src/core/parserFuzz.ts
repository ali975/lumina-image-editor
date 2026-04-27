import { readImageFile } from './import.ts';
import { readProjectPayload, readPsdLitePayload } from './project.ts';
import { readPsdFile } from './psd.ts';
import { readTiffFile } from './tiff.ts';
import { rejectRawImport } from './rawSupportPolicy.ts';
import { rejectXcfImport } from './xcfSupportPolicy.ts';

export type ParserFuzzTarget = 'psd' | 'tiff' | 'project' | 'psdlite' | 'raster' | 'xcf' | 'raw';

export interface ParserFuzzResult {
  target: ParserFuzzTarget;
  cases: number;
  crashes: Array<{ caseId: string; message: string }>;
}

const createFile = (bytes: Uint8Array, name: string, type = 'application/octet-stream') =>
  {
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return new File([buffer], name, { type });
  };

const byteAt = (bytes: Uint8Array, index: number) => bytes[index % Math.max(1, bytes.length)] ?? 0;

export const createMinimalPsdBytes = (width: number, height: number) => {
  const bytes = new Uint8Array(38);
  const view = new DataView(bytes.buffer);
  bytes.set([0x38, 0x42, 0x50, 0x53], 0);
  view.setUint16(4, 1, false);
  view.setUint16(12, 3, false);
  view.setUint32(14, height, false);
  view.setUint32(18, width, false);
  view.setUint16(22, 8, false);
  view.setUint16(24, 3, false);
  view.setUint32(26, 0, false);
  view.setUint32(30, 0, false);
  view.setUint32(34, 0, false);
  return bytes;
};

export const createMinimalTiffBytes = (width: number, height: number) => {
  const bytes = new Uint8Array(8 + 2 + 4 * 12 + 4);
  const view = new DataView(bytes.buffer);
  bytes.set([0x49, 0x49], 0);
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);
  view.setUint16(8, 4, true);

  const writeEntry = (index: number, tag: number, value: number) => {
    const offset = 10 + index * 12;
    view.setUint16(offset, tag, true);
    view.setUint16(offset + 2, 4, true);
    view.setUint32(offset + 4, 1, true);
    view.setUint32(offset + 8, value, true);
  };

  writeEntry(0, 256, width);
  writeEntry(1, 257, height);
  writeEntry(2, 259, 1);
  writeEntry(3, 262, 2);
  view.setUint32(10 + 4 * 12, 0, true);
  return bytes;
};

const mutateBytes = (seed: Uint8Array, iteration: number) => {
  const next = new Uint8Array(seed);
  if (next.length === 0) {
    return next;
  }

  const firstIndex = (iteration * 7) % next.length;
  const secondIndex = (iteration * 13 + 3) % next.length;
  next[firstIndex] = (next[firstIndex] ^ (iteration * 31)) & 0xff;
  next[secondIndex] = (next[secondIndex] + iteration * 17) & 0xff;
  return next.slice(0, Math.max(1, next.length - (iteration % Math.min(8, next.length))));
};

const createCorpus = (target: ParserFuzzTarget, iterations: number) => {
  const seeds: Uint8Array[] = [
    new Uint8Array(),
    new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]),
    new Uint8Array(Array.from({ length: 64 }, (_, index) => (index * 37) & 0xff)),
  ];

  if (target === 'psd') {
    seeds.push(createMinimalPsdBytes(16, 12));
  }

  if (target === 'tiff') {
    seeds.push(createMinimalTiffBytes(16, 12));
  }

  if (target === 'project' || target === 'psdlite') {
    const text = new TextEncoder().encode(
      target === 'psdlite'
        ? '{"version":999,"type":"psd-lite","state":{"documentsById":{},"documentOrder":[]}}'
        : '{"version":999,"state":{"documentsById":{},"documentOrder":[]}}',
    );
    seeds.push(text);
  }

  return Array.from({ length: iterations }, (_, index) => mutateBytes(seeds[index % seeds.length], index));
};

const runOneCase = async (target: ParserFuzzTarget, bytes: Uint8Array, caseId: string) => {
  switch (target) {
    case 'psd':
      await readPsdFile(createFile(bytes, `${caseId}.psd`));
      return;
    case 'tiff':
      await readTiffFile(createFile(bytes, `${caseId}.tiff`));
      return;
    case 'project':
      readProjectPayload(new TextDecoder().decode(bytes), `${caseId}.lumina`);
      return;
    case 'psdlite':
      readPsdLitePayload(new TextDecoder().decode(bytes), `${caseId}.psdlite`);
      return;
    case 'raster':
      await readImageFile(createFile(bytes, `${caseId}.png`, byteAt(bytes, 0) % 2 === 0 ? 'image/png' : 'application/octet-stream'));
      return;
    case 'xcf':
      rejectXcfImport(createFile(bytes, `${caseId}.xcf`, 'application/x-xcf'));
      return;
    case 'raw':
      rejectRawImport(createFile(bytes, `${caseId}.dng`, 'image/x-adobe-dng'));
      return;
    default:
      target satisfies never;
  }
};

export const runParserFuzzTarget = async (
  target: ParserFuzzTarget,
  iterations = 32,
): Promise<ParserFuzzResult> => {
  const crashes: ParserFuzzResult['crashes'] = [];
  const corpus = createCorpus(target, iterations);

  for (let index = 0; index < corpus.length; index += 1) {
    const caseId = `${target}-${index}`;
    try {
      await runOneCase(target, corpus[index], caseId);
    } catch (error) {
      if (error instanceof Error) {
        continue;
      }

      crashes.push({ caseId, message: String(error) });
    }
  }

  return {
    target,
    cases: corpus.length,
    crashes,
  };
};

export const runParserFuzzSuite = async (
  iterations = 32,
  targets: ParserFuzzTarget[] = ['psd', 'tiff', 'project', 'psdlite', 'xcf', 'raw'],
) => Promise.all(targets.map((target) => runParserFuzzTarget(target, iterations)));
