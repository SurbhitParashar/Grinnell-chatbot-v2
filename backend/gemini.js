import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

// Translate the research loop's message format without keeping shared conversation
// state. Preserve Gemini's complete model content, including thought signatures.
export function geminiContents(input) {
  const contents = [];
  const calls = new Map();
  const append = (role, parts) => {
    if (contents.at(-1)?.role === role) contents.at(-1).parts.push(...parts);
    else contents.push({ role, parts: [...parts] });
  };
  for (const item of input) {
    if (item.type === 'gemini_content') {
      contents.push(structuredClone(item.content));
      for (const call of item.calls) calls.set(call.call_id, call);
    } else if (item.type === 'function_call_output') {
      const call = calls.get(item.call_id);
      if (!call) throw new Error('Missing Gemini function call context.');
      append('user', [{ functionResponse: {
        name: call.name, ...(call.providerId ? { id: call.providerId } : {}),
        response: JSON.parse(item.output),
      } }]);
    } else if (item.role) {
      append(item.role === 'assistant' ? 'model' : 'user', [{ text: item.content }]);
    }
  }
  return contents;
}

export class GeminiClient {
  provider = 'gemini';
  hostedSearch = false;
  constructor({ apiKey, fetchImpl = fetch, retryDelayMs = 1200 }) {
    // Credentials remain in a closure, never in returned errors or browser data.
    this.responses = { create: async (request, { signal } = {}) => {
      const contents = geminiContents(request.input);
      const generate = async (body) => {
        const send = () => fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(request.model)}:generateContent`, {
          method: 'POST', redirect: 'error',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(body),
          signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90000)]) : AbortSignal.timeout(90000),
        });
        let response = await send();
        if ([500, 502, 503, 504].includes(response.status)) {
          await response.body?.cancel();
          await delay(retryDelayMs, undefined, { signal });
          response = await send();
        }
        if (!response.ok) {
          // Provider error bodies can echo user text/credentials. Do not retain them.
          await response.body?.cancel();
          throw Object.assign(new Error(`Gemini request failed (HTTP ${response.status}).`), {
            status: response.status, code: response.status === 429 ? 'GEMINI_QUOTA' : 'GEMINI_REQUEST_FAILED',
          });
        }
        const result = await response.json();
        const candidate = result.candidates?.[0];
        if (!candidate?.content || (candidate.finishReason && candidate.finishReason !== 'STOP')) {
          throw Object.assign(new Error('Gemini could not finish this answer. Try a narrower question.'), { code: 'AI_INCOMPLETE' });
        }
        return candidate.content;
      };
      const base = {
        systemInstruction: { parts: [{ text: request.instructions }] }, contents,
        generationConfig: { maxOutputTokens: request.max_output_tokens },
      };
      if (request.tool_choice !== 'none') {
        const declarations = request.tools.filter(t => t.type === 'function').map(t => ({
          name: t.name, description: t.description, parametersJsonSchema: t.parameters,
        }));
        const choice = request.tool_choice;
        const content = await generate({ ...base,
          tools: [{ functionDeclarations: declarations }],
          toolConfig: { functionCallingConfig: choice?.type === 'function'
            ? { mode: 'ANY', allowedFunctionNames: [choice.name] } : { mode: 'AUTO' } },
        });
        const calls = (content.parts || []).filter(p => p.functionCall).map(p => ({
          type: 'function_call', name: p.functionCall.name,
          call_id: randomUUID(), providerId: p.functionCall.id,
          arguments: JSON.stringify(p.functionCall.args || {}),
        }));
        if (calls.length) return { output: [{ type: 'gemini_content', content, calls }, ...calls] };
        // Separate research from JSON synthesis so tools and schema don't depend
        // on a preview combination feature. A draft is never returned to the user.
      }
      const content = await generate({ ...base,
        systemInstruction: { parts: [{ text: `${request.instructions}\nResearch is complete. Produce the final JSON using only the retrieved evidence. If evidence is insufficient, say so.` }] },
        generationConfig: { ...base.generationConfig,
          responseMimeType: 'application/json', responseJsonSchema: request.text.format.schema },
      });
      return { output: [], output_text: (content.parts || []).filter(p => !p.thought).map(p => p.text || '').join('') };
    } };
  }
}
