use super::*;
use std::{cell::Cell, rc::Rc};
use webview2_com::{
    take_pwstr, Microsoft::Web::WebView2::Win32::*, WebResourceRequestedEventHandler,
};
use windows_core::{w, PWSTR};
#[derive(Default)]
pub(super) struct Blocker {
    pub enabled: Cell<bool>,
    pub count: Cell<u32>,
    pub shown: Cell<u32>,
}
pub(super) unsafe fn install(view: &WebView) -> windows_core::Result<Rc<Blocker>> {
    let web = view.webview();
    let env = view.environment();
    let state = Rc::new(Blocker::default());
    state.enabled.set(true);
    let b = state.clone();
    let mut token = 0;
    web.add_WebResourceRequested(
        &WebResourceRequestedEventHandler::create(Box::new(move |_, args| {
            let Some(args) = args else { return Ok(()) };
            if !b.enabled.get() {
                return Ok(());
            }
            let mut uri = PWSTR::null();
            args.Request()?.Uri(&mut uri)?;
            let url = take_pwstr(uri);
            if advertising(&url) {
                let response = env.CreateWebResourceResponse(
                    None,
                    403,
                    w!("Blocked by Nexora"),
                    w!("Cache-Control: no-store"),
                )?;
                args.SetResponse(&response)?;
                b.count.set(b.count.get().saturating_add(1));
            }
            Ok(())
        })),
        &mut token,
    )?;
    {
        let filter = w!("*");
        if let Ok(v) = web.cast::<ICoreWebView2_22>() {
            v.AddWebResourceRequestedFilterWithRequestSourceKinds(
                filter,
                COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL,
                COREWEBVIEW2_WEB_RESOURCE_REQUEST_SOURCE_KINDS_ALL,
            )?;
        } else {
            web.AddWebResourceRequestedFilter(filter, COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)?;
        }
    }
    Ok(state)
}
