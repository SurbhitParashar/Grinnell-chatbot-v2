import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { config } from './config.js';

export function chunksFor(text, size = 1800, overlap = 250) {
  const chunks = [];
  for (let start = 0; start < text.length; start += size - overlap) {
    const chunk = text.slice(start, start + size).trim();
    if (chunk.length > 50) chunks.push(chunk);
  }
  return chunks;
}
const stopwords = new Set('a an the is are was were what where when how can could do does i me my at to for of and or on in it this that please about grinnell college'.split(' '));
export function termsFor(query) { return [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])].filter(t => !stopwords.has(t)).slice(0, 24); }
function expandedQuery(query) {
  const aliases=[[/\b(wifi|wi-fi|internet|laptop)\b/i,' technology wireless network'],[/\b(calendar|registration|transcript|credits|exam)\b/i,' registrar'],[/\b(visa|international)\b/i,' oisa international'],[/\b(counseling|mental health|doctor)\b/i,' student health'],[/\b(dorm|roommate)\b/i,' housing residence'],[/\b(scholarship|tuition)\b/i,' financial aid']];
  return query + aliases.filter(([re])=>re.test(query)).map(([,words])=>words).join('');
}
export class SourceStore {
  constructor(path = resolve(config.dataDir, 'grinnell.sqlite')) {
    if (path !== ':memory:') mkdirSync(config.dataDir, { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS pages(url TEXT PRIMARY KEY,title TEXT NOT NULL,text TEXT NOT NULL,json TEXT NOT NULL,hash TEXT NOT NULL,checked_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS queue(url TEXT PRIMARY KEY,modified TEXT,priority INTEGER DEFAULT 0,checked_at TEXT,error TEXT,attempts INTEGER DEFAULT 0);
      CREATE VIRTUAL TABLE IF NOT EXISTS chunks USING fts5(url UNINDEXED,title,text,tokenize='porter unicode61');
      CREATE TABLE IF NOT EXISTS vectors(url TEXT PRIMARY KEY,hash TEXT NOT NULL,model TEXT NOT NULL,vector TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
  }
  get(url) { const row = this.db.prepare('SELECT json FROM pages WHERE url=?').get(url); return row ? JSON.parse(row.json) : null; }
  save(page) {
    const hash = createHash('sha256').update(page.text).digest('hex');
    const old = this.db.prepare('SELECT hash FROM pages WHERE url=?').get(page.url);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('INSERT OR REPLACE INTO pages VALUES (?,?,?,?,?,?)').run(page.url, page.title, page.text, JSON.stringify(page), hash, page.checkedAt);
      if (old?.hash !== hash) {
        this.db.prepare('DELETE FROM chunks WHERE url=?').run(page.url);
        this.db.prepare('DELETE FROM vectors WHERE url=?').run(page.url);
        const insert = this.db.prepare('INSERT INTO chunks(url,title,text) VALUES (?,?,?)');
        for (const chunk of chunksFor(page.text)) insert.run(page.url, page.title, chunk);
      }
      this.db.prepare('UPDATE queue SET checked_at=?,error=NULL,attempts=0 WHERE url=?').run(page.checkedAt, page.url);
      this.db.exec('COMMIT');
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  discover(pages) {
    const insert = this.db.prepare(`INSERT INTO queue(url,modified,priority) VALUES (?,?,?) ON CONFLICT(url) DO UPDATE SET checked_at=CASE WHEN excluded.modified IS NOT NULL AND excluded.modified<>COALESCE(queue.modified,'') THEN NULL ELSE queue.checked_at END, modified=COALESCE(excluded.modified,queue.modified),priority=MAX(queue.priority,excluded.priority)`);
    this.db.exec('BEGIN');
    try { for (const p of pages) insert.run(p.url, p.modified || null, p.priority ?? priorityFor(p.url)); this.db.exec('COMMIT'); }
    catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  next(limit = 30) {
    const fresh=this.db.prepare('SELECT * FROM queue WHERE checked_at IS NULL ORDER BY priority DESC LIMIT ?').all(limit);
    const stale=this.db.prepare(`SELECT * FROM queue WHERE checked_at IS NOT NULL AND checked_at < ? ORDER BY CASE WHEN error IS NULL THEN 0 ELSE 1 END,priority DESC,checked_at ASC LIMIT ?`).all(new Date(Date.now()-86400000).toISOString(),limit);
    // Reserve refresh capacity even while thousands of newly discovered URLs remain.
    const take=Math.min(stale.length,Math.ceil(limit*0.4));
    return [...stale.slice(0,take),...fresh.slice(0,limit-take),...stale.slice(take)].slice(0,limit);
  }
  fail(url, error) {
    this.db.prepare('UPDATE queue SET checked_at=?,error=?,attempts=attempts+1 WHERE url=?').run(new Date().toISOString(), error.message.slice(0, 250), url);
    if ([404, 410].includes(error.status) || error.unindex) this.remove(url);
  }
  remove(url) { for (const table of ['pages','chunks','vectors']) this.db.prepare(`DELETE FROM ${table} WHERE url=?`).run(url); }
  search(query, limit = 8) {
    const terms = termsFor(expandedQuery(query));
    if (!terms.length) return [];
    const match = terms.map(t => `"${t}"`).join(' OR ');
    const rows = this.db.prepare(`SELECT url,title,text,bm25(chunks,0,4,1) AS score FROM chunks WHERE chunks MATCH ? ORDER BY score LIMIT ?`).all(match, limit * 4);
    const seen = new Set();
    return rows.filter(r => { if (seen.has(r.url)) return false; seen.add(r.url); return true; }).slice(0, limit).map(r => ({ ...r, checkedAt: this.get(r.url)?.checkedAt }));
  }
  candidates(query, limit = 8) {
    const terms = termsFor(expandedQuery(query));
    if (!terms.length) return [];
    const rows=this.db.prepare('SELECT url,modified FROM queue').all();
    const docs=rows.map(r=>({...r,path:new URL(r.url).pathname.toLowerCase()}));
    const weights=new Map(terms.map(t=>[t,Math.log(1+docs.length/(1+docs.filter(r=>r.path.includes(t)).length))]));
    return docs.map(r=>({...r,score:terms.reduce((n,t)=>n+(r.path.includes(t)?weights.get(t):0),0)*(/\/news\//.test(r.path)?0.45:1)/(1+r.path.split('/').length*0.015)})).filter(r=>r.score).sort((a,b)=>b.score-a.score).slice(0,limit).map(({path,...r})=>r);
  }
  stats() {
    return { pages: this.db.prepare('SELECT count(*) AS n FROM pages').get().n, chunks: this.db.prepare('SELECT count(*) AS n FROM chunks').get().n,
      discovered: this.db.prepare('SELECT count(*) AS n FROM queue').get().n, failed: this.db.prepare('SELECT count(*) AS n FROM queue WHERE error IS NOT NULL').get().n,
      embeddings: this.db.prepare('SELECT count(*) AS n FROM vectors').get().n, lastChecked: this.db.prepare('SELECT max(checked_at) AS t FROM pages').get().t,
      lastCrawl: this.meta('lastCrawl') };
  }
  meta(key, value) { if (value !== undefined) this.db.prepare('INSERT OR REPLACE INTO meta VALUES (?,?)').run(key, JSON.stringify(value)); return JSON.parse(this.db.prepare('SELECT value FROM meta WHERE key=?').get(key)?.value || 'null'); }
  pendingEmbeddings(limit = 50) { return this.db.prepare('SELECT p.url,p.title,p.text,p.hash FROM pages p LEFT JOIN vectors v ON p.url=v.url WHERE v.url IS NULL LIMIT ?').all(limit); }
  saveVector(page, vector, model) { this.db.prepare('INSERT OR REPLACE INTO vectors VALUES (?,?,?,?)').run(page.url,page.hash,model,JSON.stringify(vector)); }
  semantic(vector, model, limit = 10) {
    return this.db.prepare('SELECT url,vector FROM vectors WHERE model=?').all(model).map(r => { const v=JSON.parse(r.vector); return {url:r.url,score:v.reduce((sum,x,i)=>sum+x*(vector[i]||0),0)}; }).sort((a,b)=>b.score-a.score).slice(0,limit).map(r=>({ ...r, ...this.get(r.url) }));
  }
  close() { this.db.close(); }
}
export function priorityFor(url) {
  let score = /academics|admission|financial-aid|student|dining|housing|calendar|library|health|safety|registrar|orientation|tuition|visit|map|accessibility|transport/i.test(url) ? 100 : 10;
  if (/\/news\//.test(url)) score -= 40;
  if (/\/node\/|\/person\//.test(url)) score -= 50;
  if (/\/about\/leadership\/offices-services\//.test(url)) score += 80;
  if (/\/campus-life\//.test(url)) score += 60;
  return score - new URL(url).pathname.split('/').length;
}
