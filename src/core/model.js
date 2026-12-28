'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const ENGINES = Object.freeze({
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  bing: 'https://www.bing.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
  startpage: 'https://www.startpage.com/sp/search?query='
});
const TRACKERS = [
  'doubleclick.net','googleadservices.com','googlesyndication.com',
  'adnxs.com','scorecardresearch.com','quantserve.com','taboola.com',
  'outbrain.com','criteo.com','criteo.net','adform.net','adsrvr.org',
  'rubiconproject.com','casalemedia.com','openx.net','pubmatic.com',
  'mathtag.com','demdex.net','google-analytics.com','analytics.google.com',
  'hotjar.com','hotjar.io','connect.facebook.net','bat.bing.com'
];
const DEFAULTS = Object.freeze({
  engine: 'duckduckgo', home: '', theme: 'system', language: 'de',
  restore: true, shield: true, httpsOnly: true, stripTracking: true,
  dnt: true, blockPopups: true, clearHistoryOnExit: false,
  clearSiteDataOnExit: false, askDownload: true, downloadDir: '',
  customDomains: [], httpExceptions: [], zoom: 100, showBookmarks: true
});
const GROUPS = ['none', 'work', 'research', 'personal'];
function asHttp(value) {
  if (typeof value !== 'string' || value.length > 8192) return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return url;
  } catch { return null; }
}
function stripTracking(value) {
  const url = asHttp(value);
  if (!url) return value;
  for (const name of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(name) || /^(fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|yclid|twclid|ttclid)$/i.test(name)) url.searchParams.delete(name);
  }
  return url.href;
}
function domainList(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[\s,;]+/);
  return [...new Set(raw.map(x => String(x).toLowerCase().trim().replace(/^\*\./,'').replace(/\.$/,'')).filter(x => x.length <= 253 && /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(x) && !x.includes('..')))].slice(0, 1000);
}
function domainMatches(host, domain) { return host === domain || host.endsWith('.' + domain); }
function isBlocked(host, domains=[]) {
  const h = String(host).toLowerCase().replace(/\.$/, '');
  return [...TRACKERS, ...domains].some(d => domainMatches(h, d));
}
function resolveInput(input, prefs=DEFAULTS) {
  const value = String(input || '').trim().slice(0, 8192);
  if (!value) return null;
  const secure = value.match(/^https?:\/\//i);
  if (secure) {
    const url = asHttp(value);
    if (!url) return null;
    return prefs.stripTracking ? stripTracking(url.href) : url.href;
  }
  // Explicit unsafe or unsupported schemes are never interpreted as navigation.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^(localhost|(?:[\w-]+\.)+[\w-]+):\d/i.test(value)) return null;
  const looksLikeHost = !/\s/.test(value) && /^(localhost|\[[0-9a-f:]+\]|(?:[\w-]+\.)+[\w-]+)(?::\d+)?(?:[/?#].*)?$/i.test(value);
  if (looksLikeHost) {
    const url = asHttp('https://' + value);
    if (url) return prefs.stripTracking ? stripTracking(url.href) : url.href;
  }
  return (ENGINES[prefs.engine] || ENGINES.duckduckgo) + encodeURIComponent(value);
}
function cleanSettings(raw={}) {
  const s = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS).filter(k => typeof DEFAULTS[k] === 'boolean')) {
    if (typeof raw[key] === 'boolean') s[key] = raw[key];
  }
  s.engine = Object.hasOwn(ENGINES, raw.engine) ? raw.engine : DEFAULTS.engine;
  s.theme = ['system','dark','light'].includes(raw.theme) ? raw.theme : DEFAULTS.theme;
  s.language = ['de','en'].includes(raw.language) ? raw.language : DEFAULTS.language;
  s.home = asHttp(raw.home) ? asHttp(raw.home).href : '';
  s.downloadDir = typeof raw.downloadDir === 'string' && raw.downloadDir.length <= 1024 ? raw.downloadDir : '';
  s.zoom = Math.round(Math.max(50, Math.min(200, Number.isFinite(+raw.zoom) ? +raw.zoom : 100)));
  s.customDomains = domainList(raw.customDomains);
  s.httpExceptions = domainList(raw.httpExceptions);
  return s;
}
function sanitizeTab(raw) {
  return {url: asHttp(raw?.url)?.href || '', title: String(raw?.title || '').slice(0, 300), pinned: raw?.pinned === true,
    group: GROUPS.includes(raw?.group) ? raw.group : 'none', zoom: Math.round(Math.min(200, Math.max(50, Number(raw?.zoom) || 100)))};
}
function bookmark(raw) {
  const url = asHttp(raw?.url);
  if (!url) return null;
  return {id: typeof raw.id === 'string' && /^[\w-]{1,80}$/.test(raw.id) ? raw.id : randomUUID(),
    url: url.href, title: String(raw.title || url.hostname).slice(0, 300),
    folder: String(raw.folder || '').trim().slice(0, 100), added: Number.isFinite(raw.added) ? raw.added : Date.now()};
}
function cleanStore(raw={}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const clean = {
    settings: cleanSettings(source.settings && typeof source.settings === 'object' ? source.settings : {}),
    bookmarks: [], history: [], downloads: [], session: [], extensions: [], activeIndex: 0
  };
  for (const b of Array.isArray(source.bookmarks) ? source.bookmarks.slice(0,5000) : []) {
    const valid = bookmark(b);
    if (valid && !clean.bookmarks.some(x=>x.url===valid.url)) clean.bookmarks.push(valid);
  }
  clean.history = (Array.isArray(source.history) ? source.history : []).filter(x=>asHttp(x?.url)).slice(0,2000).map(x=>({url: asHttp(x.url).href, title: String(x.title||'').slice(0,300), at: Number(x.at)||Date.now()}));
  clean.downloads = (Array.isArray(source.downloads) ? source.downloads : []).filter(x=>x && typeof x.id==='string').slice(0,500).map(x=>({
    id: x.id, name: String(x.name||'Datei').slice(0,300), path: String(x.path||'').slice(0,2048),
    state: x.state === 'progressing' ? 'interrupted' : ['completed','cancelled','interrupted'].includes(x.state)?x.state:'interrupted', received: Number(x.received)||0, total: Number(x.total)||0, at: Number(x.at)||Date.now()
  }));
  clean.session = (Array.isArray(source.session) ? source.session : []).filter(x=>x && x.private !== true).slice(0,50).map(sanitizeTab);
  clean.activeIndex = Math.max(0, Math.min(clean.session.length-1, Number(source.activeIndex)||0));
  clean.extensions = (Array.isArray(source.extensions) ? source.extensions : []).filter(x=>x && typeof x.path==='string').slice(0,30).map(x=>({path:x.path.slice(0,2048),enabled: x.enabled!==false}));
  return clean;
}
class Store {
  constructor(file) {
    this.file = file; this.error = '';
    try { this.data = cleanStore(JSON.parse(fs.readFileSync(file,'utf8'))); }
    catch(e) {
      this.data = cleanStore();
      if (e.code !== 'ENOENT') {
        this.error = 'Vorhandene Profildaten konnten nicht gelesen werden.';
        try { fs.copyFileSync(file, file+'.damaged-'+Date.now()); } catch {}
      }
    }
  }
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(()=>this.flush(),250); }
  flush() {
    clearTimeout(this.timer);
    try {
      fs.mkdirSync(path.dirname(this.file),{recursive:true});
      const tmp = this.file+'.tmp';
      fs.writeFileSync(tmp,JSON.stringify(this.data,null,2),'utf8');
      fs.renameSync(tmp,this.file);
      this.error = '';
      return true;
    } catch(e) { this.error = 'Profildaten konnten nicht gespeichert werden: '+e.message; return false; }
  }
}
function htmlEscape(value) { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function htmlDecode(value) {
  return String(value).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(all,key)=>{
    const names={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
    if (key[0]!=='#') return names[key.toLowerCase()] || all;
    const n = key[1].toLowerCase()==='x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
    return Number.isInteger(n) && n>=0 && n<=0x10ffff && !(n>=0xd800 && n<=0xdfff) ? String.fromCodePoint(n) : all;
  });
}
function bookmarksToHtml(items) {
  const folders = new Map();
  for (const b of items) { if (!folders.has(b.folder)) folders.set(b.folder,[]); folders.get(b.folder).push(b); }
  const lines = ['<!DOCTYPE NETSCAPE-Bookmark-file-1>','<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">','<TITLE>Nexora Bookmarks</TITLE>','<H1>Bookmarks</H1>','<DL><p>'];
  const render = b => '<DT><A HREF="'+htmlEscape(b.url)+'">'+htmlEscape(b.title)+'</A>';
  for(const b of folders.get('')||[]) lines.push(render(b));
  for (const [folder, bs] of folders) if(folder) { lines.push('<DT><H3>'+htmlEscape(folder)+'</H3>','<DL><p>',...bs.map(render),'</DL><p>'); }
  return lines.concat('</DL><p>').join('\n');
}
function parseBookmarks(text) {
  const stack = []; let pending = '', found = [];
  const tokens = /<H3\b[^>]*>([\s\S]*?)<\/H3\s*>|<DL\b[^>]*>|<\/DL\s*>|<A\b[^>]*\bHREF\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/A\s*>/gi;
  for (const m of String(text).matchAll(tokens)) {
    if (/^<H3/i.test(m[0])) pending = htmlDecode(m[1].replace(/<[^>]*>/g,'')).trim().slice(0,100);
    else if (/^<DL/i.test(m[0])) { stack.push(pending); pending = ''; }
    else if (/^<\/DL/i.test(m[0])) stack.pop();
    else {
      const b = bookmark({url:htmlDecode(m[2] ?? m[3] ?? m[4]),title:htmlDecode((m[5]||'').replace(/<[^>]*>/g,'')),folder:stack.filter(Boolean).join(' / ')});
      if(b && found.length <5000 && !found.some(x=>x.url===b.url)) found.push(b);
    }
  }
  return found;
}
module.exports = {ENGINES,TRACKERS,DEFAULTS,GROUPS,asHttp,stripTracking,domainList,domainMatches,isBlocked,resolveInput,cleanSettings,sanitizeTab,bookmark,cleanStore,Store,bookmarksToHtml,parseBookmarks};
