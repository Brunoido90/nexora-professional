'use strict';
// Invoked only by the explicit CI smoke-test flag with an isolated profile.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { setTimeout: wait } = require('node:timers/promises');

async function until(label, predicate, timeout = 20000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      if (await predicate()) return;
    } catch (error) { last = error; }
    await wait(150);
  }
  throw new Error(label + ' timed out' + (last ? ': '+last.message : ''));
}

async function runSmoke({win, active, store, snapshot, output}) {
  const checks = [];
  const shell = win.webContents;
  const evaluate = source => shell.executeJavaScript(source, false);
  const send = (name, payload = {}) =>
    evaluate('window.nexora.execute('+JSON.stringify(name)+','+JSON.stringify(payload)+')');
  let server;
  try {
    await until('Dashboard and preload IPC bridge', () =>
      evaluate('!!document.querySelector("#homeSearch") && !!document.querySelector("#newTab") && typeof window.nexora?.execute==="function"'));
    const initial = await send('state');
    assert.equal(initial.tabs.length, 1);
    assert.equal(initial.tabs[0].private, false);
    checks.push('Actual Electron window, dashboard and isolated preload IPC');

    // Optional visual evidence, using only the clean test dashboard.
    try {
      const screenshot = await shell.capturePage();
      if (!screenshot.isEmpty()) fs.writeFileSync(path.join(output,'dashboard.png'), screenshot.toPNG());
    } catch { /* Virtual desktop screenshots can be unavailable. */ }

    server = http.createServer((req,res) => {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end('<!DOCTYPE html><title>Nexora CI Test</title><main id="ci-test">Nexora local navigation test</main>');
    });
    await new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen(0,'127.0.0.1',resolve);
    });
    const base='http://127.0.0.1:'+server.address().port;
    // Permit HTTP only on loopback, only in this isolated test profile.
    assert.equal((await send('saveSettings',{httpExceptions:['127.0.0.1']})).ok,true);
    assert.equal((await send('navigate',{input:base+'/public?utm_source=ci&proof=1'})).ok,true);

    await until('Real local navigation', async()=>{
      const a=active();
      return !a?.loading && !a?.error && a?.view &&
        a.view.webContents.getURL()===base+'/public?proof=1' &&
        await a.view.webContents.executeJavaScript('document.querySelector("#ci-test")?.textContent')==='Nexora local navigation test';
    });
    assert.equal(await active().view.webContents.executeJavaScript('typeof require'), 'undefined');
    assert.equal(await active().view.webContents.executeJavaScript('typeof window.nexora'), 'undefined');
    assert.ok(store.data.history.some(x=>x.url===base+'/public?proof=1'));
    const publicSession=active().session;
    checks.push('Chromium WebContentsView loading, tracking-parameter removal, and website sandbox');

    await evaluate('document.getElementById("newPrivate").click()');
    await until('Private tab from real UI', async()=>
      snapshot().tabs.length===2 && active()?.private===true &&
      await evaluate('!!document.querySelector(".private-home")'));
    assert.equal((await send('navigate',{input:base+'/private'})).ok,true);
    await until('Private tab navigation',async()=>{
      const a=active();
      return !a?.loading && !a?.error && a?.view &&
        a.view.webContents.getURL()===base+'/private' &&
        await a.view.webContents.executeJavaScript('document.querySelector("#ci-test")?.textContent')==='Nexora local navigation test';
    });
    assert.ok(!store.data.history.some(x=>x.url===base+'/private'));
    assert.ok(!store.data.session.some(x=>x.url===base+'/private'));
    assert.notEqual(active().session, publicSession);
    checks.push('Private tab creation, real navigation, no persistent history or session record');

    assert.equal((await send('closeTab',{id:active().id})).ok,true);
    await until('Private tab closed',()=>snapshot().tabs.length===1 && active()?.private===false);
    assert.equal((await send('panel',{name:'privacy'})).ok,true);
    await until('Privacy UI',()=>evaluate('!!document.querySelector("#privacyForm")'));
    checks.push('Private-tab closure and privacy panel rendering');

    fs.writeFileSync(path.join(output,'smoke-result.json'),JSON.stringify({ok:true,checks,version:snapshot().version},null,2));
  } finally {
    if(server) {server.closeAllConnections?.();server.close();}
  }
}
module.exports = { runSmoke };
