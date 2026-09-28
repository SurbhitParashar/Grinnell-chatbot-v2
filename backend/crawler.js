import { boundedFetch, parseSitemap, readSource, officialUrl, EXTRACTION_VERSION } from './sources.js';
import { setTimeout as delay } from 'node:timers/promises';

export class Crawler {
  constructor(store) { this.store = store; this.running = false; this.inflight = new Map(); }
  async discover(signal) {
    const queue = ['https://www.grinnell.edu/sitemap.xml']; const seen = new Set(); let count = 0;
    while (queue.length && seen.size < 30) {
      const url = queue.shift(); if (seen.has(url)) continue; seen.add(url);
      const response = await boundedFetch(url, { maxBytes: 20_000_000, signal });
      if (response.status !== 200) throw new Error(`Sitemap unavailable (${response.status}).`);
      const parsed = parseSitemap(response.bytes.toString());
      this.store.discover(parsed.pages); count += parsed.pages.length; queue.push(...parsed.sitemaps);
    }
    this.store.meta('discovery', { at: new Date().toISOString(), pages: count });
    return count;
  }
  async read(url, { fresh = false, signal } = {}) {
    url = officialUrl(url); if (!url) throw new Error('Only official Grinnell URLs are supported.');
    const previous = this.store.get(url);
    if (!fresh && previous?.extractionVersion === EXTRACTION_VERSION && Date.now() - Date.parse(previous.checkedAt) < 3600000) return { ...previous, cache: true };
    if (this.inflight.has(url)) return this.inflight.get(url);
    const promise = (async () => {
      const page = await readSource(url, previous, { signal });
      this.store.discover([{ url: page.url }]); this.store.save(page);
      this.store.discover(page.links.slice(0, 250).filter(link => new URL(link).hostname === 'www.grinnell.edu').map(link => ({ url: link })));
      if (page.url !== url) this.store.db.prepare('UPDATE queue SET checked_at=?,error=NULL WHERE url=?').run(page.checkedAt,url);
      return page;
    })().catch(e => { this.store.fail(url,e); throw e; }).finally(() => this.inflight.delete(url));
    this.inflight.set(url, promise); return promise;
  }
  async run({ limit = 100, discover = true, onProgress = () => {}, signal } = {}) {
    if (this.running) return { skipped: true }; this.running = true;
    const report = { startedAt: new Date().toISOString(), checked: 0, failed: 0, errors: [] };
    try {
      if (discover) await this.discover(signal);
      for (const job of this.store.next(limit)) {
        signal?.throwIfAborted();
        try { await this.read(job.url, { fresh: true, signal }); report.checked++; }
        catch (e) { if (signal?.aborted) throw e; report.failed++; report.errors.push({url:job.url,error:e.message}); }
        onProgress({ ...report, url:job.url });
        this.store.meta('lastCrawl', { ...report, errors:report.errors.slice(-30), running:true });
        await delay(750, undefined, { signal });
      }
      return report;
    } finally { report.finishedAt = new Date().toISOString(); this.store.meta('lastCrawl', {...report,running:false}); this.running = false; }
  }
}
