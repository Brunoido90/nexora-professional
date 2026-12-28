#![windows_subsystem = "windows"]
mod core;
#[cfg(windows)]
mod desktop;
fn main() {
    #[cfg(windows)]
    unsafe {
        desktop::run()
    }
}
