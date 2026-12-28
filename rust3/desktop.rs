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
    UI::{HiDpi::*, Input::KeyboardAndMouse::*, WindowsAndMessaging::*},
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
unsafe fn read(h: HWND) -> String {
    let mut b = vec![0; GetWindowTextLengthW(h) as usize + 1];
    let n = GetWindowTextW(h, b.as_mut_ptr(), b.len() as i32);
    String::from_utf16_lossy(&b[..n as usize])
}
unsafe extern "system" fn proc(h: HWND, m: u32, w: usize, l: isize) -> isize {
    match m {
        WM_DESTROY => {
            PostQuitMessage(0);
            0
        }
        WM_SIZE | WM_COMMAND => {
            if m == WM_SIZE || w >> 16 == 0 {
                PostMessageW(h, WM_APP, if m == WM_SIZE { 0 } else { w & 65535 }, 0);
            }
            0
        }
        _ => DefWindowProcW(h, m, w, l),
    }
}
struct Tab {
    view: WebView,
    private: bool,
    last: String,
}
struct App {
    host: Host,
    buttons: Vec<HWND>,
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
        let mut x = p(8);
        let mut y = p(6);
        for (j, &h) in self.buttons.iter().enumerate() {
            if j == 6 {
                x = p(8);
                y = p(45)
            }
            let width = match j {
                0 => r.right - p(660),
                1 | 2 | 3 => p(146),
                4 => p(106),
                5 => p(70),
                9 => r.right - p(320),
                10 => p(110),
                _ => p(40),
            }
            .max(p(30));
            MoveWindow(h, x, y, width, p(33), 1);
            x += width + p(4);
        }
        if let Some(tab) = self.tabs.get(self.i) {
            let _ = tab.view.set_bounds(Rect {
                position: PhysicalPosition::new(0, p(84)).into(),
                size: PhysicalSize::new(r.right.max(1) as u32, (r.bottom - p(84)).max(1) as u32)
                    .into(),
            });
        }
    }
    unsafe fn refresh(&mut self, force: bool) {
        let l = &languages()[self.lang];
        let b = &self.buttons;
        let t = &mut self.tabs[self.i];
        let s = t.view.url().unwrap_or_default();
        let u = if allowed(&s) { s } else { String::new() };
        if force || t.last != u {
            if !t.private && !u.is_empty() && t.last != u {
                self.history.retain(|x| x != &u);
                self.history.insert(0, u.clone());
                self.history.truncate(200);
            }
            t.last = u.clone();
            label(b[9], &u);
            let name = url::Url::parse(&u)
                .ok()
                .and_then(|v| v.host_str().map(str::to_owned))
                .unwrap_or_else(|| l[2].into());
            let prefix = if t.private { l[3] } else { "Nexora" };
            label(
                b[0],
                &format!(
                    "{} / {}   {}   ·   {}  ▾",
                    self.i + 1,
                    self.tabs.len(),
                    prefix,
                    name
                ),
            );
            label(self.host.0, &format!("{name} — {prefix}  |  Nexora 3"));
            for (id, k) in [(1, 2), (2, 3), (3, 5), (4, 1), (5, 8), (10, 4)] {
                label(b[id], l[k]);
            }
            SendMessageW(b[9], 0x1501, 1, wide(l[9]).as_ptr() as isize);
            label(
                b[11],
                if self.marks.contains(&u) {
                    "★"
                } else {
                    "☆"
                },
            );
        }
    }
    unsafe fn select(&mut self, n: usize) {
        self.i = n;
        for (j, t) in self.tabs.iter().enumerate() {
            let _ = t.view.set_visible(j == n);
        }
        self.layout();
        self.refresh(true);
        SetFocus(self.buttons[9]);
        SendMessageW(self.buttons[9], 0xb1, 0, -1);
    }
    unsafe fn add(&mut self, private: bool) {
        let res = WebViewBuilder::new_with_web_context(&mut self.ctx)
            .with_incognito(private)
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
                self.tabs.push(Tab {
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
    unsafe fn menu(&self, id: usize, items: Vec<String>) -> Option<usize> {
        let menu = CreatePopupMenu();
        for (i, s) in items.iter().enumerate() {
            let text = s.chars().take(100).collect::<String>().replace('&', "&&");
            AppendMenuW(menu, MF_STRING, i + 1, wide(&text).as_ptr());
        }
        let mut r = zeroed();
        GetWindowRect(self.buttons[id], &mut r);
        let n = TrackPopupMenu(menu, TPM_RETURNCMD, r.left, r.bottom, 0, self.host.0, nil());
        DestroyMenu(menu);
        (n as usize).checked_sub(1)
    }
    unsafe fn command(&mut self, id: usize) {
        let ls = languages();
        let l = &ls[self.lang];
        let t = &self.tabs[self.i];
        let web = t.view.webview();
        match id {
            0 => {
                if let Some(n) = self.menu(
                    0,
                    self.tabs
                        .iter()
                        .map(|t| {
                            format!(
                                "{}   {}",
                                if t.private { l[3] } else { "•" },
                                if t.last.is_empty() { l[2] } else { &t.last }
                            )
                        })
                        .collect(),
                ) {
                    self.select(n)
                }
            }
            1 | 2 => self.add(id == 2),
            3 => {
                let mut opts = vec![
                    format!("★  {}", l[5]),
                    format!("◷  {}", l[6]),
                    format!("↓  {}", l[7]),
                    format!("×  {}", l[10]),
                ];
                if let Some(n) = self.menu(3, std::mem::take(&mut opts)) {
                    match n {
                        2 => {
                            if let Ok(d) = web.cast::<ICoreWebView2_9>() {
                                let _ = d.OpenDefaultDownloadDialog();
                            }
                        }
                        3 => {
                            if let Some(k) = self.menu(3, self.marks.clone()) {
                                self.marks.remove(k);
                                self.save();
                                self.refresh(true);
                            }
                        }
                        _ => {
                            let list = if n == 0 { &self.marks } else { &self.history };
                            if let Some(k) = self.menu(3, list.clone()) {
                                let _ = t.view.load_url(&list[k]);
                            }
                        }
                    }
                }
            }
            4 => {
                if let Some(n) = self.menu(4, ls.iter().map(|r| r[1].into()).collect()) {
                    self.lang = n;
                    self.save();
                    self.refresh(true);
                }
            }
            5 => {
                self.tabs.remove(self.i);
                if self.tabs.is_empty() {
                    PostQuitMessage(0);
                } else {
                    self.select(self.i.min(self.tabs.len() - 1));
                }
            }
            6 => {
                let _ = web.GoBack();
            }
            7 => {
                let _ = web.GoForward();
            }
            8 => {
                let _ = web.Reload();
            }
            10 => {
                if let Some(u) = target(&read(self.buttons[9])) {
                    let _ = t.view.load_url(&u);
                    let _ = t.view.focus();
                } else {
                    SetFocus(self.buttons[9]);
                }
            }
            11 => {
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
    let font = CreateFontW(
        -16 * scale / 96,
        0,
        0,
        0,
        400,
        0,
        0,
        0,
        1,
        0,
        0,
        5,
        0,
        wide("Segoe UI").as_ptr(),
    );
    let mut buttons = vec![];
    for (i, s) in ["", "", "", "", "", "", "←", "→", "↻", "", "", "☆"]
        .iter()
        .enumerate()
    {
        let edit = i == 9;
        let c = CreateWindowExW(
            if edit { WS_EX_CLIENTEDGE } else { 0 },
            wide(if edit { "EDIT" } else { "BUTTON" }).as_ptr(),
            wide(s).as_ptr(),
            WS_CHILD | WS_VISIBLE | WS_TABSTOP | if edit { ES_AUTOHSCROLL as u32 } else { 0 },
            0,
            0,
            1,
            1,
            h,
            (i + 1) as HMENU,
            instance,
            nil(),
        );
        SendMessageW(c, WM_SETFONT, font as usize, 1);
        buttons.push(c);
    }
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
    let mut a = App {
        host: Host(h),
        buttons,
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
    if std::env::args().any(|s| s == "--smoke-test") {
        a.add(true);
        assert_eq!(a.tabs.len(), 2);
        a.command(5);
        assert_eq!(a.tabs.len(), 1);
        return;
    }
    SetTimer(h, 1, 300, None);
    let mut msg: MSG = zeroed();
    while GetMessageW(&mut msg, nil(), 0, 0) > 0 {
        if msg.hwnd == h && msg.message == WM_APP {
            if msg.wParam == 0 {
                a.layout()
            } else {
                a.command(msg.wParam - 1)
            }
            continue;
        }
        if msg.hwnd == h && msg.message == WM_TIMER && !a.tabs.is_empty() {
            a.refresh(false);
            continue;
        }
        if msg.message == WM_KEYDOWN && msg.hwnd == a.buttons[9] && msg.wParam == 13 {
            a.command(10);
            continue;
        }
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
}
