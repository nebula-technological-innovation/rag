import type { EmbeddingFunction, RetrievalResult, Chunk } from '../types.js';

export class EmbeddingRetriever {
  private chunks: Chunk[] = [];
  private embeddings: Map<string, number[]> = new Map();

  constructor(private embedder: EmbeddingFunction) {}

  async index(chunks: Chunk[]): Promise<void> {
    this.chunks = chunks;
    const texts = chunks.map((c) => c.content);
    const batchSize = 10;

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const vectors = await this.embedder.embedBatch(batch);
      for (let j = 0; j < vectors.length; j++) {
        this.embeddings.set(chunks[i + j].id, vectors[j]);
      }
    }
  }

  async retrieve(query: string, topK = 5): Promise<RetrievalResult[]> {
    const queryVec = await this.embedder.embed(query);
    const scored: RetrievalResult[] = [];

    for (const chunk of this.chunks) {
      const vec = this.embeddings.get(chunk.id);
      if (!vec) continue;
      const score = this.cosineSimilarity(queryVec, vec);
      scored.push({ chunk, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  async retrieveWithContext(query: string, topK = 5): Promise<string> {
    const results = await this.retrieve(query, topK);
    if (results.length === 0) return '';
    return results
      .map((r) => `[${r.chunk.metadata.source ?? 'unknown'}]\n${r.chunk.content}`)
      .join('\n\n');
  }

  clear(): void {
    this.chunks = [];
    this.embeddings.clear();
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0,
      magA = 0,
      magB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    const denom = Math.sqrt(magA) * Math.sqrt(magB);
    return denom === 0 ? 0 : dot / denom;
  }
}
