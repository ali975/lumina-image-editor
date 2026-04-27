import type { Document } from '../types/editor';

export const runBatchDocuments = async (
  documents: Document[],
  exporter: (document: Document) => Promise<void>,
) => {
  for (const document of documents) {
    await exporter(document);
  }
};
