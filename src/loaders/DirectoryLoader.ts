import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative, resolve } from 'node:path';

import type { RAGDocument } from '../types.js';
import { SUPPORTED_EXTENSIONS } from '../types.js';

export class DirectoryLoader {
  private ignored = new Set([
    '.git',
    'node_modules',
    'dist',
    '.next',
    '.turbo',
    'build',
    '.cache',
    'coverage',
  ]);

  async load(dirPath: string, maxDepth = 10): Promise<RAGDocument[]> {
    const docs: RAGDocument[] = [];
    const absPath = resolve(dirPath);

    const walk = (dir: string, depth: number) => {
      if (depth > maxDepth) return;
      try {
        const entries = readdirSync(dir);
        for (const entry of entries) {
          if (entry.startsWith('.') || this.ignored.has(entry)) continue;
          const full = join(dir, entry);
          try {
            const s = statSync(full);
            if (s.isDirectory()) {
              walk(full, depth + 1);
            } else if (s.isFile() && SUPPORTED_EXTENSIONS.has(extname(entry))) {
              const content = readFileSync(full, 'utf-8');
              docs.push({
                id: `file-${Buffer.from(relative(process.cwd(), full)).toString('base64url').slice(0, 32)}`,
                source: relative(process.cwd(), full),
                content,
                metadata: {
                  path: full,
                  extension: extname(entry),
                  size: s.size,
                  modifiedAt: s.mtime.toISOString(),
                },
              });
            }
          } catch {
            continue;
          }
        }
      } catch {
        /* skip unreadable dirs */
      }
    };

    walk(absPath, 0);
    return docs;
  }

  async loadFile(filePath: string): Promise<RAGDocument | null> {
    const absPath = resolve(filePath);
    try {
      const content = readFileSync(absPath, 'utf-8');
      const s = statSync(absPath);
      return {
        id: `file-${Buffer.from(relative(process.cwd(), absPath)).toString('base64url').slice(0, 32)}`,
        source: relative(process.cwd(), absPath),
        content,
        metadata: {
          path: absPath,
          extension: extname(absPath),
          size: s.size,
          modifiedAt: s.mtime.toISOString(),
        },
      };
    } catch {
      return null;
    }
  }
}
