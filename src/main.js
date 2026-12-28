'use strict';
const { app, BrowserWindow, WebContentsView, session, ipcMain, dialog, Menu, shell, clipboard, nativeTheme } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const M = require('./core/model');

app.enableSandbox();
app.setName('Nexora Professional');
const smokeDirectory = process.argv.includes('--nexora-ci-smoke') && process.env.CI === 'true'
  && process.env.NEXORA_CI_SMOKE_DIRECTORY && path.isAbsolute(process.env.NEXORA_CI_SMOKE_DIRECTORY)
  ? process.env.NEXORA_CI_SMOKE_DIRECTORY : null;
const profileDirectory = smokeDirectory ? path.join(smokeDirectory, 'isolated-profile')
  : path.join(app.getPath('appData'), 'Nexora Professional');
if (smokeDirectory) fs.mkdirSync(profileDirectory, { recursive: true });
app.setPath('userData', profileDirectory);
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();

let win, store, normalSession, closing = false, panel = 'browse', activeId = null, viewport = null, reader = null, find = null;
let extensionInfo = [], tabs = [], closedTabs = [], privateDownloads = [], totalBlocked = 0;
let stateTimer, downloadItems = new Map(), webTabs = new Map(), configured = new WeakSet();
const data = () => store.data;
const prefs = () => data().settings;
const active = () => tabs.find(t => t.id === activeId);
const tabById = id => tabs.find(t => t.id === id);
const notice = message => { if(win && !win.isDestroyed()) win.webContents.send('nexora:notice', String(message)); };
const shortcut = command => { if(win && !win.isDestroyed()) win.webContents.send('nexora:shortcut', command); };
const t = (de,en) => prefs().language === 'en' ? en : de;
const site = value => M.asHttp(value)?.hostname || '';
const displayUrl = value => M.asHttp(value)?.href || '';
function snapshot() {
  const current = active();
  return {
    tabs: tabs.map(x=>({id:x.id,url:x.url,title:x.title,private:x.private,pinned:x.pinned,group:x.group,loading:x.loading,error:x.error,blocked:x.blocked,popupBlocked:x.popupBlocked,paused:x.paused,zoom:x.zoom,
      back: !!x.view?.webContents.navigationHistory.canGoBack(),forward:!!x.view?.webContents.navigationHistory.canGoForward()})),
    activeId, panel, settings:prefs(), bookmarks:data().bookmarks, history:current?.private ? [] : data().history,
    downloads:current?.private ? privateDownloads : data().downloads,
    extensions: extensionInfo, totalBlocked, reader, find, storeError:store.error,
    systemDark:nativeTheme.shouldUseDarkColors, version:app.getVersion()
  };
}
function emit(immediate=false) {
  if (!win || win.isDestroyed()) return;
  if (immediate) { clearTimeout(stateTimer); win.webContents.send('nexora:state', snapshot()); }
  else if (!stateTimer) stateTimer = setTimeout(()=>{stateTimer=null; if(win&&!win.isDestroyed()) win.webContents.send('nexora:state',snapshot());},70);
  if (immediate) stateTimer=null;
}
function saveSession() {
  const publicTabs = tabs.filter(x=>!x.private);
  data().session = publicTabs.slice(0,50).map(M.sanitizeTab);
  data().activeIndex = Math.max(0, publicTabs.findIndex(x=>x.id===activeId));
  store.schedule();
}
function relayout() {
  if (!win || win.isDestroyed()) return;
  const a=active();
  const size=win.getContentBounds();
  for (const tab of tabs) {
    if (!tab.view) continue;
    const visible = !!(tab === a && panel==='browse' && tab.url && !tab.error && viewport &&
      viewport.width>0 && viewport.height>0);
    tab.view.setVisible(visible);
    if(visible) {
      const x=Math.max(0,Math.min(size.width,Math.floor(viewport.x)));
      const y=Math.max(0,Math.min(size.height,Math.floor(viewport.y)));
      tab.view.setBounds({x,y,width:Math.max(0,Math.min(size.width-x,Math.floor(viewport.width))),height:Math.max(0,Math.min(size.height-y,Math.floor(viewport.height)))});
    }
  }
}
function showPanel(value) {
  if (!['browse','bookmarks','history','downloads','settings','privacy','extensions','tabs','reader'].includes(value)) return;
  if (value !== 'reader') reader = null;
  panel=value; find=null; relayout(); emit(true);
}
function selectTab(id, focus=false) {
  const tab=tabById(id); if (!tab) return;
  activeId=id; panel='browse'; reader=null; find=null;
  if (tab.url && !tab.view) { ensureView(tab); tab.view.webContents.loadURL(tab.url).catch(()=>{}); }
  relayout(); emit(true); saveSession();
  if (focus && tab.view && tab.url && !tab.error) tab.view.webContents.focus();
}
function newTab(url='', isPrivate=false, background=false, info={}) {
  if (tabs.length >= 50) { notice(t('Maximal 50 Tabs geöffnet.','Maximum 50 tabs open.')); return null; }
  const clean=M.sanitizeTab({...info,url,zoom:info.zoom||prefs().zoom});
  const tab={...clean,id:randomUUID(),private:isPrivate===true,view:null,session:null,loading:false,error:'',blocked:0,popupBlocked:0,paused:false,permissionGrants:new Set()};
  if (tab.pinned) tabs.splice(tabs.findLastIndex(x=>x.pinned)+1,0,tab); else tabs.push(tab);
  if (!background || !activeId) selectTab(tab.id,false);
  else emit(true);
  if(tab.url && !background && tab.view) tab.view.webContents.setZoomFactor(tab.zoom/100);
  saveSession(); return tab;
}
function disposeView(tab) {
  if (!tab.view) return;
  const wc=tab.view.webContents;
  webTabs.delete(wc.id);
  try { win.contentView.removeChildView(tab.view); } catch {}
  try { if(!wc.isDestroyed()) wc.close({waitForBeforeUnload:false}); } catch {}
  tab.view=null;
}
function closeTab(id=activeId) {
  const ix=tabs.findIndex(x=>x.id===id); if(ix<0)return;
  const tab=tabs[ix];
  if(!tab.private) { closedTabs.push(M.sanitizeTab(tab)); closedTabs=closedTabs.slice(-20); }
  if(tab.private) {
    for(const rec of privateDownloads.filter(d=>d.tabId===id)) { try { downloadItems.get(rec.id)?.cancel(); } catch {} downloadItems.delete(rec.id); }
    privateDownloads=privateDownloads.filter(d=>d.tabId!==id);
    if(tab.session) { const ses=tab.session; Promise.allSettled([ses.clearStorageData(),ses.clearCache(),ses.clearAuthCache()]).catch(()=>{}); }
  }
  disposeView(tab); tabs.splice(ix,1);
  if(!tabs.length) newTab();
  else if(id===activeId) selectTab(tabs[Math.max(0,Math.min(ix,tabs.length-1))].id);
  else { saveSession(); emit(true); relayout(); }
}
function home(tab=active()) {
  if(!tab)return;
  tab.error=''; tab.url=''; tab.title=''; tab.loading=false; tab.blocked=0; tab.popupBlocked=0; tab.paused=false;
  disposeView(tab); panel='browse'; relayout(); emit(true); saveSession();
}
function navigate(input,tab=active(),exact=false) {
  if(!tab)return;
  if (!String(input||'').trim()) { home(tab); return; }
  let url= exact ? displayUrl(input) : M.resolveInput(input,prefs());
  if(!url) { notice(t('Diese Adresse oder dieses Protokoll wird nicht unterstützt.','This address or protocol is not supported.')); return; }
  const u=M.asHttp(url);
  if(prefs().httpsOnly && u.protocol==='http:' && !prefs().httpExceptions.some(d=>M.domainMatches(u.hostname,d))) {
    u.protocol='https:'; url=u.href;
  }
  if(prefs().stripTracking) url=M.stripTracking(url);
  tab.error=''; tab.url=url; tab.title=''; tab.loading=true; tab.blocked=0; tab.popupBlocked=0; tab.paused=false; tab.permissionGrants.clear();
  panel='browse'; reader=null; find=null; ensureView(tab);
  relayout(); emit(true); saveSession();
  tab.view.webContents.loadURL(url).catch(()=>{});
}
function logHistory(tab) {
  if(tab.private || !M.asHttp(tab.url)) return;
  const list=data().history;
  if(list[0]?.url===tab.url && Date.now()-list[0].at<15000) { list[0].title=tab.title||tab.url; }
  else list.unshift({url:tab.url,title:tab.title||tab.url,at:Date.now()});
  data().history=list.slice(0,2000); store.schedule();
}
function updateHistoryTitle(tab) {
  if(tab.private)return;
  const h=data().history.find(h=>h.url===tab.url);
  if(h && tab.title) { h.title=tab.title; store.schedule(); }
}
function installSessionHandlers(ses) {
  if(configured.has(ses)) return;
  configured.add(ses);
  ses.setPermissionCheckHandler((wc,permission,origin)=>{
    const tab=wc && webTabs.get(wc.id);
    if(!tab || !M.asHttp(origin) || new URL(origin).origin!==M.asHttp(tab.url)?.origin) return false;
    return permission==='fullscreen' || tab.permissionGrants.has(new URL(origin).origin+'|'+permission);
  });
  ses.setPermissionRequestHandler(async (wc,permission,callback,details)=>{
    const tab=webTabs.get(wc.id); const origin=M.asHttp(details.requestingUrl || wc.getURL())?.origin;
    const supported=['media','geolocation','geolocation-approximate','notifications','clipboard-read','clipboard-sanitized-write'];
    if(!tab || tab!==active() || !origin || origin!==M.asHttp(tab.url)?.origin || details.isMainFrame===false || closing) return callback(false);
    if(permission==='fullscreen') return callback(true);
    if(!supported.includes(permission)) return callback(false);
    const key=origin+'|'+permission;
    if(tab.permissionGrants.has(key))return callback(true);
    const labels={media:t('Kamera / Mikrofon','Camera / microphone'),geolocation:t('Standort','Location'),'geolocation-approximate':t('Ungefährer Standort','Approximate location'),notifications:t('Mitteilungen','Notifications'),'clipboard-read':t('Zwischenablage lesen','Read clipboard'),'clipboard-sanitized-write':t('Zwischenablage schreiben','Write clipboard')};
    try {
      const { response }=await dialog.showMessageBox(win,{type:'question',title:t('Website-Berechtigung','Website permission'),message:origin,detail:t('Möchte diese Berechtigung verwenden: ','Wants this permission: ')+labels[permission],buttons:[t('Ablehnen','Block'),t('Für diesen Tab erlauben','Allow for this tab')],defaultId:0,cancelId:0,noLink:true});
      const allow=response===1 && tabs.includes(tab) && tab===active() && M.asHttp(tab.url)?.origin===origin;
      if(allow) tab.permissionGrants.add(key); callback(allow);
    } catch { callback(false); }
  });
  ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(d,cb)=>{
    const url=M.asHttp(d.url); if(!url)return cb({});
    const tab=webTabs.get(d.webContentsId);
    if(d.resourceType==='mainFrame') {
      if(prefs().httpsOnly && url.protocol==='http:' && !prefs().httpExceptions.some(x=>M.domainMatches(url.hostname,x))) {
        url.protocol='https:'; return cb({redirectURL:url.href});
      }
      if(prefs().stripTracking) { const cleaned=M.stripTracking(url.href); if(cleaned!==url.href)return cb({redirectURL:cleaned}); }
      return cb({});
    }
    if(prefs().shield && !tab?.paused && M.isBlocked(url.hostname,prefs().customDomains)) {
      if(tab)tab.blocked++;
      if(!tab?.private) totalBlocked++;
      emit(); return cb({cancel:true});
    }
    cb({});
  });
  ses.webRequest.onBeforeSendHeaders({urls:['http://*/*','https://*/*']},(d,cb)=>{
    if(prefs().dnt) { d.requestHeaders['DNT']='1'; d.requestHeaders['Sec-GPC']='1'; }
    cb({requestHeaders:d.requestHeaders});
  });
  ses.on('will-download',(event,item,wc)=>{
    const tab=webTabs.get(wc.id); if(!tab){event.preventDefault();return;}
    const name=path.basename(item.getFilename()).replace(/[<>:"/\\|?*]/g,'_').slice(0,180)||'download';
    const rec={id:randomUUID(),tabId:tab.id,name,path:'',state:'progressing',received:0,total:item.getTotalBytes(),at:Date.now()};
    const list=tab.private?privateDownloads:data().downloads; list.unshift(rec);
    if(list.length>500)list.length=500;
    downloadItems.set(rec.id,item);
    const folder=prefs().downloadDir || app.getPath('downloads');
    let target=path.join(folder,name);
    if(prefs().askDownload) item.setSaveDialogOptions({title:t('Datei herunterladen','Download file'),defaultPath:target});
    else {
      try { fs.mkdirSync(folder,{recursive:true}); const ext=path.extname(name),base=path.basename(name,ext); let n=1; while(fs.existsSync(target)||[...data().downloads,...privateDownloads].some(x=>x!==rec&&x.path===target)) target=path.join(folder,base+' ('+n+++')'+ext); rec.path=target;item.setSavePath(target); }
      catch { item.setSaveDialogOptions({defaultPath:target}); }
    }
    item.on('updated',(_e,status)=>{rec.state=status==='progressing'?'progressing':status;rec.path=item.getSavePath();rec.received=item.getReceivedBytes();rec.total=item.getTotalBytes();emit();if(!tab.private)store.schedule();});
    item.once('done',(_e,status)=>{rec.state=status;rec.path=item.getSavePath();rec.received=item.getReceivedBytes();rec.total=item.getTotalBytes();downloadItems.delete(rec.id);if(!tab.private)store.schedule();emit(true);notice(status==='completed'?t('Download abgeschlossen: ','Download complete: ')+rec.name:t('Download beendet: ','Download ended: ')+rec.name);});
    if(!tab.private)store.schedule();emit(true);
  });
}
function wireShortcuts(wc) {
  wc.on('before-input-event',(event,input)=>{
    if(input.type!=='keyDown' || input.isAutoRepeat) return;
    const k=input.key.toLowerCase(), ctrl=input.control||input.meta;
    const map={
      't':'new','w':'close','l':'address','d':'bookmark','j':'downloads','h':'history','f':'find','r':'reload','+':'zoomIn','=':'zoomIn','-':'zoomOut','0':'zoomReset','tab':'nextTab'
    };
    let cmd=ctrl&&input.shift?({t:'reopen',n:'private',o:'bookmarks',tab:'previousTab',k:'tabs',p:'privacy'}[k]):ctrl?map[k]:undefined;
    if(input.alt && k==='arrowleft')cmd='back';
    if(input.alt && k==='arrowright')cmd='forward';
    if(input.alt && k==='home')cmd='home';
    if(k==='f5')cmd='reload'; if(k==='f11')cmd='fullscreen';
    if(cmd){event.preventDefault();shortcut(cmd);}
    if(k==='escape' && (panel!=='browse'||find)){event.preventDefault();shortcut('escape');}
  });
}
function ensureView(tab) {
  if(tab.view)return;
  const ses=tab.private?session.fromPartition('private:'+tab.id,{cache:false}):normalSession;
  tab.session=ses;installSessionHandlers(ses);
  const view=new WebContentsView({webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,nodeIntegrationInWorker:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,spellcheck:true,safeDialogs:true,enableWebSQL:false}});
  tab.view=view;const wc=view.webContents;webTabs.set(wc.id,tab);win.contentView.addChildView(view);view.setVisible(false);
  wc.setZoomFactor(tab.zoom/100);wireShortcuts(wc);
  wc.on('will-navigate',(event,url)=>{if(!M.asHttp(url)){event.preventDefault();notice(t('Externes Protokoll blockiert.','External protocol blocked.'));}});
  wc.on('will-redirect',(event,url,_inPlace,isMainFrame)=>{if(isMainFrame!==false&&!M.asHttp(url))event.preventDefault();});
  wc.on('will-attach-webview',event=>event.preventDefault());
  wc.setWindowOpenHandler(details=>{
    if(!M.asHttp(details.url))return {action:'deny'};
    if(['foreground-tab','background-tab'].includes(details.disposition)) newTab(details.url,tab.private,details.disposition==='background-tab');
    else if(!prefs().blockPopups) newTab(details.url,tab.private);
    else {tab.popupBlocked++;emit();notice(t('Pop-up blockiert.','Pop-up blocked.'));}
    return {action:'deny'};
  });
  wc.on('did-start-navigation',(_event,url,isSameDocument,isMainFrame)=>{
    if(!isMainFrame||!M.asHttp(url))return;
    if(site(tab.url)!==site(url)) {tab.paused=false;tab.blocked=0;tab.popupBlocked=0;tab.permissionGrants.clear();}
    tab.url=url;tab.error='';tab.loading=!isSameDocument;emit();
  });
  wc.on('did-navigate',(_e,url)=>{if(!M.asHttp(url))return;tab.url=url;tab.title=wc.getTitle()||site(url);tab.error='';logHistory(tab);saveSession();emit();});
  wc.on('did-navigate-in-page',(_e,url,isMainFrame)=>{if(isMainFrame&&M.asHttp(url)){tab.url=url;logHistory(tab);saveSession();emit();}});
  wc.on('page-title-updated',(_e,title)=>{tab.title=String(title).slice(0,300);updateHistoryTitle(tab);saveSession();emit();});
  wc.on('did-start-loading',()=>{tab.loading=true;emit();});
  wc.on('did-stop-loading',()=>{tab.loading=false;emit();});
  wc.on('did-fail-provisional-load',(_e,code,description,url,isMainFrame)=>{
    if(!isMainFrame||code===-3)return;tab.error=String(description||code);tab.loading=false;if(M.asHttp(url))tab.url=url;relayout();emit(true);
  });
  wc.on('did-fail-load',(_e,code,description,url,isMainFrame)=>{
    if(!isMainFrame||code===-3)return;tab.error=String(description||code);tab.loading=false;if(M.asHttp(url))tab.url=url;relayout();emit(true);
  });
  wc.on('render-process-gone',(_e,details)=>{tab.error='Renderer: '+details.reason;tab.loading=false;relayout();emit(true);});
  wc.on('found-in-page',(_e,result)=>{if(tab===active()){find={...(find||{}),active:result.activeMatchOrdinal||0,matches:result.matches||0};emit();}});
  wc.on('enter-html-full-screen',()=>{if(tab===active())win.setFullScreen(true);});
  wc.on('leave-html-full-screen',()=>{if(win.isFullScreen())win.setFullScreen(false);});
  wc.on('context-menu',(_e,p)=>{
    const menu=[];
    if(M.asHttp(p.linkURL))menu.push({label:t('Link in neuem Tab öffnen','Open link in new tab'),click:()=>newTab(p.linkURL,tab.private)},{label:t('Link in privatem Tab öffnen','Open link in private tab'),click:()=>newTab(p.linkURL,true)},{label:t('Link kopieren','Copy link'),click:()=>clipboard.writeText(p.linkURL)},{type:'separator'});
    if(p.isEditable)menu.push({role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'},{type:'separator'});
    else if(p.selectionText)menu.push({role:'copy'},{type:'separator'});
    menu.push({label:t('Zurück','Back'),enabled:wc.navigationHistory.canGoBack(),click:()=>wc.navigationHistory.goBack()},{label:t('Neu laden','Reload'),click:()=>wc.reload()},{label:t('Drucken','Print'),click:()=>wc.print()});
    Menu.buildFromTemplate(menu).popup({window:win});
  });
}
async function clearData(scope='all',confirm=true) {
  if(confirm) {
    const {response}=await dialog.showMessageBox(win,{type:'warning',title:t('Browserdaten löschen','Clear browsing data'),message:t('Verlauf und Website-Daten entfernen?','Remove browsing history and site data?'),detail:t('Cookies, Cache und Verlauf werden gelöscht. Lesezeichen und Einstellungen bleiben erhalten. Geöffnete Seiten werden geschlossen. Downloads auf dem Datenträger bleiben bestehen.','Cookies, cache and history are cleared. Bookmarks and settings remain. Open pages will close. Downloaded files remain on disk.'),buttons:[t('Abbrechen','Cancel'),t('Daten löschen','Clear data')],defaultId:0,cancelId:0,noLink:true});
    if(response!==1)return false;
  }
  for(const tab of [...tabs]) if(!tab.private) disposeView(tab);
  tabs=tabs.filter(x=>x.private); activeId=tabs[0]?.id||null;
  if(!activeId)newTab(); else selectTab(activeId);
  await normalSession.clearStorageData(); await normalSession.clearCache();await normalSession.clearAuthCache();
  data().history=[];data().downloads=data().downloads.filter(x=>x.state==='progressing');closedTabs=[];
  saveSession();store.flush();emit(true);notice(t('Browserdaten entfernt.','Browsing data cleared.'));return true;
}
async function loadExtensions() {
  extensionInfo=[];
  for(const spec of data().extensions) {
    if(!spec.enabled)continue;
    try { const ext=await normalSession.extensions.loadExtension(spec.path,{allowFileAccess:false});extensionInfo.push({id:ext.id,name:ext.name,version:ext.version,path:spec.path});}
    catch(e){extensionInfo.push({id:'failed:'+spec.path,name:path.basename(spec.path),version:'',path:spec.path,error:String(e.message).slice(0,300)});}
  }
}
async function createWindow() {
  store=new M.Store(path.join(app.getPath('userData'),'profile-v2.json'));
  normalSession=session.fromPartition('persist:nexora-professional');
  installSessionHandlers(normalSession);
  win=new BrowserWindow({width:1440,height:920,minWidth:920,minHeight:620,show:false,backgroundColor:'#10151e',title:'Nexora Professional',icon:path.join(__dirname,'ui','icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false,devTools:false}});
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('will-attach-webview',e=>e.preventDefault());wireShortcuts(win.webContents);
  win.on('resize',relayout);
  nativeTheme.on('updated',()=>emit());
  win.on('closed',()=>{win=null;});
  win.on('close',event=>{
    if(closing)return;
    event.preventDefault();closing=true;
    (async()=>{
      saveSession();
      if(prefs().clearHistoryOnExit){data().history=[];data().downloads=[];}
      for(const tab of tabs)if(tab.view)disposeView(tab);
      if(prefs().clearSiteDataOnExit)await Promise.allSettled([normalSession.clearStorageData(),normalSession.clearCache(),normalSession.clearAuthCache()]);
      store.flush();win.destroy();app.quit();
    })().catch(()=>{store.flush();win.destroy();app.quit();});
  });
  await loadExtensions();
  if(prefs().restore && data().session.length) {
    const restored=[...data().session],index=data().activeIndex;
    for(const info of restored)newTab(info.url,false,true,info);
    selectTab(tabs[Math.min(index,tabs.length-1)].id);
  } else newTab();
  await win.loadFile(path.join(__dirname,'ui','index.html'));
  win.show();emit(true);
}
function reorderTab(tab,into){const to=tabs.findIndex(x=>x.id===into);if(to<0||!tab||tab.id===into)return;tabs.splice(tabs.indexOf(tab),1);tabs.splice(to,0,tab);saveSession();emit(true);}
function tabMenu(tab){
  if(!tab)return;
  const groupNames={none:t('Keine','None'),work:t('Arbeit','Work'),research:t('Recherche','Research'),personal:t('Privat & Freizeit','Personal')};
  Menu.buildFromTemplate([
    {label:t('Tab duplizieren','Duplicate tab'),click:()=>newTab(tab.url,tab.private,false,tab)},
    {label:tab.pinned?t('Tab lösen','Unpin tab'):t('Tab anheften','Pin tab'),click:()=>{tab.pinned=!tab.pinned;saveSession();emit(true);}},
    {label:t('Tab-Gruppe','Tab group'),submenu:M.GROUPS.map(group=>({label:groupNames[group],type:'radio',checked:tab.group===group,click:()=>{tab.group=group;saveSession();emit(true);}}))},
    {type:'separator'},{label:t('Tab schliessen','Close tab'),click:()=>closeTab(tab.id)},{label:t('Andere Tabs schliessen','Close other tabs'),click:()=>{for(const other of [...tabs])if(other!==tab&&!other.pinned)closeTab(other.id);selectTab(tab.id);}}
  ]).popup({window:win});
}
async function command(cmd,p) {
  const a=active(), wc=a?.view?.webContents;
  switch(cmd){
    case 'state':return snapshot();
    case 'viewport':if(['x','y','width','height'].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<20000)){viewport=p;relayout();}break;
    case 'navigate':navigate(p.input);break;
    case 'open':{const url=displayUrl(p.url);if(url){if(p.newTab)newTab(url,!!p.private);else navigate(url,a,true);}break;}
    case 'newTab':newTab('',!!p.private);break;
    case 'selectTab':selectTab(p.id);break;
    case 'closeTab':closeTab(p.id);break;
    case 'reopen':{const old=closedTabs.pop();if(old)newTab(old.url,false,false,old);else notice(t('Keine geschlossenen Tabs.','No closed tabs.'));break;}
    case 'tabMenu':tabMenu(tabById(p.id));break;
    case 'moveTab':reorderTab(tabById(p.id),p.target);break;
    case 'cycle':{const i=tabs.indexOf(a);selectTab(tabs[(i+(p.previous?-1:1)+tabs.length)%tabs.length].id);break;}
    case 'panel':showPanel(p.name);break;
    case 'home':if(prefs().home)navigate(prefs().home);else home();break;
    case 'back':if(wc?.navigationHistory.canGoBack()){showPanel('browse');a.error='';wc.navigationHistory.goBack();relayout();}break;
    case 'forward':if(wc?.navigationHistory.canGoForward()){showPanel('browse');a.error='';wc.navigationHistory.goForward();relayout();}break;
    case 'reload':if(a?.url){if(a.error)navigate(a.url,a,true);else wc?.reload();}break;
    case 'stop':wc?.stop();break;
    case 'focusPage':wc?.focus();break;
    case 'zoom':if(a){a.zoom=Math.min(200,Math.max(50,p.reset?100:a.zoom+(p.delta>0?10:-10)));wc?.setZoomFactor(a.zoom/100);saveSession();emit(true);}break;
    case 'fullscreen':win.setFullScreen(!win.isFullScreen());break;
    case 'toggleShield':data().settings.shield=!prefs().shield;store.schedule();emit(true);wc?.reload();break;
    case 'pauseShield':if(a?.url){a.paused=!a.paused;emit(true);wc?.reload();}break;
    case 'find':if(wc && panel==='browse'){const query=String(p.query||'').slice(0,500);if(!query){wc.stopFindInPage('clearSelection');find=null;}else{find={query,active:0,matches:0};wc.findInPage(query,{findNext:!!p.next,forward:p.forward!==false});}emit(true);}break;
    case 'findEnd':wc?.stopFindInPage('clearSelection');find=null;emit(true);break;
    case 'bookmark':{if(!a?.url||a.private){notice(t('Lesezeichen sind nur für normale Web-Tabs verfügbar.','Bookmarks are available in normal web tabs only.'));break;}const existing=data().bookmarks.find(x=>x.url===a.url);if(existing){showPanel('bookmarks');break;}const b=M.bookmark({url:a.url,title:a.title||site(a.url)});if(b){data().bookmarks.unshift(b);store.schedule();emit(true);notice(t('Lesezeichen gespeichert.','Bookmark saved.'));}break;}
    case 'saveBookmark':{const old=data().bookmarks.find(x=>x.id===p.id);const b=M.bookmark({...old,id:old?.id,url:p.url,title:p.title,folder:p.folder});if(!b)throw Error(t('Ungültige Adresse.','Invalid URL.'));if(data().bookmarks.some(x=>x.url===b.url&&x.id!==b.id))throw Error(t('Adresse bereits vorhanden.','URL already exists.'));if(old)Object.assign(old,b);else data().bookmarks.unshift(b);store.schedule();emit(true);break;}
    case 'removeBookmark':data().bookmarks=data().bookmarks.filter(b=>b.id!==p.id);store.schedule();emit(true);break;
    case 'importBookmarks':{const file=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'HTML Bookmarks',extensions:['html','htm']}]});if(file.canceled)break;const stat=fs.statSync(file.filePaths[0]);if(stat.size>10*1024*1024)throw Error(t('Datei zu gross.','File too large.'));let count=0;for(const b of M.parseBookmarks(fs.readFileSync(file.filePaths[0],'utf8')))if(!data().bookmarks.some(x=>x.url===b.url)&&data().bookmarks.length<5000){data().bookmarks.push(b);count++;}store.schedule();emit(true);notice(count+t(' Lesezeichen importiert.',' bookmarks imported.'));break;}
    case 'exportBookmarks':{const file=await dialog.showSaveDialog(win,{defaultPath:'Nexora-Lesezeichen.html',filters:[{name:'HTML',extensions:['html']}]});if(!file.canceled){fs.writeFileSync(file.filePath,M.bookmarksToHtml(data().bookmarks),'utf8');notice(t('Lesezeichen exportiert.','Bookmarks exported.'));}break;}
    case 'removeHistory':data().history=data().history.filter(x=>x.url!==p.url||x.at!==p.at);store.schedule();emit(true);break;
    case 'clearHistory':if((await dialog.showMessageBox(win,{type:'question',message:t('Gesamten Verlauf löschen?','Clear all history?'),buttons:[t('Abbrechen','Cancel'),t('Löschen','Clear')],defaultId:0,cancelId:0})).response===1){data().history=[];store.schedule();emit(true);}break;
    case 'clearData':await clearData();break;
    case 'saveSettings':data().settings=M.cleanSettings({...prefs(),...p});store.schedule();emit(true);notice(t('Einstellungen gespeichert.','Settings saved.'));break;
    case 'downloadDir':{const result=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']});if(!result.canceled){data().settings.downloadDir=result.filePaths[0];store.schedule();emit(true);}break;}
    case 'openDownloads':await shell.openPath(prefs().downloadDir||app.getPath('downloads'));break;
    case 'showDownload':{const record=[...data().downloads,...privateDownloads].find(d=>d.id===p.id);if(record?.path && fs.existsSync(record.path))shell.showItemInFolder(record.path);else notice(t('Datei nicht gefunden.','File not found.'));break;}
    case 'cancelDownload':downloadItems.get(p.id)?.cancel();break;
    case 'clearDownloads':if(a?.private)privateDownloads=privateDownloads.filter(x=>x.state==='progressing');else data().downloads=data().downloads.filter(x=>x.state==='progressing');store.schedule();emit(true);break;
    case 'addExtension':{
      const confirm=await dialog.showMessageBox(win,{type:'warning',message:t('Nur vertrauenswürdige Erweiterungen installieren','Install only trusted extensions'),detail:t('Erweiterungen können Daten auf Webseiten lesen. Electron unterstützt nur einen Teil der Chrome-Erweiterungs-APIs.','Extensions may read site data. Electron supports only a subset of Chrome extension APIs.'),buttons:[t('Abbrechen','Cancel'),t('Ordner auswählen','Choose folder')],defaultId:0,cancelId:0});
      if(confirm.response!==1)break;
      const result=await dialog.showOpenDialog(win,{properties:['openDirectory']});if(result.canceled)break;
      const folder=result.filePaths[0];if(!fs.existsSync(path.join(folder,'manifest.json')))throw Error('manifest.json fehlt / missing');
      if(data().extensions.some(x=>x.path===folder))throw Error(t('Bereits hinzugefügt.','Already added.'));
      const extension=await normalSession.extensions.loadExtension(folder,{allowFileAccess:false});data().extensions.push({path:folder,enabled:true});
      extensionInfo.push({id:extension.id,name:extension.name,version:extension.version,path:folder});store.schedule();emit(true);break;
    }
    case 'removeExtension':{const ext=extensionInfo.find(x=>x.id===p.id);if(ext){if(!ext.error)normalSession.extensions.removeExtension(ext.id);data().extensions=data().extensions.filter(x=>x.path!==ext.path);extensionInfo=extensionInfo.filter(x=>x!==ext);store.schedule();emit(true);}break;}
    case 'reader':{if(!wc||!a.url)break;const source=await wc.executeJavaScript("(()=>{const e=document.querySelector('article,main,[role=main]')||document.body;return {title:document.title,text:(e?.innerText||'').trim().slice(0,120000)}})()",false);if(a!==active())break;if(!source.text){notice(t('Kein lesbarer Text gefunden.','No readable text found.'));break;}reader={title:String(source.title).slice(0,300),text:String(source.text),url:a.url};showPanel('reader');break;}
    case 'print':wc?.print();break;
    case 'pdf':{if(!wc)break;const file=await dialog.showSaveDialog(win,{defaultPath:'Nexora-Seite.pdf',filters:[{name:'PDF',extensions:['pdf']}]});if(!file.canceled){fs.writeFileSync(file.filePath,await wc.printToPDF({printBackground:true}));notice(t('PDF gespeichert.','PDF saved.'));}break;}
    case 'copyAddress':if(a?.url){clipboard.writeText(a.url);notice(t('Adresse kopiert.','Address copied.'));}break;
    case 'retry':if(a?.url)navigate(a.url,a,true);break;
    default:throw Error('Unknown command.');
  }
  return {ok:true};
}
ipcMain.handle('nexora:command',async(event,cmd,payload)=>{
  if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Unauthorized');
  if(typeof cmd!=='string'||!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid command');
  try { return await command(cmd,payload); } catch(e){notice(String(e.message||e));return {ok:false,error:String(e.message||e)};}
});
if(lock){
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
  app.whenReady().then(async()=>{
    await createWindow();
    if(smokeDirectory){
      const { runSmoke } = require('./core/ci-smoke');
      await runSmoke({win, active, store, snapshot, output:smokeDirectory});
      app.exit(0);
    }
  }).catch(e=>{
    if(smokeDirectory){
      fs.writeFileSync(path.join(smokeDirectory,'smoke-result.json'),JSON.stringify({ok:false,error:String(e.stack||e)},null,2));
      app.exit(1);
    }else{
      dialog.showErrorBox('Nexora Professional',String(e.stack||e));app.quit();
    }
  });
  app.on('window-all-closed',()=>app.quit());
}
