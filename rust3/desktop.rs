use crate::core::*;
use raw_window_handle::*;
use std::{fs, mem::zeroed, path::PathBuf, ptr::null_mut as nil};
use webview2_com::Microsoft::Web::WebView2::Win32::{
    ICoreWebView2Profile3, ICoreWebView2_13, ICoreWebView2_9,
    COREWEBVIEW2_TRACKING_PREVENTION_LEVEL_STRICT,
};
use windows_core::Interface;
use windows_sys::Win32::{
    Foundation::*,
    Globalization::GetUserDefaultLocaleName,
    Graphics::Gdi::*,
    System::{Com::*, LibraryLoader::GetModuleHandleW},
    UI::{HiDpi::*, WindowsAndMessaging::*},
};
use wry::{
    dpi::*, NewWindowResponse, Rect, WebContext, WebView, WebViewBuilder, WebViewExtWindows,
};
struct Host(HWND);
impl HasWindowHandle for Host {
    fn window_handle(&self) -> Result<WindowHandle<'_>, HandleError> {
        let raw = Win32WindowHandle::new((self.0 as isize).try_into().unwrap());
        Ok(unsafe { WindowHandle::borrow_raw(RawWindowHandle::Win32(raw)) })
    }
}
fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}
unsafe fn label(h: HWND, s: &str) {
    SetWindowTextW(h, wide(s).as_ptr());
}
unsafe extern "system" fn proc(h: HWND, m: u32, w: usize, l: isize) -> isize {
    match m {
        WM_DESTROY => {
            PostQuitMessage(0);
            0
        }
        WM_SIZE => {
            if m == WM_SIZE || w >> 16 == 0 {
                PostMessageW(h, WM_APP, if m == WM_SIZE { 0 } else { w & 65535 }, 0);
            }
            0
        }
        _ => DefWindowProcW(h, m, w, l),
    }
}
#[path = "blocker.rs"]
mod blocker;
struct Tab {
    ads: Option<std::rc::Rc<blocker::Blocker>>,
    view: WebView,
    private: bool,
    last: String,
}
#[path = "lens.rs"]
mod lens;
struct App {
    lens: Option<lens::Lens>,
    results: std::sync::mpsc::Sender<String>,
    host: Host,
    ui: WebView,
    panel: bool,
    tabs: Vec<Tab>,
    i: usize,
    lang: usize,
    dir: PathBuf,
    marks: Vec<String>,
    history: Vec<String>,
    ctx: WebContext,
    scale: i32,
}
impl App {
    unsafe fn layout(&self) {
        let mut r: RECT = zeroed();
        GetClientRect(self.host.0, &mut r);
        let p = |n: i32| n * self.scale / 96;
        let web = !self.panel && self.tabs.get(self.i).is_some_and(|t| !t.last.is_empty());
        let _ = self.ui.set_bounds(Rect {
            position: PhysicalPosition::new(0, 0).into(),
            size: PhysicalSize::new(
                r.right.max(1) as u32,
                if web { p(96) } else { r.bottom.max(1) } as u32,
            )
            .into(),
        });
        for (j, t) in self.tabs.iter().enumerate() {
            let _ = t.view.set_visible(web && j == self.i);
        }
        if let Some(tab) = self.tabs.get(self.i) {
            let _ = tab.view.set_bounds(Rect {
                position: PhysicalPosition::new(0, p(96)).into(),
                size: PhysicalSize::new(r.right.max(1) as u32, (r.bottom - p(96)).max(1) as u32)
                    .into(),
            });
        }
    }
    unsafe fn refresh(&mut self, force: bool) {
        let l = &languages()[self.lang];

        let t = &mut self.tabs[self.i];
        let enabled = t.ads.as_ref().map(|b| b.enabled.get());
        let blocked = t.ads.as_ref().map_or(0, |b| b.count.get());
        if !force
            && t.ads
                .as_ref()
                .is_some_and(|b| b.shown.replace(blocked) != blocked)
        {
            let _ = self.ui.evaluate_script(&format!(
                "document.getElementById('blocked').textContent='{blocked}'"
            ));
        }
        let s = t.view.url().unwrap_or_default();
        let u = if allowed(&s) { s } else { String::new() };
        if force || t.last != u {
            if !t.private && !u.is_empty() && t.last != u {
                self.history.retain(|x| x != &u);
                self.history.insert(0, u.clone());
                self.history.truncate(200);
            }
            t.last = u.clone();
            let private = t.private;
            label(self.host.0, if private { l[3] } else { "Nexora" });
            let names: Vec<_> = self
                .tabs
                .iter()
                .map(|t| {
                    (
                        url::Url::parse(&t.last)
                            .ok()
                            .and_then(|v| v.host_str().map(str::to_owned))
                            .unwrap_or_else(|| l[2].into()),
                        t.private,
                    )
                })
                .collect();
            let state = serde_json::json!({"enabled":enabled,"blocked":blocked,"tabs":names,"index":self.i,"url":u,"lang":self.lang,"labels":l,"languages":languages().iter().map(|r|r[1]).collect::<Vec<_>>(),"marks":self.marks,"history":if private{&[][..]}else{&self.history[..]}});
            let _ = self
                .ui
                .evaluate_script(&format!("window.render?.({state})"));
            self.layout();
        }
    }
    unsafe fn select(&mut self, n: usize) {
        self.i = n;
        self.sync_lens();
        self.panel = false;
        self.refresh(true);
    }
    unsafe fn add(&mut self, private: bool) {
        self.open_tab(private, true)
    }
    unsafe fn sync_lens(&self) {
        if let Some(t) = self.tabs.get(self.i) {
            let _ = t.view.evaluate_script(&format!(
                "window.dispatchEvent(new CustomEvent('nexora-lens',{{detail:{}}}))",
                self.lens.is_some()
            ));
        }
    }
    unsafe fn open_tab(&mut self, private: bool, home: bool) {
        let tx = self.results.clone();
        let res = WebViewBuilder::new_with_web_context(&mut self.ctx)
            .with_incognito(private)
            .with_initialization_script(include_str!("wheel.js"))
            .with_ipc_handler(move |req| {
                let m = req.body().as_str();
                if matches!(m, "lens-ready" | "larger" | "smaller") {
                    let _ = tx.send(m.into());
                }
            })
            .with_visible(false)
            .with_focused(false)
            .with_navigation_handler(|s| s == "about:blank" || allowed(&s))
            .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
            .with_hotkeys_zoom(true)
            .build_as_child(&self.host);
        match res {
            Ok(view) => {
                let profile = view
                    .webview()
                    .cast::<ICoreWebView2_13>()
                    .and_then(|v| v.Profile());
                if private {
                    let mut enabled = windows_core::BOOL(0);
                    if profile
                        .as_ref()
                        .ok()
                        .and_then(|v| v.IsInPrivateModeEnabled(&mut enabled).ok())
                        .is_none()
                        || !enabled.as_bool()
                    {
                        MessageBoxW(
                            self.host.0,
                            wide("WebView2 InPrivate unavailable").as_ptr(),
                            wide("Nexora").as_ptr(),
                            MB_ICONERROR,
                        );
                        return;
                    }
                }
                if let Ok(p) = profile.and_then(|v| v.cast::<ICoreWebView2Profile3>()) {
                    let _ = p.SetPreferredTrackingPreventionLevel(
                        COREWEBVIEW2_TRACKING_PREVENTION_LEVEL_STRICT,
                    );
                }
                let ads = blocker::install(&view).ok();
                if home && !private && !std::env::args().any(|s| s == "--smoke-test") {
                    let _ = view.load_url("https://vijaifoundationswiss.com/en/");
                }
                self.tabs.push(Tab {
                    ads,
                    view,
                    private,
                    last: String::new(),
                });
                self.select(self.tabs.len() - 1);
            }
            Err(e) => {
                MessageBoxW(
                    self.host.0,
                    wide(&e.to_string()).as_ptr(),
                    wide("Nexora · WebView2").as_ptr(),
                    MB_ICONERROR,
                );
            }
        }
    }
    unsafe fn command(&mut self, msg: &str) {
        if self.tabs.is_empty() {
            return;
        }
        let (cmd, arg) = msg.split_once(':').unwrap_or((msg, ""));
        let n = arg.parse::<usize>().unwrap_or(usize::MAX);
        let t = &self.tabs[self.i];
        let web = t.view.webview();
        match cmd {
            "lens-ready" => self.sync_lens(),
            "larger" | "smaller" => {
                if let Some(l) = self.lens.as_mut() {
                    let z = (l.z + if cmd == "larger" { 1 } else { -1 }).clamp(2, 8);
                    if l.z != z && l.zoom(z) {
                        let _ = self.ui.evaluate_script(&format!("lensState({z})"));
                    }
                }
            }
            "lens" => {
                self.lens = None;
                if (2..=8).contains(&n) {
                    self.lens = lens::Lens::new(self.host.0, self.scale, n as i32);
                }
                self.sync_lens();
                let state = if self.lens.is_some() {
                    n as i32
                } else if n == 0 {
                    0
                } else {
                    -1
                };
                let _ = self.ui.evaluate_script(&format!("lensState({state})"));
                SetTimer(self.host.0, 1, if state > 0 { 20 } else { 50 }, None);
            }
            "ready" => self.refresh(true),
            "read" if n < usize::MAX => {
                let tx = self.results.clone();
                let result=t.view.evaluate_script_with_callback(r#"(()=>{const selected=String(window.getSelection()||'').trim();const root=document.querySelector('article,main,[role=main]');return (selected||root?.innerText?.trim()||document.body?.innerText||'').slice(0,100000)})()"#,move|json|{
                let text=serde_json::from_str::<String>(&json).unwrap_or_default();
                let _=tx.send(format!("text:{n}:{text}"));
              });
                if result.is_err() {
                    let _ = self.results.send(format!("text:{n}:"));
                }
            }
            "text" if self.panel => {
                if let Some((id, text)) = arg.split_once(':') {
                    if let Ok(i) = id.parse::<usize>() {
                        let _ = self.ui.evaluate_script(&format!(
                            "window.receiveText({i},{})",
                            serde_json::json!(text)
                        ));
                    }
                }
            }
            "tab" if n < self.tabs.len() => self.select(n),
            "new" | "private" => self.add(cmd == "private"),
            "lang" if n < languages().len() => {
                self.lang = n;
                self.save();
                self.refresh(true);
            }
            "panel" => {
                self.panel = arg == "1";
                self.layout();
            }
            "remove" if n < self.marks.len() => {
                self.marks.remove(n);
                self.save();
                self.refresh(true);
            }
            "download" => {
                if let Ok(d) = web.cast::<ICoreWebView2_9>() {
                    let _ = d.OpenDefaultDownloadDialog();
                }
            }
            "go" => {
                if let Some(u) = target(arg) {
                    self.panel = false;
                    let _ = t.view.load_url(&u);
                    self.layout();
                }
            }
            "close" => {
                let old = self.i;
                if self.tabs.len() == 1 {
                    self.open_tab(false, false);
                    if self.tabs.len() == 1 {
                        return;
                    }
                }
                self.tabs.remove(old);
                self.select(old.min(self.tabs.len() - 1));
            }
            "back" => {
                let _ = web.GoBack();
            }
            "forward" => {
                let _ = web.GoForward();
            }
            "adblock" => {
                if let Some(b) = &t.ads {
                    b.enabled.set(!b.enabled.get());
                    if !t.last.is_empty() {
                        let _ = web.Reload();
                    }
                    self.refresh(true);
                }
            }
            "reload" => {
                let _ = web.Reload();
            }
            "star" => {
                let u = t.last.clone();
                if !t.private && !u.is_empty() {
                    if self.marks.contains(&u) {
                        self.marks.retain(|v| v != &u)
                    } else {
                        self.marks.push(u)
                    }
                    self.save();
                    self.refresh(true);
                }
            }
            _ => (),
        }
    }
    fn save(&self) {
        let _ = fs::write(self.dir.join("language"), languages()[self.lang][0]);
        let _ = fs::write(self.dir.join("bookmarks"), self.marks.join("\n"));
    }
}
pub unsafe fn run() {
    SetProcessDPIAware();
    CoInitializeEx(nil(), COINIT_APARTMENTTHREADED as u32);
    let instance = GetModuleHandleW(nil());
    let class = wide("NexoraRust3");
    let mut wc: WNDCLASSW = zeroed();
    wc.lpfnWndProc = Some(proc);
    wc.lpszClassName = class.as_ptr();
    wc.hInstance = instance;
    wc.hCursor = LoadCursorW(nil(), IDC_ARROW);
    wc.hbrBackground = CreateSolidBrush(0x402519);
    RegisterClassW(&wc);
    let h = CreateWindowExW(
        0,
        class.as_ptr(),
        wide("Nexora 3").as_ptr(),
        WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN,
        CW_USEDEFAULT,
        CW_USEDEFAULT,
        1280,
        850,
        nil(),
        nil(),
        instance,
        nil(),
    );
    if h.is_null() {
        return;
    }
    let scale = GetDpiForWindow(h) as i32;
    let dir = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap()).join("NexoraRust3");
    fs::create_dir_all(&dir).unwrap();
    let mut locale = [0; 85];
    let len = GetUserDefaultLocaleName(locale.as_mut_ptr(), 85);
    let code = fs::read_to_string(dir.join("language"))
        .unwrap_or_else(|_| String::from_utf16_lossy(&locale[..(len - 1).max(0) as usize]));
    let marks = fs::read_to_string(dir.join("bookmarks"))
        .unwrap_or_default()
        .lines()
        .filter(|s| allowed(s))
        .map(String::from)
        .collect();
    let ctx = WebContext::new(Some(dir.join("Web")));
    let (tx, rx) = std::sync::mpsc::channel::<String>();
    let host = Host(h);
    let mut chrome = WebContext::new(Some(dir.join("Chrome")));
    let initial = std::cell::Cell::new(true);
    let results = tx.clone();
    let ui = WebViewBuilder::new_with_web_context(&mut chrome)
        .with_html(include_str!("ui.html"))
        .with_navigation_handler(move |s| {
            s == "about:blank"
                || ((s.starts_with("data:") || s.is_empty()) && initial.replace(false))
        })
        .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
        .with_ipc_handler(move |req| {
            let _ = tx.send(req.body().clone());
        })
        .build_as_child(&host)
        .expect("Microsoft Edge WebView2");
    let mut a = App {
        results,
        lens: None,
        host,
        ui,
        panel: false,
        tabs: vec![],
        i: 0,
        lang: language(&code),
        dir,
        marks,
        history: vec![],
        ctx,
        scale,
    };
    ShowWindow(h, SW_MAXIMIZE);
    a.add(false);
    if a.tabs.is_empty() {
        std::process::exit(1)
    }
    let smoke = std::env::args().any(|s| s == "--smoke-test");
    let mut probing = false;
    let mut acknowledged = false;
    let started = std::time::Instant::now();
    SetTimer(h, 1, 50, None);
    let mut msg: MSG = zeroed();
    while GetMessageW(&mut msg, nil(), 0, 0) > 0 {
        if msg.hwnd == h && msg.message == WM_APP {
            a.layout();
            continue;
        }
        if msg.hwnd == h && msg.message == WM_TIMER && !a.tabs.is_empty() {
            if smoke && started.elapsed().as_secs() > 30 {
                std::process::exit(if probing {
                    4
                } else if acknowledged {
                    3
                } else {
                    2
                })
            }
            if probing {
                let _ = a.results.send("check-probe".into());
            }
            while let Ok(msg) = rx.try_recv() {
                if msg == "ready" {
                    acknowledged = true;
                }
                if smoke && msg == "painted" && !probing {
                    probing = true;
                    assert!(a.tabs[0].ads.is_some());
                    a.tabs[0]
                        .view
                        .load_url("https://ads.example.invalid/probe")
                        .unwrap();
                }
                if smoke && probing && a.tabs[0].ads.as_ref().unwrap().count.get() > 0 {
                    a.command("adblock");
                    assert!(!a.tabs[0].ads.as_ref().unwrap().enabled.get());
                    a.add(true);
                    assert_eq!(a.tabs.len(), 2);
                    a.command("close");
                    assert_eq!(a.tabs.len(), 1);
                    a.command("close");
                    assert_eq!(a.tabs.len(), 1);
                    assert_eq!(a.i, 0);
                    assert!(a.tabs[0].last.is_empty());
                    return;
                }
                if msg != "painted" {
                    a.command(&msg);
                }
            }
            if !a.tabs.is_empty() {
                if a.lens.as_ref().is_some_and(|l| !l.tick(h, a.scale)) {
                    a.command("lens:0");
                }
                a.refresh(false);
            }
            continue;
        }
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
}
