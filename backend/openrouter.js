// Adapt the campus research loop to OpenRouter chat completions.
export class OpenRouterClient {
  provider = 'openrouter';
  hostedSearch = false;
  constructor({ apiKey, fetchImpl = fetch }) {
    const label = 'OpenRouter';
    const endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    this.responses = { create: async (request, { signal } = {}) => {
      const messages = [{ role: 'system', content: request.instructions }];
      for (const item of request.input) {
        if (item.type === 'openrouter_message') messages.push(structuredClone(item.message));
        else if (item.type === 'function_call_output') messages.push({ role: 'tool', tool_call_id: item.call_id, content: item.output });
        else if (item.role) messages.push({ role: item.role, content: item.content });
      }
      const generate = async (extra) => {
        const response = await fetchImpl(endpoint, {
          method: 'POST', redirect: 'error',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Persona Campus' },
          body: JSON.stringify({ model: request.model, messages, max_tokens: request.max_output_tokens,
            provider: { require_parameters: true }, ...extra }),
          signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90000)]) : AbortSignal.timeout(90000),
        });
        const fail = status => Object.assign(new Error(`${label} request failed (HTTP ${status}).`), {
          status, code: `OPENROUTER_${status === 429 ? 'QUOTA' : status === 402 ? 'CREDITS' : 'REQUEST_FAILED'}`,
        });
        if (!response.ok) { await response.body?.cancel(); throw fail(response.status); }
        const result = await response.json();
        if (result.error) throw fail(Number(result.error.code) || 502);
        const choice = result.choices?.[0];
        if (!choice?.message || !['stop', 'tool_calls'].includes(choice.finish_reason)) {
          throw Object.assign(new Error(`${label} could not finish this answer. Try a narrower question.`), { code: 'AI_INCOMPLETE' });
        }
        return choice.message;
      };
      if (request.tool_choice !== 'none') {
        const message = await generate({
          tools: request.tools.filter(t => t.type === 'function').map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } })),
          tool_choice: request.tool_choice?.type === 'function' ? { type: 'function', function: { name: request.tool_choice.name } } : 'auto',
        });
        if (message.tool_calls?.length) return { output: [
          { type: 'openrouter_message', message },
          ...message.tool_calls.map(call => ({ type: 'function_call', call_id: call.id, name: call.function.name, arguments: call.function.arguments })),
        ] };
      }
      // Synthesize separately so providers need not combine tools and strict JSON.
      messages[0].content += '\nResearch is complete. Return the required JSON using only retrieved evidence; state any gaps.';
      const message = await generate({ response_format: { type: 'json_schema', json_schema: {
        name: request.text.format.name || 'campus_answer', strict: true, schema: request.text.format.schema,
      } } });
      return { output: [], output_text: message.content };
    } };
  }
}
