import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const envFile = resolve(ROOT, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const provider = (process.env.AI_PROVIDER || 'groq').toLowerCase();
if (!['gemini', 'openai', 'openrouter', 'groq'].includes(provider)) throw new Error('AI_PROVIDER must be gemini, openai, openrouter, or groq.');
export const config = {
  provider,
  dataDir: resolve(process.env.PERSONA_DATA_DIR || resolve(ROOT, '.data')),
  model: provider === 'groq' ? (process.env.GROQ_MODEL || 'openai/gpt-oss-120b') : provider === 'openrouter' ? (process.env.OPENROUTER_MODEL || 'openrouter/free') : provider === 'gemini' ? (process.env.GEMINI_MODEL || 'gemini-3.8-flash') : (process.env.OPENAI_MODEL || 'gpt-6-astra'),
  embeddingModel: 'text-embedding-3-small',
  apiKey: (provider === 'groq' ? process.env.GROQ_API_KEY : provider === 'openrouter' ? process.env.OPENROUTER_API_KEY : provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY) || '',
  refreshMinutes: Math.max(5, Number(process.env.REFRESH_MINUTES) || 60),
  refreshBatch: Math.max(1, Math.min(500, Number(process.env.REFRESH_BATCH) || 30)),
  autoRefresh: process.env.AUTO_REFRESH !== 'false',
  apiToken: process.env.PERSONA_API_TOKEN || '',
  publicOrigin: process.env.PUBLIC_ORIGIN || '',
};
