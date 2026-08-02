import { createHash } from 'node:crypto';

import type { Chunk } from '../types.js';

export class TextChunker {
  constructor(
    private chunkSize = 1000,
    private overlap = 200,
  ) {}

  chunk(document: {
    content: string;
    source?: string;
    metadata?: Record<string, unknown>;
  }): Chunk[] {
    const chunks: Chunk[] = [];
    const text = document.content;
    const source = document.source ?? 'unknown';
    const baseMeta = document.metadata ?? {};

    let start = 0;
    let index = 0;
    while (start < text.length) {
      const end = Math.min(start + this.chunkSize, text.length);
      const content = text.slice(start, end);
      const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);

      chunks.push({
        id: `${source}-${index}-${hash}`,
        content,
        metadata: {
          ...baseMeta,
          source,
          chunkIndex: index,
          startOffset: start,
          endOffset: end,
        },
        tokens: Math.ceil(content.length / 4),
      });

      index++;
      start += this.chunkSize - this.overlap;
      if (start >= text.length) break;
    }

    return chunks;
  }

  chunkByParagraph(
    document: { content: string; source?: string; metadata?: Record<string, unknown> },
    maxLines = 50,
  ): Chunk[] {
    const paragraphs = document.content.split(/\n\s*\n/);
    const chunks: Chunk[] = [];
    let buffer: string[] = [];
    let lineCount = 0;

    for (const para of paragraphs) {
      const lines = para.split('\n').length;
      if (lineCount + lines > maxLines && buffer.length > 0) {
        const content = buffer.join('\n\n');
        const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
        chunks.push({
          id: `${document.source ?? 'unknown'}-para-${chunks.length}-${hash}`,
          content,
          metadata: { ...document.metadata, source: document.source },
          tokens: Math.ceil(content.length / 4),
        });
        buffer = [para];
        lineCount = lines;
      } else {
        buffer.push(para);
        lineCount += lines;
      }
    }

    if (buffer.length > 0) {
      const content = buffer.join('\n\n');
      const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
      chunks.push({
        id: `${document.source ?? 'unknown'}-para-${chunks.length}-${hash}`,
        content,
        metadata: { ...document.metadata, source: document.source },
        tokens: Math.ceil(content.length / 4),
      });
    }

    return chunks;
  }
}
