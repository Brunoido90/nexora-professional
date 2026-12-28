Unicode true
Name "Nexora Rust 3 Alpha 1"
OutFile "Nexora-Rust-3-Alpha1-Setup-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\NexoraRust3"
Icon "icon.ico"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
 SetOutPath "$INSTDIR"
 File "nexora.exe"
 File "icon.ico"
 !ifdef GNU
 File "WebView2Loader.dll"
 !endif
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Nexora Rust 3.lnk" "$INSTDIR\nexora.exe" "" "$INSTDIR\icon.ico"
 CreateShortcut "$DESKTOP\Nexora Rust 3.lnk" "$INSTDIR\nexora.exe" "" "$INSTDIR\icon.ico"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3" "DisplayName" "Nexora Rust 3 Alpha 1"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Nexora Rust 3.lnk"
 Delete "$DESKTOP\Nexora Rust 3.lnk"
 Delete "$INSTDIR\nexora.exe"
 Delete "$INSTDIR\icon.ico"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3"
SectionEnd
