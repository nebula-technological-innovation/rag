import { TextChunker } from '../chunking/TextChunker.js';
import { EmbeddingRetriever } from '../retrieval/EmbeddingRetriever.js';
import { KeywordRetriever } from '../retrieval/KeywordRetriever.js';
import type { Chunk, EmbeddingFunction, RAGDocument, RetrievalResult } from '../types.js';

export class RagIndex {
  private chunker: TextChunker;
  private embedRetriever: EmbeddingRetriever;
  private keywordRetriever: KeywordRetriever;
  private allChunks: Chunk[] = [];
  private useSemantic: boolean;

  constructor(
    embedder?: EmbeddingFunction,
    options?: {
      chunkSize?: number;
      chunkOverlap?: number;
    },
  ) {
    this.chunker = new TextChunker(options?.chunkSize ?? 1000, options?.chunkOverlap ?? 200);
    this.embedRetriever = embedder
      ? new EmbeddingRetriever(embedder)
      : (null as unknown as EmbeddingRetriever);
    this.keywordRetriever = new KeywordRetriever();
    this.useSemantic = !!embedder;
  }

  async indexDocuments(docs: RAGDocument[]): Promise<number> {
    const chunks: Chunk[] = [];
    for (const doc of docs) {
      const docChunks = this.chunker.chunk(doc);
      chunks.push(...docChunks);
    }
    this.allChunks = chunks;
    this.keywordRetriever.index(chunks);
    if (this.useSemantic) {
      await this.embedRetriever.index(chunks);
    }
    return chunks.length;
  }

  async indexDocument(doc: RAGDocument): Promise<number> {
    return this.indexDocuments([doc]);
  }

  async retrieve(query: string, topK = 5): Promise<RetrievalResult[]> {
    if (this.useSemantic) {
      return this.embedRetriever.retrieve(query, topK);
    }
    return this.keywordRetriever.retrieve(query, topK);
  }

  async retrieveWithContext(query: string, topK = 5): Promise<string> {
    if (this.useSemantic) {
      return this.embedRetriever.retrieveWithContext(query, topK);
    }
    const results = this.keywordRetriever.retrieve(query, topK);
    return results
      .map((r) => `[${r.chunk.metadata.source ?? 'unknown'}]\n${r.chunk.content}`)
      .join('\n\n');
  }

  clear(): void {
    this.allChunks = [];
    this.keywordRetriever.clear();
    if (this.useSemantic) {
      this.embedRetriever.clear();
    }
  }

  getChunks(): Chunk[] {
    return [...this.allChunks];
  }
}
