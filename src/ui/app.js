'use strict';
const $ = id=>document.getElementById(id);
const E = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  home:'<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3Z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3.8 6.2 3.8 9s-.8 5.8-3.8 9c-3-3.2-3.8-6.2-3.8-9s.8-5.8 3.8-9Z"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/>',
  history:'<path d="M3 12a9 9 0 1 1 2.7 6.5M3 6v6h6m3-5v5l3 2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  shield:'<path d="m12 3 8 3v6c0 4-3.4 7-8 9-4.6-2-8-5-8-9V6Z"/><path d="m9 12 2 2 4-4"/>',
  settings:'<path d="m9.5 3-.7 2.5-2 .9-2.6-1-1.8 3.1 1.9 1.9v2.3l-1.9 1.8 1.8 3.1 2.6-.9 2 .9.7 2.4h3.6l.8-2.4 2-.9 2.5.9 1.8-3.1-1.9-1.8v-2.3l1.9-1.9-1.8-3.1-2.5 1-2-.9-.8-2.5Z"/><circle cx="11.3" cy="11.7" r="3.1"/>',
  puzzle:'<path d="M8 3h4v3a2 2 0 1 0 4 0V3h4v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3v-7h3a2 2 0 1 0 0-4H3V3Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
  left:'<path d="m10 5-7 7 7 7M3 12h18"/>', right:'<path d="m14 5 7 7-7 7M21 12H3"/>',
  refresh:'<path d="M20 7a8 8 0 1 0 1 7M20 3v5h-5"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2m-3 9v3"/>',
  private:'<path d="M2 15h20M5 15l2-8 5 2 5-2 2 8M4 17a3 3 0 1 0 6 0m4 0a3 3 0 1 0 6 0m-10 0h4"/>',
  dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  folder:'<path d="M3 5h7l2 3h9v12H3Z"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>', chevronUp:'<path d="m6 15 6-6 6 6"/>',chevronDown:'<path d="m6 9 6 6 6-6"/>',
  check:'<path d="m5 12 4 4L19 6"/>', alert:'<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3h.01"/>',
  edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',
  trash:'<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  export:'<path d="M12 16V3m-5 5 5-5 5 5M4 14v7h16v-7"/>',
  print:'<path d="M6 8V3h12v5M6 18H3V9h18v9h-3M6 14h12v7H6ZM17 11h1"/>',
  reader:'<path d="M4 4h16v16H4Zm4 4h8m-8 4h8m-8 4h5"/>',
  fullscreen:'<path d="M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  volume:'<path d="M3 9v6h4l5 4V5L7 9Zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  pin:'<path d="m8 3 8 8m-5-9 6 6-3 3 1 5-7-7ZM8 16l-5 5"/>',
  moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>'
};
function I(name,cl=''){return '<svg viewBox="0 0 24 24" aria-hidden="true" class="'+E(cl)+'">'+(icons[name]||icons.globe)+'</svg>';}
let state, filter='', lastPanel='', lastSignature='', findOpen=false, toastTimer, dragId=null, editingSettings=false;
const cmd=(command,payload={})=>window.nexora.execute(command,payload).catch(e=>toast(e.message));
const L=(de,en)=>state?.settings?.language==='en'?en:de;
const act=()=>state?.tabs.find(x=>x.id===state.activeId);
function host(url){try{return new URL(url).hostname.replace(/^www\./,'')}catch{return '';}}
function title(tab){return tab?.title||host(tab?.url)||(tab?.private?L('Privater Tab','Private tab'):L('Neuer Tab','New tab'));}
function fmt(n){return Number(n||0).toLocaleString(state.settings.language==='en'?'en-US':'de-CH');}
function date(n){return new Date(n).toLocaleString(state.settings.language==='en'?'en-GB':'de-CH',{dateStyle:'short',timeStyle:'short'});}
function bytes(n){if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';if(n<1073741824)return (n/1048576).toFixed(1)+' MB';return (n/1073741824).toFixed(1)+' GB';}
function action(label,icon,action,kind='secondary',extra=''){return '<button class="'+kind+'" data-action="'+action+'" '+extra+'>'+I(icon)+E(label)+'</button>';}
function iconAction(label,icon,action,extra=''){return '<button class="icon-button" title="'+E(label)+'" aria-label="'+E(label)+'" data-action="'+action+'" '+extra+'>'+I(icon)+'</button>';}
function link(url,label,detail,icon='globe'){return '<button class="row-main" type="button" data-action="open" data-url="'+E(url)+'"><strong>'+E(label)+'</strong><small>'+E(detail)+'</small></button>';}
function renderRail(){
  const items=[['browse','home',L('Startseite','Home')],['bookmarks','star',L('Lesezeichen','Bookmarks')],['history','history',L('Verlauf','History')],['downloads','download','Downloads'],['tabs','layers',L('Alle Tabs','All tabs')]];
  const bottom=[['privacy','shield',L('Datenschutz','Privacy')],['extensions','puzzle',L('Erweiterungen','Extensions')],['settings','settings',L('Einstellungen','Settings')]];
  const render=([name,icon,label])=>'<button class="rail-button '+(state.panel===name?'active':'')+'" title="'+E(label)+'" aria-label="'+E(label)+'" data-action="panel" data-panel="'+name+'">'+I(icon)+'</button>';
  $('railButtons').innerHTML=items.map(render).join('');
  $('railBottom').innerHTML=bottom.map(render).join('');
}
function renderTabs(){
  const scroll=$('tabs').scrollLeft;
  $('tabs').innerHTML=state.tabs.map(x=>'<div class="tab '+(x.id===state.activeId?'selected ':'')+(x.private?'private ':'')+(x.pinned?'pinned ':'')+'group-'+E(x.group)+'" role="tab" tabindex="0" aria-selected="'+(x.id===state.activeId)+'" draggable="true" data-tab="'+E(x.id)+'" title="'+E(title(x))+'"><span class="tab-dot '+(x.loading?'loading-dot':'')+'">'+(x.private?I('private'):x.pinned?I('pin'):x.url?E(host(x.url).slice(0,1).toUpperCase()||'•'):I('globe'))+'</span><span class="tab-title ellipsis">'+E(title(x))+'</span><button class="tab-close" data-action="closeTab" data-id="'+E(x.id)+'" aria-label="'+L('Tab schliessen','Close tab')+'">'+I('x')+'</button></div>').join('');
  $('tabs').scrollLeft=scroll;
}
function renderChrome(){
  const a=act(); if(!a)return;
  $('back').disabled=!a.back;$('forward').disabled=!a.forward;$('reload').disabled=!a.url;
  $('reload').innerHTML=I(a.loading?'x':'refresh');
  if(document.activeElement!==$('address'))$('address').value=a.url||'';
  $('address').placeholder=L('Webadresse eingeben oder suchen','Search or enter an address');
  let identity=a.private?'private':a.url.startsWith('https://')?'lock':a.url.startsWith('http://')?'unlock':'search';
  $('securityIcon').innerHTML=I(identity);$('securityIcon').classList.toggle('secure',identity==='lock');
  $('securityIcon').title=identity==='lock'?L('HTTPS-Verbindung – keine Garantie für sichere Inhalte','HTTPS connection – not a guarantee of safe content'):identity==='unlock'?L('Unverschlüsselte Verbindung','Unencrypted connection'):L('Adresse oder Suche','Address or search');
  $('bookmark').classList.toggle('saved',state.bookmarks.some(b=>b.url===a.url));$('bookmark').disabled=!a.url||a.private;
  const on=state.settings.shield&&!a.paused;
  $('shieldBtn').className='shield-btn'+(!on?' off':'');
  $('shieldBtn').innerHTML=I('shield')+'<span class="shield-label">Shield '+(a.paused?L('pausiert','paused'):on?L('aktiv','on'):L('aus','off'))+'</span>';
  $('bookmarksBar').hidden=!state.settings.showBookmarks;
  const items=state.bookmarks.filter(x=>!x.folder).slice(0,7);
  $('bookmarksBar').innerHTML='<button class="bar-link" data-action="panel" data-panel="bookmarks">'+I('folder')+L('Lesezeichen','Bookmarks')+'</button>'+items.map(x=>'<button class="bar-link" data-action="open" data-url="'+E(x.url)+'" title="'+E(x.title)+'">'+I('globe')+'<span class="ellipsis">'+E(x.title)+'</span></button>').join('');
  $('statusLeft').innerHTML=a.private?I('private')+L('Privater Tab · keine lokale Chronik','Private tab · no local history'):on?I('shield')+L('Schutz aktiv','Protection active'):I('info')+L('Schutz deaktiviert','Protection off');
  $('statusCenter').innerHTML=a.loading?L('Seite wird geladen …','Loading page …'):a.error?L('Verbindung fehlgeschlagen','Connection failed'):state.storeError?E(state.storeError):a.url?E(host(a.url)):'Nexora '+E(state.version);
  $('zoomCurrent').textContent=a.zoom+'%';
  $('findCount').textContent=state.find?state.find.active+' / '+state.find.matches:'';
}
function home(){
  const a=act(), priv=a.private;
  const quickDefaults=[['https://duckduckgo.com/','DuckDuckGo','D'],['https://www.wikipedia.org/','Wikipedia','W'],['https://www.google.com/','Google','G'],['https://www.youtube.com/','YouTube','Y']];
  const quickList=[...state.bookmarks.slice(0,4).map(x=>[x.url,x.title,host(x.url).slice(0,1).toUpperCase()])];
  for(const item of quickDefaults)if(quickList.length<4&&!quickList.some(x=>host(x[0])===host(item[0])))quickList.push(item);
  const search='<form class="searchform" id="homeSearch">'+I('search')+'<input name="query" autocomplete="off" spellcheck="false" aria-label="'+L('Suche','Search')+'" placeholder="'+L('Was möchtest du entdecken?','What would you like to discover?')+'"><button class="search-submit" type="submit">'+L('Suchen','Search')+I('right')+'</button></form>';
  const recent=state.history.slice(0,3).map(h=>'<button data-action="open" data-url="'+E(h.url)+'">'+I('history')+'<span class="ellipsis">'+E(h.title||host(h.url))+'<small>'+E(host(h.url))+'</small></span>'+I('chevron')+'</button>').join('');
  const dateText=new Date().toLocaleDateString(state.settings.language==='en'?'en-GB':'de-CH',{weekday:'long',day:'numeric',month:'long'});
  return '<div class="home '+(priv?'private-home':'')+'"><div class="home-inner"><div class="home-top"><span class="home-brand"><img src="icon.png" alt="">NEXORA <span class="muted">PROFESSIONAL</span></span><span>'+E(dateText)+'</span></div><section class="greeting"><h1>'+(priv?L('Privat <span>unterwegs.</span>','Browse <span>privately.</span>'):L('Dein Web. <span>Dein Raum.</span>','Your web. <span>Your space.</span>'))+'</h1><p>'+(priv?L('Diese Sitzung speichert keinen Verlauf im Nexora-Profil.','This session does not save history in the Nexora profile.'):L('Sicherer navigieren. Klarer arbeiten. Mehr entdecken.','Browse with care. Work with clarity. Explore more.'))+'</p>'+search+
    (priv?'':'<div class="quick-row">'+quickList.map(q=>'<button class="quick" data-action="open" data-url="'+E(q[0])+'"><span class="quick-icon">'+E(q[2])+'</span><span class="ellipsis">'+E(q[1])+'</span></button>').join('')+'<button class="quick" data-action="addBookmark"><span class="quick-icon">'+I('plus')+'</span>'+L('Hinzufügen','Add')+'</button></div>')+'</section>'+
    (priv?'<div class="home-dashboard"><div class="home-card"><div class="card-top"><h2>'+I('private')+' '+L('Was privat bedeutet','What private means')+'</h2><span class="badge private">'+L('Getrennte Sitzung','Separate session')+'</span></div><p>'+L('Cookies und Website-Daten verbleiben in einer temporären Sitzung. Beim Schliessen dieses Tabs wird die Sitzung verworfen. Downloads bleiben auf deinem Gerät. Websites, Internetanbieter und Arbeitgeber können deine Aktivitäten weiterhin sehen.','Cookies and site data remain in a temporary session, discarded when this tab closes. Downloads remain on your device. Websites, internet providers and employers can still see your activity.')+'</p></div></div>':
    '<div class="home-dashboard"><section class="home-card"><div class="card-top"><h2>'+L('Dein Datenschutz','Your privacy')+'</h2><button class="subtle" data-action="panel" data-panel="privacy">'+L('Schutz verwalten','Manage protection')+I('chevron')+'</button></div><div class="stat-grid"><div class="metric">'+I('shield')+'<div class="metric-value">'+fmt(state.totalBlocked)+'</div><div class="metric-label">'+L('Blockierte Anfragen seit Start','Requests blocked this run')+'</div></div><div class="metric">'+I('lock')+'<div class="metric-value">'+(state.settings.httpsOnly?'HTTPS':L('Aus','Off'))+'</div><div class="metric-label">'+L('HTTPS-Modus','HTTPS mode')+'</div></div></div></section><section class="home-card"><div class="card-top"><h2>'+L('Zuletzt besucht','Recently visited')+'</h2><button class="subtle" data-action="panel" data-panel="history">'+L('Verlauf','History')+I('chevron')+'</button></div><div class="home-list">'+(recent||'<div class="empty">'+L('Besuchte Seiten erscheinen hier.','Visited websites will appear here.')+'</div>')+'</div></section></div>')+'</div></div>';
}
function heading(name,description,buttons=''){return '<div class="page-heading"><div><h1>'+E(name)+'</h1><p>'+E(description)+'</p></div><div class="page-actions">'+buttons+'</div></div>';}
function filterBox(text){return '<div class="search-line"><input id="filterInput" type="search" placeholder="'+E(text)+'" value="'+E(filter)+'" autocomplete="off" aria-label="'+E(text)+'"></div>';}
function matches(...values){return values.join(' ').toLowerCase().includes(filter.toLowerCase());}
function empty(label,icon){return '<div class="empty">'+I(icon)+E(label)+'</div>';}
function list(rows,label,icon){return '<div class="data-list" id="dataList">'+(rows||empty(label,icon))+'</div>';}
function bookmarkRows(){return state.bookmarks.filter(x=>matches(x.title,x.url,x.folder)).map(b=>'<div class="data-row"><span class="row-icon">'+E(host(b.url).slice(0,1).toUpperCase())+'</span>'+link(b.url,b.title,b.url)+(b.folder?'<span class="row-meta">'+E(b.folder)+'</span>':'')+iconAction(L('Bearbeiten','Edit'),'edit','editBookmark','data-id="'+E(b.id)+'"')+iconAction(L('Entfernen','Remove'),'trash','removeBookmark','data-id="'+E(b.id)+'"')+'</div>').join('');}
function historyRows(){return state.history.filter(h=>matches(h.title,h.url)).map(h=>'<div class="data-row"><span class="row-icon">'+I('history')+'</span>'+link(h.url,h.title||host(h.url),h.url)+'<span class="row-meta">'+E(date(h.at))+'</span>'+iconAction(L('Entfernen','Remove'),'trash','removeHistory','data-url="'+E(h.url)+'" data-at="'+h.at+'"')+'</div>').join('');}
function downloadRows(){return state.downloads.filter(x=>matches(x.name,x.state)).map(d=>{const st={progressing:L('Wird heruntergeladen','Downloading'),completed:L('Abgeschlossen','Complete'),interrupted:L('Unterbrochen','Interrupted'),cancelled:L('Abgebrochen','Cancelled')}[d.state]||d.state;return '<div class="data-row"><span class="row-icon">'+I(d.state==='completed'?'check':'download')+'</span><span class="row-main"><strong>'+E(d.name)+'</strong><small>'+E(st)+' · '+E(bytes(d.received))+(d.total?' / '+E(bytes(d.total)):'')+'</small></span>'+(d.state==='progressing'?'<span class="row-meta">'+E(d.total?Math.round(d.received/d.total*100)+'%':'…')+'</span>'+iconAction(L('Abbrechen','Cancel'),'x','cancelDownload','data-id="'+E(d.id)+'"'):iconAction(L('Im Ordner anzeigen','Show in folder'),'folder','showDownload','data-id="'+E(d.id)+'"'))+'</div>';}).join('');}
function tabRows(){return state.tabs.filter(x=>matches(title(x),x.url,x.group)).map(x=>'<div class="data-row"><span class="row-icon">'+I(x.private?'private':x.pinned?'pin':'globe')+'</span><button class="row-main" data-action="selectTab" data-id="'+E(x.id)+'"><strong>'+E(title(x))+'</strong><small>'+E(x.url||L('Startseite','Start page'))+'</small></button>'+(x.id===state.activeId?'<span class="badge">'+L('Aktiv','Active')+'</span>':'')+iconAction(L('Tab schliessen','Close tab'),'x','closeTab','data-id="'+E(x.id)+'"')+'</div>').join('');}
function toggle(key,label,desc=''){return '<div class="setting-row"><div><strong>'+E(label)+'</strong><small>'+E(desc)+'</small></div><label class="toggle"><input aria-label="'+E(label)+'" type="checkbox" name="'+key+'" '+(state.settings[key]?'checked':'')+'><span></span></label></div>';}
function select(key,label,options,desc=''){return '<div class="setting-row"><div><strong>'+E(label)+'</strong><small>'+E(desc)+'</small></div><select aria-label="'+E(label)+'" name="'+key+'">'+options.map(([value,label])=>'<option value="'+E(value)+'" '+(String(state.settings[key])===String(value)?'selected':'')+'>'+E(label)+'</option>').join('')+'</select></div>';}
function field(key,label,desc='',area=false){const value=Array.isArray(state.settings[key])?state.settings[key].join('\n'):state.settings[key];return '<div class="setting-row"><div><strong>'+E(label)+'</strong><small>'+E(desc)+'</small></div>'+(area?'<textarea aria-label="'+E(label)+'" name="'+key+'">'+E(value)+'</textarea>':'<input aria-label="'+E(label)+'" name="'+key+'" value="'+E(value)+'" autocomplete="off">')+'</div>';}
function settingCard(label,contents){return '<section class="setting-card"><h2>'+E(label)+'</h2>'+contents+'</section>';}
function settings(){
  return heading(L('Einstellungen','Settings'),L('Passe Nexora an deine Arbeitsweise an.','Make Nexora fit your workflow.'))+'<form id="settingsForm">'+settingCard(L('Darstellung','Appearance'),select('theme',L('Farbschema','Theme'),[['system',L('System','System')],['dark',L('Dunkel','Dark')],['light',L('Hell','Light')]])+select('language',L('Sprache','Language'),[['de','Deutsch'],['en','English']])+select('zoom',L('Standard-Zoom','Default zoom'),[50,75,90,100,110,125,150,175,200].map(x=>[x,x+'%']))+toggle('showBookmarks',L('Lesezeichenleiste anzeigen','Show bookmarks bar')))+settingCard(L('Navigation','Navigation'),select('engine',L('Suchmaschine','Search engine'),[['duckduckgo','DuckDuckGo'],['google','Google'],['bing','Bing'],['brave','Brave Search'],['startpage','Startpage']])+field('home',L('Startseiten-Adresse','Home page address'),L('Leer lassen für das Nexora-Dashboard.','Leave empty for the Nexora dashboard.'))+toggle('restore',L('Letzte Sitzung wiederherstellen','Restore previous session'),L('Private Tabs werden nicht gespeichert.','Private tabs are never saved.')))+settingCard('Downloads',toggle('askDownload',L('Speicherort immer erfragen','Always ask where to save'))+'<div class="setting-row"><div><strong>'+L('Download-Ordner','Download folder')+'</strong><small>'+E(state.settings.downloadDir||L('Systemstandard: Downloads','System default: Downloads'))+'</small></div>'+action(L('Ordner ändern','Change folder'),'folder','downloadDir')+'</div>')+'<button class="primary" type="submit">'+I('check')+L('Einstellungen speichern','Save settings')+'</button></form>';
}
function privacy(){
  const a=act();
  return heading(L('Datenschutz & Sicherheit','Privacy & security'),L('Kontrolliere Schutz, Browserdaten und Verbindungsregeln.','Manage protection, browsing data and connection rules.'))+
    '<div class="privacy-hero"><div class="hero-icon">'+I('shield')+'</div><div><h2>'+L('Nexora Shield','Nexora Shield')+'</h2><p>'+L('Bekannte Tracking- und Werbedomains blockieren.','Block known tracker and ad domains.')+'</p></div><label class="toggle"><input id="shieldToggle" type="checkbox" '+(state.settings.shield?'checked':'')+' aria-label="Nexora Shield"><span></span></label></div>'+
    '<div class="note">'+L('Shield nutzt eine begrenzte integrierte Domainliste und deine zusätzlichen Regeln. Er blockiert nicht jede Werbung oder jeden Tracker. Zugriffsberechtigungen werden standardmässig verweigert oder gezielt abgefragt.','Shield uses a limited built-in domain list and your additional rules. It does not block every ad or tracker. Site permissions are denied by default or explicitly requested.')+'</div>'+
    (a.url?'<div class="setting-card"><div class="setting-row"><div><strong>'+E(host(a.url))+'</strong><small>'+fmt(a.blocked)+L(' Anfragen · ',' requests · ')+fmt(a.popupBlocked)+L(' blockierte Pop-ups',' blocked pop-ups')+'</small></div>'+action(a.paused?L('Schutz hier fortsetzen','Resume protection here'):L('Schutz auf dieser Seite pausieren','Pause protection on this site'),'shield','pauseShield')+'</div></div>':'')+
    '<form id="privacyForm">'+settingCard(L('Verbindung und Tracking','Connection and tracking'),toggle('httpsOnly',L('Nur HTTPS','HTTPS only'),L('HTTP-Adressen zu HTTPS umleiten.','Upgrade HTTP addresses to HTTPS.'))+field('httpExceptions',L('HTTP-Ausnahmen','HTTP exceptions'),L('Domains, eine pro Zeile. Verbindungen sind unverschlüsselt.','One domain per line. Connections are unencrypted.'),true)+toggle('stripTracking',L('Tracking-Parameter entfernen','Remove tracking parameters'))+toggle('dnt',L('Datenschutz-Signale senden','Send privacy signals'),L('Do Not Track und Global Privacy Control; Websites können dies ignorieren.','Do Not Track and Global Privacy Control; sites may ignore these.'))+toggle('blockPopups',L('Pop-ups blockieren','Block pop-ups'))+field('customDomains',L('Zusätzliche Blockierliste','Custom block list'),L('Domains, eine pro Zeile.','One domain per line.'),true))+settingCard(L('Daten und Verlauf','Data and history'),toggle('clearHistoryOnExit',L('Verlauf und Downloadliste beim Beenden löschen','Clear history and download list on exit'))+toggle('clearSiteDataOnExit',L('Cookies und Website-Daten beim Beenden löschen','Clear cookies and site data on exit')))+'<div class="page-actions"><button type="submit" class="primary">'+I('check')+L('Schutz-Einstellungen speichern','Save protection settings')+'</button>'+action(L('Browserdaten löschen','Clear browsing data'),'trash','clearData','danger-button')+'</div></form>';
}
function extensions(){
  const rows=state.extensions.map(x=>'<div class="data-row"><span class="row-icon">'+I('puzzle')+'</span><span class="row-main"><strong>'+E(x.name)+'</strong><small>'+E(x.error||('Version '+x.version))+'</small></span>'+iconAction(L('Entfernen','Remove'),'trash','removeExtension','data-id="'+E(x.id)+'"')+'</div>').join('');
  return heading(L('Erweiterungen','Extensions'),L('Installierte Erweiterungen verwalten.','Manage installed extensions.'),action(L('Ordner hinzufügen','Add folder'),'plus','addExtension','primary'))+'<div class="note">'+L('Nur entpackte, vertrauenswürdige Erweiterungen mit manifest.json werden unterstützt. Nicht alle Chrome-Erweiterungen funktionieren; Chrome Web Store und automatische Erweiterungsupdates werden nicht unterstützt. Erweiterungen laufen nicht in privaten Tabs.','Only trusted unpacked extensions with manifest.json are supported. Not all Chrome extensions work; Chrome Web Store and automatic extension updates are not supported. Extensions do not run in private tabs.')+'</div>'+list(rows,L('Keine Erweiterungen installiert.','No extensions installed.'),'puzzle');
}
function renderPanel(force=false){
  const a=act();if(!a)return;
  if(lastPanel!==state.panel){filter='';editingSettings=false;lastPanel=state.panel;lastSignature='';if(window.speechSynthesis)window.speechSynthesis.cancel();}
  let signature;switch(state.panel){
    case 'browse':signature=JSON.stringify([a.id,a.private,a.url?!!a.error:'home',a.error,a.url?null:state.bookmarks,a.url?null:state.history.slice(0,3),a.url?null:state.totalBlocked,state.settings.theme,state.settings.language]);break;
    case 'settings':case 'privacy':signature=JSON.stringify([state.settings,a.id,a.url,a.paused]);if(editingSettings&&!force)return;break;
    case 'bookmarks':signature=JSON.stringify([state.bookmarks,state.settings.language,filter]);break;
    case 'history':signature=JSON.stringify([state.history,a.private,state.settings.language,filter]);break;
    case 'downloads':signature=JSON.stringify([state.downloads,state.settings.language,filter]);break;
    case 'tabs':signature=JSON.stringify([state.tabs,state.activeId,filter]);break;
    case 'extensions':signature=JSON.stringify([state.extensions,state.settings.language]);break;
    case 'reader':signature=JSON.stringify(state.reader);break;
  }
  if(!force&&signature===lastSignature)return;lastSignature=signature;
  const focussed=document.activeElement?.id==='filterInput',pos=focussed?document.activeElement.selectionStart:null;
  let html;
  if(state.panel==='browse'){
    if(a.error)html='<div class="error-page">'+I('alert')+'<h1>'+L('Diese Seite ist nicht erreichbar.','This page cannot be reached.')+'</h1><p>'+E(a.url)+'</p><p>'+E(a.error)+'</p><div class="page-actions">'+action(L('Erneut versuchen','Try again'),'refresh','retry','primary')+action(L('Startseite','Home'),'home','home')+'</div></div>';
    else html=a.url?'':home();
  }else if(state.panel==='bookmarks'){
    html='<div class="page">'+heading(L('Lesezeichen','Bookmarks'),L('Speichere und organisiere wichtige Websites.','Save and organize important websites.'),action(L('Importieren','Import'),'download','importBookmarks')+action(L('Exportieren','Export'),'export','exportBookmarks')+action(L('Hinzufügen','Add'),'plus','addBookmark','primary'))+filterBox(L('Lesezeichen durchsuchen','Search bookmarks'))+list(bookmarkRows(),L('Keine passenden Lesezeichen','No matching bookmarks'),'star')+'</div>';
  }else if(state.panel==='history'){
    html='<div class="page">'+heading(L('Verlauf','History'),L('Deine besuchten Seiten auf diesem Gerät.','Websites visited on this device.'),a.private?'':action(L('Verlauf löschen','Clear history'),'trash','clearHistory','danger-button'))+(a.private?'<div class="note">'+L('In privaten Tabs ist der reguläre Verlauf ausgeblendet.','Regular history is hidden in private tabs.')+'</div>':filterBox(L('Verlauf durchsuchen','Search history'))+list(historyRows(),L('Kein Verlauf vorhanden.','No browsing history.'),'history'))+'</div>';
  }else if(state.panel==='downloads'){
    html='<div class="page">'+heading('Downloads',L('Download-Fortschritt und gespeicherte Dateien.','Download progress and saved files.'),action(L('Ordner öffnen','Open folder'),'folder','openDownloads')+action(L('Liste leeren','Clear list'),'trash','clearDownloads'))+filterBox(L('Downloads durchsuchen','Search downloads'))+list(downloadRows(),L('Keine Downloads vorhanden.','No downloads yet.'),'download')+'</div>';
  }else if(state.panel==='tabs'){
    html='<div class="page">'+heading(L('Tab-Übersicht','Tab overview'),fmt(state.tabs.length)+L(' offene Tabs',' open tabs'),action(L('Geschlossenen Tab öffnen','Reopen closed tab'),'history','reopen')+action(L('Neuer Tab','New tab'),'plus','new','primary'))+filterBox(L('Offene Tabs durchsuchen','Search open tabs'))+list(tabRows(),L('Keine passenden Tabs.','No matching tabs.'),'layers')+'</div>';
  }else if(state.panel==='settings')html='<div class="page">'+settings()+'</div>';
  else if(state.panel==='privacy')html='<div class="page">'+privacy()+'</div>';
  else if(state.panel==='extensions')html='<div class="page">'+extensions()+'</div>';
  else if(state.panel==='reader')html='<article class="reader"><div class="page-actions">'+action(L('Zur Webseite','Back to website'),'left','browse')+action(L('Vorlesen','Read aloud'),'volume','readAloud')+action(L('Stoppen','Stop'),'stop','stopReading')+'</div><h1>'+E(state.reader?.title)+'</h1><p class="muted">'+E(state.reader?.url)+'</p><div class="reader-body">'+E(state.reader?.text)+'</div></article>';
  $('viewport').innerHTML=html||'';
  if(focussed&&$('filterInput')){$('filterInput').focus();try{$('filterInput').setSelectionRange(pos,pos)}catch{}}
}
function render(force=false){
  if(!state)return;
  document.documentElement.lang=state.settings.language;
  document.documentElement.dataset.theme=state.settings.theme==='system'?(state.systemDark?'dark':'light'):state.settings.theme;
  renderRail();renderTabs();renderChrome();renderPanel(force);resize();
}
function resize(){
  const v=$('viewport').getBoundingClientRect();
  cmd('viewport',{x:Math.max(0,v.x),y:Math.max(0,v.y),width:Math.floor(v.width),height:$('popup').open?0:Math.floor(v.height)});
}
function toast(message){
  $('toast').textContent=String(message);
  $('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);
}
function popup(html){
  $('popupContent').innerHTML=html;
  if(!$('popup').open)$('popup').showModal();resize();
}
function closePopup(){if($('popup').open)$('popup').close();}
function bookmarkEditor(b={}){
  popup('<h2>'+L(b.id?'Lesezeichen bearbeiten':'Lesezeichen hinzufügen',b.id?'Edit bookmark':'Add bookmark')+'</h2><form id="bookmarkForm" data-id="'+E(b.id||'')+'"><label>'+L('Name','Name')+'<input name="title" value="'+E(b.title||'')+'" placeholder="'+L('Name der Website','Website name')+'" required maxlength="300"></label><label>'+L('Webadresse','Web address')+'<input name="url" type="url" value="'+E(b.url||'')+'" placeholder="https://example.com" required></label><label>'+L('Ordner (optional)','Folder (optional)')+'<input name="folder" value="'+E(b.folder||'')+'" maxlength="100"></label><div class="form-actions"><button type="button" class="secondary" data-action="closePopup">'+L('Abbrechen','Cancel')+'</button><button type="submit" class="primary">'+L('Speichern','Save')+'</button></div></form>');
}
function menu(){
  const options=[
    ['new','plus',L('Neuer Tab','New tab'),'Ctrl+T'],['private','private',L('Privater Tab','Private tab'),'Ctrl+Shift+N'],['reopen','history',L('Tab wieder öffnen','Reopen tab'),'Ctrl+Shift+T'],
    null,['find','search',L('In Seite suchen','Find in page'),'Ctrl+F'],['reader','reader',L('Leseansicht','Reader view'),''],['print','print',L('Drucken','Print'),''],['pdf','export',L('Als PDF speichern','Save as PDF'),''],['copyAddress','copy',L('Adresse kopieren','Copy address'),''],['fullscreen','fullscreen',L('Vollbild','Full screen'),'F11'],
    null,['privacy','shield',L('Datenschutz','Privacy'),''],['settings','settings',L('Einstellungen','Settings'),'']
  ];
  popup('<div class="menu-title">Nexora Professional</div>'+options.map(x=>x?'<button class="menu-button" data-action="'+x[0]+'">'+I(x[1])+E(x[2])+'<span class="shortcut">'+E(x[3])+'</span></button>':'<div class="menu-rule"></div>').join(''));
}
function toggleFind(enabled){
  findOpen=enabled;$('findBar').hidden=!enabled;if(enabled){$('findInput').focus();$('findInput').select();}else cmd('findEnd');resize();
}
async function route(action,d={}){
  if(action!=='closePopup'&&$('popup').open&&!['saveBookmark'].includes(action))closePopup();
  switch(action){
    case 'panel': if(d.panel==='browse'){await cmd('panel',{name:'browse'});if(!act().url)await cmd('home');}else await cmd('panel',{name:d.panel});break;
    case 'browse':await cmd('panel',{name:'browse'});break;
    case 'new':await cmd('newTab');$('address').focus();break;
    case 'private':await cmd('newTab',{private:true});$('address').focus();break;
    case 'close':await cmd('closeTab');break;
    case 'closeTab':await cmd('closeTab',{id:d.id});break;
    case 'selectTab':await cmd('selectTab',{id:d.id});break;
    case 'address':$('address').focus();$('address').select();break;
    case 'open':await cmd('open',{url:d.url});break;
    case 'removeBookmark':await cmd(action,{id:d.id});break;
    case 'editBookmark':bookmarkEditor(state.bookmarks.find(b=>b.id===d.id)||{});break;
    case 'addBookmark':bookmarkEditor();break;
    case 'removeHistory':await cmd(action,{url:d.url,at:Number(d.at)});break;
    case 'showDownload':case 'cancelDownload':case 'removeExtension':await cmd(action,{id:d.id});break;
    case 'tabs':case 'privacy':case 'settings':case 'history':case 'downloads':case 'bookmarks':await cmd('panel',{name:action});break;
    case 'find':if(act()?.url&&!act()?.error){await cmd('panel',{name:'browse'});toggleFind(true);}else toast(L('Öffne zuerst eine Website.','Open a website first.'));break;
    case 'escape':if(findOpen)toggleFind(false);else await cmd('panel',{name:'browse'});break;
    case 'zoomIn':await cmd('zoom',{delta:10});break;
    case 'zoomOut':await cmd('zoom',{delta:-10});break;
    case 'zoomReset':await cmd('zoom',{reset:true});break;
    case 'nextTab':await cmd('cycle');break;
    case 'previousTab':await cmd('cycle',{previous:true});break;
    case 'bookmark':await cmd('bookmark');break;
    case 'menu':menu();break;
    case 'closePopup':closePopup();break;
    case 'readAloud':if(window.speechSynthesis&&state.reader?.text){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(state.reader.text.slice(0,25000));u.lang=state.settings.language==='en'?'en-US':'de-CH';speechSynthesis.speak(u);}break;
    case 'stopReading':window.speechSynthesis?.cancel();break;
    case 'reload':await cmd(act()?.loading?'stop':'reload');break;
    case 'downloadDir':if(editingSettings){toast(L('Speichere zuerst die Änderungen.','Save your changes first.'));break;}await cmd(action);break;
    default:await cmd(action);
  }
}
function boot(){
  if(!window.nexora){document.body.innerHTML='<div class="error-page"><h1>Nexora Professional</h1><p>Diese Oberfläche wird in der Desktop-Anwendung geöffnet.</p></div>';return;}
  const bindings={brand:['home','home'],newTab:['plus','new'],tabSearch:['search','tabs'],newPrivate:['private','private'],back:['left','back'],forward:['right','forward'],reload:['refresh','reload'],home:['home','home'],bookmark:['star','bookmark'],menuBtn:['dots','menu'],findPrev:['chevronUp',''],findNext:['chevronDown',''],findClose:['x',''],zoomOut:['','zoomOut'],zoomCurrent:['','zoomReset'],zoomIn:['','zoomIn']};
  for(const [id,[icon,action]] of Object.entries(bindings)){if(icon&&id!=='brand')$(id).innerHTML=I(icon);if(action)$(id).addEventListener('click',()=>route(action));}
  $('shieldBtn').addEventListener('click',()=>route('privacy'));
  $('addressForm').addEventListener('submit',async e=>{e.preventDefault();const value=$('address').value;$('address').blur();await cmd('navigate',{input:value});});
  $('address').addEventListener('focus',()=>requestAnimationFrame(()=>$('address').select()));
  $('findBar').addEventListener('submit',e=>{e.preventDefault();cmd('find',{query:$('findInput').value,next:true,forward:true});});
  $('findInput').addEventListener('input',()=>cmd('find',{query:$('findInput').value}));
  $('findPrev').addEventListener('click',()=>cmd('find',{query:$('findInput').value,next:true,forward:false}));
  $('findClose').addEventListener('click',()=>toggleFind(false));
  $('popup').addEventListener('close',resize);
  $('tabs').addEventListener('contextmenu',e=>{const tab=e.target.closest('[data-tab]');if(tab){e.preventDefault();cmd('tabMenu',{id:tab.dataset.tab});}});
  $('tabs').addEventListener('dragstart',e=>{const tab=e.target.closest('[data-tab]');if(tab){dragId=tab.dataset.tab;e.dataTransfer.setData('text/plain',dragId);}});
  $('tabs').addEventListener('dragover',e=>e.preventDefault());
  $('tabs').addEventListener('drop',e=>{e.preventDefault();const tab=e.target.closest('[data-tab]');if(dragId&&tab)cmd('moveTab',{id:dragId,target:tab.dataset.tab});dragId=null;});
  $('tabs').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-tab]')){e.preventDefault();route('selectTab',{id:e.target.dataset.tab});}});
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-action]');
    if(button){if(button.tagName==='BUTTON'){e.preventDefault();}if(button.disabled)return;route(button.dataset.action,button.dataset);return;}
    const tab=e.target.closest('[data-tab]');if(tab)route('selectTab',{id:tab.dataset.tab});
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='filterInput'){filter=e.target.value;const panel=state.panel;const mapping={bookmarks:[bookmarkRows,L('Keine passenden Lesezeichen','No matching bookmarks'),'star'],history:[historyRows,L('Kein Verlauf vorhanden.','No history'),'history'],downloads:[downloadRows,L('Keine Downloads vorhanden.','No downloads'),'download'],tabs:[tabRows,L('Keine passenden Tabs.','No matching tabs'),'layers']};const m=mapping[panel];if(m&&$('dataList'))$('dataList').innerHTML=m[0]()||empty(m[1],m[2]);}
    else if(e.target.closest('#settingsForm,#privacyForm'))editingSettings=true;
  });
  document.addEventListener('change',e=>{if(e.target.id==='shieldToggle')cmd('toggleShield');});
  document.addEventListener('submit',async e=>{
    const f=e.target;if(f.id==='homeSearch'){e.preventDefault();await cmd('navigate',{input:f.elements.query.value});}
    else if(f.id==='bookmarkForm'){e.preventDefault();const fields=Object.fromEntries(new FormData(f));const res=await cmd('saveBookmark',{...fields,id:f.dataset.id});if(res?.ok)closePopup();}
    else if(f.id==='settingsForm'||f.id==='privacyForm'){e.preventDefault();const values={};for(const el of f.elements)if(el.name)values[el.name]=el.type==='checkbox'?el.checked:el.value;editingSettings=false;await cmd('saveSettings',values);render(true);}
  });
  window.nexora.onState(s=>{const previous=state?.activeId;state=s;if(previous&&previous!==state.activeId){toggleFind(false);$('address').blur();}render();});
  window.nexora.onNotice(toast);window.nexora.onShortcut(route);
  new ResizeObserver(resize).observe($('viewport'));
  cmd('state').then(s=>{if(s?.tabs){state=s;render(true);}});
}
boot();
