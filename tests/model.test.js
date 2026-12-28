'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../src/core/model');
test('validates supported schemes and denies credentials',()=>{
 for(const invalid of ['javascript:alert(1)','file:///etc/passwd','data:text/html,x','https://user:pass@example.com/','chrome://settings','mailto:test@example.com'])assert.equal(M.asHttp(invalid),null);
 assert.equal(M.asHttp('https://example.com/').hostname,'example.com');
});
test('address bar distinguishes URLs from search and rejects unsupported schemes',()=>{
 assert.equal(M.resolveInput('example.com'),'https://example.com/');
 assert.equal(M.resolveInput('localhost:8080'),'https://localhost:8080/');
 assert.equal(M.resolveInput('nexora browser'), 'https://duckduckgo.com/?q=nexora%20browser');
 assert.equal(M.resolveInput('javascript:alert(1)'),null);
 assert.equal(M.resolveInput('https://example.com/?utm_source=abc&id=7'),'https://example.com/?id=7');
});
test('tracking removal keeps unrelated parameters and fragments',()=>{
 assert.equal(M.stripTracking('https://example.com/?id=21&utm_campaign=abc&gclid=xyz#top'),'https://example.com/?id=21#top');
 assert.equal(M.stripTracking('https://example.com/?code=xyz&state=123'),'https://example.com/?code=xyz&state=123');
});
test('domain blocking requires hostname boundary',()=>{
 assert.equal(M.isBlocked('ads.doubleclick.net'),true);
 assert.equal(M.isBlocked('doubleclick.net.evil.test'),false);
 assert.equal(M.isBlocked('notdoubleclick.net'),false);
 assert.equal(M.isBlocked('www.example.net',['example.net']),true);
 assert.deepEqual(M.domainList(' *.EXAMPLE.com, example.com; /bad '.trim()),['example.com']);
});
test('settings normalization validates enum, flags and numeric limits',()=>{
 const s=M.cleanSettings({theme:'bad',engine:'evil',home:'javascript:alert(1)',zoom:9999,shield:'false',language:'en'});
 assert.equal(s.theme,'system'); assert.equal(s.engine,'duckduckgo'); assert.equal(s.home,'');assert.equal(s.zoom,200);assert.equal(s.shield,true);assert.equal(s.language,'en');
});
test('private tabs are excluded from persistent session data',()=>{
 const s=M.cleanStore({session:[{url:'https://example.com/',pinned:true},{url:'https://private.example/',private:true}],activeIndex:99});
 assert.equal(s.session.length,1);assert.equal(s.session[0].url,'https://example.com/');assert.equal(s.activeIndex,0);
});
test('bookmark round trip escapes HTML and keeps folders',()=>{
 const b=[M.bookmark({url:'https://example.com/?a=1&b=2',title:'A & <B>',folder:'Work & study'}),M.bookmark({url:'https://example.org',title:'Root'})];
 const result=M.parseBookmarks(M.bookmarksToHtml(b));
 assert.equal(result.length,2);
 const item=result.find(x=>x.url.includes('example.com'));
 assert.equal(item.title,'A & <B>');assert.equal(item.folder,'Work & study');assert.equal(item.url,'https://example.com/?a=1&b=2');
});
test('HTML import ignores dangerous links and duplicate URLs',()=>{
 const html='<DL><p><DT><A HREF="javascript:alert(1)">Do not import</A><DT><A HREF="https://safe.example/">Safe</A><DT><A HREF="https://safe.example/">Duplicate</A></DL>';
 const result=M.parseBookmarks(html);assert.equal(result.length,1);assert.equal(result[0].title,'Safe');
});
test('JSON profile writes atomically and recovers corrupt input',()=>{
 const dir=fs.mkdtempSync(path.join(process.cwd(),'.test-profile-')),file=path.join(dir,'profile.json');
 try{const store=new M.Store(file);store.data.settings.theme='light';assert.equal(store.flush(),true);assert.equal(new M.Store(file).data.settings.theme,'light');
 fs.writeFileSync(file,'invalid','utf8');const restored=new M.Store(file);assert.equal(restored.data.settings.theme,'system');assert.ok(restored.error);assert.ok(fs.readdirSync(dir).some(n=>n.includes('damaged')));}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('interrupted downloads are not incorrectly marked in progress after restart',()=>{
 assert.equal(M.cleanStore({downloads:[{id:'x',state:'progressing',name:'test'}]}).downloads[0].state,'interrupted');
});
