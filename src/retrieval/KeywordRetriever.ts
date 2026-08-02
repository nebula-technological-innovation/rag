import type { Chunk, RetrievalResult } from '../types.js';

export class KeywordRetriever {
  private chunks: Chunk[] = [];

  index(chunks: Chunk[]): void {
    this.chunks = chunks;
  }

  retrieve(query: string, topK = 10): RetrievalResult[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];

    const scored = this.chunks.map((chunk) => {
      const lower = chunk.content.toLowerCase();
      const score = terms.reduce((s, t) => s + (lower.includes(t) ? 1 : 0), 0);
      return { chunk, score };
    });

    return scored
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  clear(): void {
    this.chunks = [];
  }
}
