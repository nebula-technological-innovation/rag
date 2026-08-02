export interface Chunk {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  tokens: number;
}

export interface RAGDocument {
  id: string;
  source: string;
  content: string;
  metadata: Record<string, unknown>;
}

export interface RetrievalResult {
  chunk: Chunk;
  score: number;
}

export interface EmbeddingFunction {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

export const SUPPORTED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.py',
  '.md',
  '.json',
  '.yaml',
  '.yml',
  '.go',
  '.rs',
  '.java',
  '.kt',
  '.swift',
  '.c',
  '.cpp',
  '.h',
  '.hpp',
  '.rb',
  '.php',
  '.css',
  '.scss',
  '.html',
  '.svelte',
  '.vue',
  '.toml',
]);
