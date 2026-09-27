import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const envFile = resolve(ROOT, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
export const config = {
  dataDir: resolve(process.env.PERSONA_DATA_DIR || resolve(ROOT, '.data')),
  model: process.env.OPENAI_MODEL || 'gpt-6-astra',
  embeddingModel: 'text-embedding-3-small',
  apiKey: process.env.OPENAI_API_KEY || '',
  refreshMinutes: Math.max(5, Number(process.env.REFRESH_MINUTES) || 60),
  refreshBatch: Math.max(1, Math.min(500, Number(process.env.REFRESH_BATCH) || 30)),
  autoRefresh: process.env.AUTO_REFRESH !== 'false',
  apiToken: process.env.PERSONA_API_TOKEN || '',
  publicOrigin: process.env.PUBLIC_ORIGIN || '',
};
