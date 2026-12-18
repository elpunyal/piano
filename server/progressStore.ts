import { readFile, writeFile } from 'node:fs/promises';

export interface PersistedStudioState {
  progress?: unknown;
  activeScoreId?: string;
  customScores?: unknown[];
  generatedGuides?: Record<string, unknown>;
  welcomeDismissed?: boolean;
  updatedAt: number;
}

export function createProgressStore(filePath: string) {
  return {
    async read(): Promise<PersistedStudioState | null> {
      try {
        return JSON.parse(await readFile(filePath, 'utf8')) as PersistedStudioState;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        return null;
      }
    },
    async write(data: Omit<PersistedStudioState, 'updatedAt'> & { updatedAt?: number }): Promise<PersistedStudioState> {
      const state: PersistedStudioState = { ...data, updatedAt: data.updatedAt ?? Date.now() };
      await writeFile(filePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
      return state;
    },
  };
}
