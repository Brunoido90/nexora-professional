use super::*;
use windows_sys::Win32::UI::{
    Input::KeyboardAndMouse::{GetAsyncKeyState, VK_ESCAPE},
    Magnification::*,
};
pub(super) struct Lens {
    host: HWND,
    view: HWND,
    d: i32,
    pub(super) z: i32,
}
impl Drop for Lens {
    fn drop(&mut self) {
        unsafe {
            if !self.host.is_null() {
                DestroyWindow(self.host);
            }
            MagUninitialize();
        }
    }
}
impl Lens {
    pub(super) unsafe fn new(owner: HWND, scale: i32, z: i32) -> Option<Self> {
        if MagInitialize() == 0 {
            return None;
        }
        let mut bounds: RECT = zeroed();
        GetClientRect(owner, &mut bounds);
        let d = (360 * scale / 96)
            .min(bounds.right)
            .min(bounds.bottom - scale)
            .max(96);
        let instance = GetModuleHandleW(nil());
        let mut l = Self {
            host: CreateWindowExW(
                WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
                wide("STATIC").as_ptr(),
                nil(),
                WS_POPUP | WS_CLIPCHILDREN | 4,
                0,
                0,
                d,
                d,
                owner,
                nil(),
                instance,
                nil(),
            ),
            view: nil(),
            d,
            z,
        };
        if l.host.is_null() || SetLayeredWindowAttributes(l.host, 0, 255, LWA_ALPHA) == 0 {
            return None;
        }
        let ring = CreateEllipticRgn(0, 0, d, d);
        if ring.is_null() {
            return None;
        }
        if SetWindowRgn(l.host, ring, 0) == 0 {
            DeleteObject(ring);
            return None;
        }
        let edge = 4 * scale / 96;
        let inner = d - 2 * edge;
        l.view = CreateWindowExW(
            0,
            wide("Magnifier").as_ptr(),
            nil(),
            WS_CHILD | WS_VISIBLE,
            edge,
            edge,
            inner,
            inner,
            l.host,
            nil(),
            instance,
            nil(),
        );
        let f = z as f32;
        let mut transform = MAGTRANSFORM {
            v: [f, 0., 0., 0., f, 0., 0., 0., 1.],
        };
        if l.view.is_null()
            || MagSetWindowTransform(l.view, &mut transform) == 0
            || MagSetWindowFilterList(l.view, MW_FILTERMODE_EXCLUDE, 1, &mut l.host) == 0
        {
            return None;
        }
        Some(l)
    }
    pub(super) unsafe fn zoom(&mut self, z: i32) -> bool {
        let f = z as f32;
        let mut transform = MAGTRANSFORM {
            v: [f, 0., 0., 0., f, 0., 0., 0., 1.],
        };
        if MagSetWindowTransform(self.view, &mut transform) == 0 {
            return false;
        }
        self.z = z;
        true
    }
    pub(super) unsafe fn tick(&self, h: HWND, scale: i32) -> bool {
        let mut p: POINT = zeroed();
        let mut r: RECT = zeroed();
        let mut origin: POINT = zeroed();
        if GetForegroundWindow() != h
            || GetCursorPos(&mut p) == 0
            || GetClientRect(h, &mut r) == 0
            || ClientToScreen(h, &mut origin) == 0
        {
            ShowWindow(self.host, SW_HIDE);
            return true;
        }
        if GetAsyncKeyState(VK_ESCAPE as i32) < 0 {
            return false;
        }
        let top = origin.y + scale;
        let bottom = origin.y + r.bottom;
        let right = origin.x + r.right;
        let d = self.d;
        if p.x < origin.x
            || p.x >= right
            || p.y < top
            || p.y >= bottom
            || r.right < d
            || bottom - top < d
        {
            ShowWindow(self.host, SW_HIDE);
            return true;
        }
        let x = (p.x - d / 2).clamp(origin.x, right - d);
        let y = (p.y - d / 2).clamp(top, bottom - d);
        let edge = 4 * scale / 96;
        let size = (d - 2 * edge + self.z - 1) / self.z;
        let left = (p.x - (p.x - x - edge) / self.z).clamp(origin.x, right - size);
        let top = (p.y - (p.y - y - edge) / self.z).clamp(top, bottom - size);
        if MagSetWindowSource(
            self.view,
            RECT {
                left,
                top,
                right: left + size,
                bottom: top + size,
            },
        ) == 0
        {
            return false;
        }
        SetWindowPos(
            self.host,
            HWND_TOP,
            x,
            y,
            d,
            d,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
        InvalidateRect(self.view, nil(), 0);
        true
    }
}
