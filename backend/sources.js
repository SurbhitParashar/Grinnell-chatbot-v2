import { load } from 'cheerio';
import robotsParser from 'robots-parser';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export const AGENT = 'PersonaCampusBot/1.0';
export const EXTRACTION_VERSION = 2;
const robotCache = new Map();
const skip = /\.(?:jpg|jpeg|png|gif|webp|svg|mp[34]|mov|zip|css|js|woff2?|ico|xlsx?|docx?)$/i;
export function officialUrl(value, base = 'https://www.grinnell.edu/') {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const u = new URL(value, base);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || !(u.hostname === 'grinnell.edu' || u.hostname.endsWith('.grinnell.edu'))) return null;
    if (skip.test(u.pathname) || /\/(?:user|admin|login|logout|search)(?:\/|$)/i.test(u.pathname)) return null;
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/.test(key)) u.searchParams.delete(key);
    return u.href.length <= 2000 ? u.href : null;
  } catch { return null; }
}
export function privateAddress(address) {
  if (isIP(address) === 4) return /^(?:0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.)/.test(address);
  return address === '::' || address === '::1' || /^(?:f[cd]|fe[89ab]|ff|::ffff:)/i.test(address);
}
export async function boundedFetch(value, { headers = {}, maxBytes = 12_000_000, signal, fetchImpl = fetch, checkDns = true } = {}) {
  let url = officialUrl(value);
  if (!url) throw new Error('Only public HTTPS Grinnell pages can be read.');
  for (let redirects = 0; redirects < 6; redirects++) {
    if (checkDns) {
      const addresses = await lookup(new URL(url).hostname, { all: true });
      if (!addresses.length || addresses.some(x => privateAddress(x.address))) throw new Error('Non-public destination blocked.');
    }
    const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000);
    const response = await fetchImpl(url, { redirect: 'manual', signal: combined, headers: { 'User-Agent': AGENT, Accept: 'text/html,application/pdf,application/xml,text/plain', ...headers } });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      url = officialUrl(response.headers.get('location') || '', url);
      if (!url) throw new Error('Redirect outside the permitted website was blocked.');
      continue;
    }
    if (Number(response.headers.get('content-length')) > maxBytes) { await response.body?.cancel(); throw new Error('Source exceeds the download limit.'); }
    const chunks = []; let size = 0;
    for await (const chunk of response.body || []) {
      size += chunk.length;
      if (size > maxBytes) throw new Error('Source exceeds the download limit.');
      chunks.push(chunk);
    }
    return { url, status: response.status, headers: response.headers, bytes: Buffer.concat(chunks) };
  }
  throw new Error('Too many redirects.');
}
export async function robotsAllowed(url, signal) {
  const origin = new URL(url).origin;
  let entry = robotCache.get(origin);
  if (!entry || Date.now() - entry.at > 3_600_000) {
    const response = await boundedFetch(`${origin}/robots.txt`, { maxBytes: 300000, signal });
    if (response.status !== 200 && response.status !== 404) throw new Error('Could not verify website crawl permissions.');
    entry = { at: Date.now(), parser: robotsParser(`${origin}/robots.txt`, response.status === 404 ? '' : response.bytes.toString()) };
    robotCache.set(origin, entry);
  }
  return entry.parser.isAllowed(url, AGENT) !== false;
}
export function extractHtml(html, url) {
  const $ = load(html);
  const title = ($('h1').first().text() || $('title').text()).trim().replace(/\s+/g, ' ');
  const robots = $('meta[name="robots"]').attr('content') || '';
  const modified = $('meta[property="article:modified_time"]').attr('content') || $('meta[name="dcterms.modified"]').attr('content') || null;
  $('script,style,nav,header,footer,noscript,svg,form,[aria-hidden="true"],.breadcrumb,.visually-hidden').remove();
  const main = $('main').first().length ? $('main').first() : $('[role="main"]').first().length ? $('[role="main"]').first() : $('body');
  const links = [...new Set(main.find('a[href]').map((_, a) => officialUrl($(a).attr('href'), url)).get().filter(Boolean))];
  const relatedLinks = main.find('a[href]').map((_, a) => ({url:officialUrl($(a).attr('href'),url),title:$(a).text().trim().replace(/\s+/g,' ')})).get().filter(a=>a.url);
  main.find('br').replaceWith('\n');
  // Preserve column meaning in every row, even when a long table is chunked.
  // Expand spans so a date cannot silently move into the next academic year.
  main.find('table').each((_, table) => {
    const grid=[]; const headings=[];
    $(table).find('tr').each((rowIndex, tr) => {
      grid[rowIndex] ||= []; let column=0;
      $(tr).children('td,th').each((__, cell) => {
        while(grid[rowIndex][column]!==undefined) column++;
        const value=$(cell).text().trim().replace(/\s+/g,' ');
        const rows=Math.min(100,Math.max(1,Number($(cell).attr('rowspan'))||1));
        const cols=Math.min(30,Math.max(1,Number($(cell).attr('colspan'))||1));
        for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) {grid[rowIndex+r] ||= [];grid[rowIndex+r][column+c]=value;}
        column+=cols;
      });
      headings[rowIndex]=$(tr).children('th').length>0&&!$(tr).children('td').length;
    });
    let labels=[];
    const lines=grid.map((row,i)=>{
      if(headings[i]) {labels=row;return row.join(' | ');}
      return row.map((value,c)=>labels[c]?`${labels[c]}: ${value}`:value).join(' | ');
    });
    const caption=$(table).find('caption').first().text().trim();
    $(table).replaceWith($('<pre></pre>').text(`\n${caption}\n${lines.join('\n')}\n`));
  });
  // Some contact blocks label an email link merely "Email".
  main.find('a[href^="mailto:"],a[href^="tel:"]').each((_,a)=>{
    const value=$(a).attr('href').replace(/^(mailto:|tel:)/,'').split('?')[0];
    if(!$(a).text().includes(value)) $(a).append(` (${value})`);
  });
  main.find('p,div,li,h1,h2,h3,h4,tr,section,article,br').each((_, el) => { $(el).prepend('\n'); });
  const text = main.text().replace(/[ \t\r]+/g, ' ').replace(/\n\s*\n/g, '\n').trim().slice(0, 160000);
  return { title, text, links, relatedLinks, modified, noindex: /noindex|none/i.test(robots) };
}
export async function readSource(url, previous, { force = false, signal } = {}) {
  if (!officialUrl(url)) throw new Error('Unsupported source URL.');
  if (!await robotsAllowed(url, signal)) throw Object.assign(new Error('This page is excluded by the website’s robots policy.'), {unindex:true});
  const headers = {};
  const reuse = !force && previous?.extractionVersion === EXTRACTION_VERSION;
  if (reuse && previous?.etag) headers['If-None-Match'] = previous.etag;
  if (reuse && previous?.lastModified) headers['If-Modified-Since'] = previous.lastModified;
  const result = await boundedFetch(url, { headers, signal });
  if (result.url !== url && !await robotsAllowed(result.url, signal)) throw Object.assign(new Error('Redirected page is excluded by robots policy.'), {unindex:true});
  const checkedAt = new Date().toISOString();
  if (/noindex|none/i.test(result.headers.get('x-robots-tag') || '')) throw Object.assign(new Error('Source opts out of indexing.'), {unindex:true});
  if (result.status === 304 && previous) return { ...previous, checkedAt, unchanged: true };
  if (result.status !== 200) { const e = new Error(`Website returned HTTP ${result.status}.`); e.status = result.status; throw e; }
  const contentType = result.headers.get('content-type') || '';
  let page;
  if (contentType.includes('pdf')) {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(result.bytes) });
    try { const parsed = await parser.getText(); page = { title: decodeURIComponent(new URL(result.url).pathname.split('/').pop()), text: parsed.text.slice(0, 160000), links: [], modified: null }; }
    finally { await parser.destroy(); }
  } else if (contentType.includes('html')) page = extractHtml(result.bytes.toString('utf8'), result.url);
  else throw new Error('Only HTML and PDF sources are indexed.');
  if (page.noindex) throw Object.assign(new Error('Source opts out of indexing.'), {unindex:true});
  if (page.text.length < 100) throw new Error('Not enough readable content; this page may need JavaScript or sign-in.');
  return { ...page, extractionVersion: EXTRACTION_VERSION, url: result.url, checkedAt, fetchedAt: checkedAt, etag: result.headers.get('etag'), lastModified: result.headers.get('last-modified'), contentType };
}
export function parseSitemap(xml) {
  const $ = load(xml, { xmlMode: true });
  return {
    sitemaps: $('sitemap > loc').map((_, e) => officialUrl($(e).text())).get().filter(Boolean),
    pages: $('url').map((_, e) => ({ url: officialUrl($(e).find('loc').first().text()), modified: $(e).find('lastmod').text() || null })).get().filter(x => x.url),
  };
}
