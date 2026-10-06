import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

// One constrained response can either request more evidence or answer. This
// avoids unsupported tools + structured-output combinations, phantom JSON tool
// calls, and paying the free token quota for a discarded answer draft.
export class GroqClient {
  hostedSearch = false;
  compactResearch = true;
  constructor({ apiKey, fetchImpl = fetch, wait = delay }) {
    this.responses = { create: async (request, { signal, onProgress = () => {} } = {}) => {
      const research = request.tool_choice !== 'none';
      const available = request.tools.filter(t => t.type === 'function');
      const schema = research && available.length ? {
        type: 'object', additionalProperties: false, required: ['requests', 'answer'], properties: {
          requests: { type: 'array', items: { anyOf: available.map(tool => ({
            type: 'object', additionalProperties: false, required: ['name', 'arguments'],
            description: tool.description, properties: { name: { type: 'string', enum: [tool.name] }, arguments: tool.parameters },
          })) } },
          answer: { anyOf: [{ type: 'null' }, request.text.format.schema] },
        },
      } : request.text.format.schema;
      const forced = request.tool_choice?.type === 'function' ? request.tool_choice.name : null;
      const instructions = `${request.instructions}\n${research && available.length
        ? `Return a JSON research decision. If retrieved evidence answers the question, set requests=[] and put the complete answer in answer. Otherwise set answer=null and request up to 3 focused searches/page reads using the defined request schemas. These are data requests executed by the app, not native API tools. Do not repeat an already completed request unless you need a different focus. ${forced ? `First request ${forced} before answering.` : ''}`
        : 'Research is complete. Return the answer JSON from the available evidence and clearly state remaining gaps.'}\nFinal answer checks: use the table field (2-4 columns), NEVER Markdown tables in body. Include all sources needed for each section, such as both the address directory and hours page. Missing information means "not published", not "no" or a guessed fact. Preserve weekday/weekend and seasonal qualifications for hours. Calendar rows must preserve the published event and date: list break begins and classes resume as SEPARATE rows; never infer a break end date/range or a closure from a holiday name. Identify already-past versus upcoming dates. For broad dining requests give 5-7 useful examples with complete published addresses/phones, rather than an incomplete exhaustive list. Do not claim a venue accepts meal-plan credit unless a retrieved source explicitly confirms it.`;
      const payload = { model: request.model,
        messages: [{ role: 'system', content: instructions }, ...request.input.filter(item => item.role)],
        max_tokens: Math.min(request.max_output_tokens, 3500), reasoning_effort: 'medium',
        response_format: { type: 'json_schema', json_schema: { name: 'campus_research', strict: true, schema } },
      };
      const timeout = AbortSignal.timeout(90000);
      const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
      for (let attempt = 0; attempt < 2; attempt++) {
        combined.throwIfAborted();
        const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST', redirect: 'error', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: combined,
        });
        const retry = Number(response.headers.get('retry-after'));
        if (!response.ok) {
          // Only honor short, explicit rate-limit waits. Never retry daily quota,
          // oversized prompts, authentication or billing errors automatically.
          let errorCode;
          try { errorCode = (await response.json()).error?.code; } catch { /* Never expose upstream content. */ }
          if (response.status === 429 && attempt === 0 && retry > 0 && retry <= 60) {
            onProgress(`The free API is busy. Retrying in ${Math.ceil(retry)} seconds…`);
            await wait(Math.ceil(retry * 1000) + 1000, undefined, { signal: combined });
            continue;
          }
          if (response.status === 400 && errorCode === 'json_validate_failed' && attempt === 0) {
            onProgress('Checking the answer format…');
            payload.messages[0].content += '\nThe previous response failed schema validation. Match the response schema exactly, with no extra fields or text.';
            continue;
          }
          throw Object.assign(new Error(`Groq request failed (HTTP ${response.status}).`), {
            status: response.status, code: response.status === 429 ? 'GROQ_QUOTA' : 'GROQ_REQUEST_FAILED',
          });
        }
        const result = await response.json();
        if (result.error) throw Object.assign(new Error('Groq could not complete the request.'), { code: 'GROQ_REQUEST_FAILED' });
        const choice = result.choices?.[0];
        if (choice?.finish_reason !== 'stop' || !choice.message?.content) {
          throw Object.assign(new Error('Groq could not finish this answer. Try a narrower question.'), { code: 'AI_INCOMPLETE' });
        }
        if (!research || !available.length) return { output: [], output_text: choice.message.content };
        const decision = JSON.parse(choice.message.content);
        if (!Array.isArray(decision.requests)) throw new Error('Invalid research decision.');
        if (decision.requests.length) {
          const output = decision.requests.slice(0, 3).map(call => {
            if (!available.some(tool => tool.name === call.name) || !call.arguments || typeof call.arguments !== 'object') throw new Error('Invalid research request.');
            return { type: 'function_call', call_id: randomUUID(), name: call.name, arguments: JSON.stringify(call.arguments) };
          });
          return { output };
        }
        if (!decision.answer || forced) throw new Error('Groq did not complete the required research. Please retry.');
        return { output: [], output_text: JSON.stringify(decision.answer) };
      }
    } };
  }
}
