export async function retrieve(query, store, client, { signal } = {}) {
  const keyword = store.search(query, 12);
  let semantic = [];
  if (client?.embeddings && store.stats().embeddings) {
    try {
      const result = await client.embeddings.create({ model:'text-embedding-3-small',input:query,dimensions:512 }, {signal});
      semantic = store.semantic(result.data[0].embedding,'text-embedding-3-small');
    } catch { /* Keyword retrieval and live search remain available. */ }
  }
  const scores = new Map();
  for (const list of [keyword,semantic]) list.forEach((r,i) => { const old=scores.get(r.url); scores.set(r.url,{...r,score:(old?.score||0)+1/(60+i)}); });
  return [...scores.values()].sort((a,b)=>b.score-a.score).slice(0,8);
}
export async function embedPages(store, client, { limit = 200 } = {}) {
  if (!client?.embeddings) throw new Error('Page embeddings are only available with AI_PROVIDER=openai. Gemini, OpenRouter, and Groq use full-text retrieval and live page reads; no OpenAI requests are made.');
  let completed=0;
  while (completed<limit) {
    const pages=store.pendingEmbeddings(Math.min(32,limit-completed)); if (!pages.length) break;
    const result=await client.embeddings.create({model:'text-embedding-3-small',dimensions:512,input:pages.map(p=>`${p.title}\n${p.text.slice(0,10000)}`)});
    for (let i=0;i<pages.length;i++) store.saveVector(pages[i],result.data[i].embedding,'text-embedding-3-small');
    completed+=pages.length;
  }
  return completed;
}
